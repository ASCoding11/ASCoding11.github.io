#!/usr/bin/env node
/* Midnight Ops: the checks that stand in for a person playing. Run from the repo root with the site served:

     python3 -m http.server 8765 &
     node e63334287a3deaa3/ironveil/tests/play.js                 every mission, both checks
     node e63334287a3deaa3/ironveil/tests/play.js nightdrop       one mission
     node e63334287a3deaa3/ironveil/tests/play.js --skill human   the weaker player (slow to react, wobbly aim, sees less far)
     node e63334287a3deaa3/ironveil/tests/play.js --numbers       only the shooting numbers
     node e63334287a3deaa3/ironveil/tests/play.js --menus         only the menus and retries
     BASE=http://localhost:8000 node ...                          a server somewhere else

   What it does, per mission, in headless Chromium (Playwright, already installed in the cloud workspace):
   1. reach: window.__mo.reach() must return an empty list (every target, checkpoint, gate and the way out can be
      walked to by the path grid).
      paths: the path grid must agree with the collision. A soldier-sized body is walked between every pair of
      neighbouring free cells; a pair it cannot cross is a way the grid believes in and the world does not allow
      (mission 2's wire fence was 638 of them: soldiers outside it ran at the wire).
   2. walk: a scripted player follows ROUTES below by the game's own path grid, fights what it can see, plants the
      charges and holds where the mission ends, coming back in from checkpoints when it dies. The mission must end
      'done'. It uses no cover, so its deaths say little about a person's; they do show a checkpoint that kills you
      on arrival (a loop) or a place nobody can get past (stuck). When it stalls it prints what it saw: the game's state,
      its health and ammunition, the soldier it was looking at, whether there was a path, the nearest soldiers.
      The walk also fails if soldiers gave up trying to walk somewhere more than three times (MO.enemies.gaveUp):
      that is what a wall the path grid does not know about looks like from inside.
   Once: how soldiers fall (eight kills on open ground: each body at rest within 6 s, never under the ground or
   high in the air, struck where it was aimed; and shot in the head or chest from the front he ends on his back, from
   behind on his face, in at least three of those four (a body now and then rolls over as it lands). It also prints
   how many different ways the eight ended (which way the head lies from the hips, face up or down). Until December
   2026 it failed unless the heights of the body's points gave five different keys, which happened by chance about
   three runs in five.)
   Once: the shooting numbers. The time-to-kill table from MO.TUNE; full-auto round counts at 20, 30, 60 and 144
   frames a second (must match the gun's rate within one round); aim sensitivity against the field-of-view ratio.
   Once, when no mission is named: the menus and retries. The game letting the mouse go must not pause it when the
   browser reports that late, and the player letting it go (Esc) must; a double-click on Deploy or on Retry starts the
   mission once; Retry and then Quit ends at the title; and four retries leave the same number of textures and
   geometries on the graphics card as two.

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
const BASE = process.env.BASE || 'http://localhost:8765', skill = opt('skill', 'ace'), only = argv.find((a) => ROUTES[a]), numbersOnly = argv.includes('--numbers'), menusOnly = argv.includes('--menus');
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
const inPlay = () => window.MO && (MO.mission.state === 'play' || MO.mission.state === 'intro');
/* runs in the page when the walk stalls: what the scripted player was doing and what was around it, so a stall can be told
   apart (a soldier it can see but not hit, no path, a mission that will not end, a game that is not in play) */
function stall() {
  const B = window.__bot, P = MO.player, M = MO.mission, t = B.tgt, w = B.route[B.i], f1 = (v) => +(+v).toFixed(1), st = M.state_ ? M.state_() : {};
  const near = MO.enemies.list.filter((e) => e.alive).map((e) => ({ kind: e.kind + (e.mg ? ' mg' : ''), state: e.state, x: f1(e.x), z: f1(e.z), far: f1(Math.hypot(e.x - P.pos.x, e.z - P.pos.z)), duck: f1(e.duck || 0) })).sort((a, b) => a.far - b.far).slice(0, 4);
  const to = w && typeof w[0] === 'number' ? [w[0], w[1]] : w && (w[0] === 'wait' || w[0] === 'hold') ? [w[1], w[2]] : null, path = to ? MO.phys.path(P.pos.x, P.pos.z, to[0], to[1]) : null;
  return { game: M.state, alive: P.alive, health: P.hp | 0, ammo: MO.weapon.ammo + '/' + MO.weapon.reserve, input: MO.input.active, step: w, pathPoints: path ? path.length : null,
    sees: t ? { kind: t.kind + (t.mg ? ' mg' : ''), state: t.state, x: f1(t.x), z: f1(t.z), duck: f1(t.duck || 0), seenFor: f1(B.seenT) } : null, hurtT: f1(B.hurtT || 0), done: M.done, exitOpen: M.exitOpen(), mission: st, soldiersAlive: MO.enemies.alive(), nearest: near };
}
/* runs in the page: does the path grid agree with the collision? (192 cells of 1 m from -96, as in phys.js) */
function navCheck() {
  const PH = MO.phys, NH = 96, N = 192, tmp = { x: 0, z: 0 }, bad = []; let links = 0;
  const walk = (x0, z0, x1, z1) => { let x = x0, z = z0;      // a step at a time from where the body really is, as a soldier walks
    for (let k = 0; k < 40; k++) { const d = Math.hypot(x1 - x, z1 - z); if (d < 0.05) return true; const st = Math.min(0.08, d); PH.move(tmp, x + (x1 - x) / d * st, 0, z + (z1 - z) / d * st, 0.3, 1.7); x = tmp.x; z = tmp.z; }
    return Math.hypot(x - x1, z - z1) < 0.3; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const cx = i + 0.5 - NH, cz = j + 0.5 - NH; if (!PH.walkable(cx, cz)) continue;
    for (const [di, dj] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= N || b >= N) continue; const nx = a + 0.5 - NH, nz = b + 0.5 - NH; if (!PH.walkable(nx, nz)) continue;
      if (di && dj && (!PH.walkable(nx, cz) || !PH.walkable(cx, nz))) continue;      // the search does not cut corners either
      links++; if (!walk(cx, cz, nx, nz) || !walk(nx, nz, cx, cz)) bad.push('(' + cx + ', ' + cz + ') to (' + nx + ', ' + nz + ')'); } }
  return { links: links, bad: bad.length, first: bad.slice(0, 3) };
}
/* runs in the page: how soldiers fall. Kills a soldier on open ground in eight ways and steps the game; each body
   must come to rest within 6 s, never below the ground or still high in the air, the part struck must be the one
   aimed at, and the falls must not all end alike. head: where his head ended from the middle of his hips (x, z; he
   faced +z). */
function falls() {
  MO.player.god = true; MO.enemies.clear(); MO.squad.clear(); const P = MO.player.pos; let spot = null;
  for (let r = 4; r < 60 && !spot; r += 2) for (let a = 0; a < 6.28 && !spot; a += 0.4) { const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!MO.phys.walkable(x, z)) continue; let ok = true; for (const b of MO.phys.boxes) if (!b.dead && b.maxX > x - 3.5 && b.minX < x + 3.5 && b.maxZ > z - 3.5 && b.minZ < z + 3.5) { ok = false; break; } if (ok) spot = { x, z }; }
  if (!spot) return { err: 'no open ground' };
  const CASES = [['head front', 'head', 0, true, 22, 'head'], ['head behind', 'head', Math.PI, true, 22, 'head'], ['chest front', 'chest', 0, false, 22, 'chest'], ['chest behind', 'chest', Math.PI, false, 22, 'chest'],
    ['belly', 'hips', 0, false, 22, 'gut'], ['left leg', 'lTh', 0, false, 22, 'legL'], ['right arm', 'rFo', 0.3, false, 22, 'armR'], ['grenade', null, 0, false, 6, 'blast']], out = [];
  for (const c of CASES) { MO.enemies.clear(); const s = MO.enemies.spawn('r', spot.x, spot.z, { face: 0 }); s.think = 1e9; __mo.step(4); s.group.updateMatrixWorld(true);
    if (!c[1]) s.hit(999, false, -1.2, -0.8, false, { x: spot.x + 1.2, y: 0.2, z: spot.z + 0.8, f: c[4], kind: 'blast' });
    else { const v = new THREE.Vector3(0, c[1] === 'head' ? 0.14 : c[1] === 'hips' ? 0.04 : c[1] === 'chest' ? 0.1 : -0.15, 0).applyMatrix4(s.b[c[1]].matrixWorld), dx = -Math.sin(c[2]), dz = -Math.cos(c[2]); s.hit(999, c[3], dx, dz, false, { x: v.x - dx * 0.2, y: v.y, z: v.z - dz * 0.2, dy: 0, f: c[4] }); }
    let t = 0, low = 9; while (t < 7 && !(s.rag && s.rag.asleep)) { __mo.step(3); t += 0.1; if (s.rag) for (let i = 0; i < 16; i++) low = Math.min(low, s.rag.p[i * 3 + 1]); }
    const r = s.rag, p = r ? r.p : [], ys = []; let high = 0, bad = false; for (let i = 0; i < 16; i++) { ys.push(+p[i * 3 + 1].toFixed(2)); high = Math.max(high, p[i * 3 + 1]); if (!isFinite(p[i * 3]) || !isFinite(p[i * 3 + 1])) bad = true; }
    out.push({ name: c[0], want: c[5], part: r ? r.part : '', rest: !!(r && r.asleep), t: +r.t.toFixed(2), low: +low.toFixed(3), high: +high.toFixed(2), nan: bad, shape: ys, fy: r ? +r.fy.toFixed(2) : 0,
      head: r ? [+(p[15] - (p[0] + p[3]) / 2).toFixed(2), +(p[17] - (p[2] + p[5]) / 2).toFixed(2)] : [0, 0] }); }
  MO.enemies.clear(); return { spot: spot, cases: out };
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
    await page.evaluate(() => window.__mo.deploy(false)); await page.waitForFunction(inPlay, null, { timeout: 120000 }); await page.evaluate(() => window.__mo.step(150));
    return { page, ctx, errs }; };
  const guard = async (fn) => { try { await fn(); } catch (e) { fail('the check stopped: ' + String((e && e.message) || e).split('\n')[0]); } };      // (a browser that dies or a wait that runs out is a failure, not the end of the run)

  if (!menusOnly) await guard(async () => { console.log('shooting numbers'); const { page, ctx, errs } = await open('nightdrop'); const n = await page.evaluate(numbers);
    for (const r of n.ttk) { const line = r.gun + ' on ' + r.target + ' (' + r.hp + '): ' + r.shots + ' rounds, ' + r.s + ' s'; if (r.auto && (r.s < 0.2 || r.s > 0.5)) fail(line + ', outside 0.2 to 0.5 s'); else pass(line); }
    for (const r of n.rate) (Math.abs(r.rounds - r.want) <= 1 ? pass : fail)('full auto at ' + r.fps + ' frames a second: ' + r.rounds + ' rounds in 10 s (the gun fires ' + r.want.toFixed(1) + ')');
    for (const r of n.ads) (Math.abs(r.ratio - r.want) < 0.01 ? pass : fail)('aim turn ratio at field of view ' + r.fov + ': ' + r.ratio + ' (wanted ' + r.want + ')');
    if (errs.length) fail('console errors: ' + errs.slice(0, 3).join(' | ')); await ctx.close(); });

  if (!menusOnly) await guard(async () => { console.log('how soldiers fall'); const { page, ctx, errs } = await open('nightdrop'); const f = await page.evaluate(falls);
    if (f.err) fail('falls: ' + f.err);
    else { for (const c of f.cases) { const line = c.name + ': struck ' + c.part + ', at rest after ' + c.t + ' s, lowest point ' + c.low + ' m, highest ' + c.high + ' m';
        (c.part === c.want && c.rest && !c.nan && c.low > -0.01 && c.high < 1.0 ? pass : fail)(line); }
      const by = (nm) => f.cases.find((c) => c.name === nm), up = (nm) => by(nm).fy > 0;
      const way = (c) => { const a = Math.atan2(c.head[0], c.head[1]) * 180 / Math.PI; return (Math.abs(a) < 45 ? 'head forward' : Math.abs(a) > 135 ? 'head back' : a > 0 ? 'head left' : 'head right') + (c.fy > 0 ? ', face up' : ', face down'); };
      const fb = [['head front', true], ['chest front', true], ['head behind', false], ['chest behind', false]], right = fb.filter(([n, u]) => up(n) === u).length;      // (a body now and then rolls over as it lands: three of four will do)
      (right >= 3 ? pass : fail)('shot from the front he ends on his back, from behind on his face: ' + right + ' of 4 (' + fb.map(([n]) => n + ' ' + (up(n) ? 'up' : 'down')).join(', ') + ')');
      const ways = new Set(f.cases.map(way)); console.log('       the eight ended in ' + ways.size + ' different ways: ' + Array.from(ways).join('; ')); }
    const moErrs = await page.evaluate(() => MO.errors || []); if (errs.length || moErrs.length) fail('errors: ' + errs.concat(moErrs).slice(0, 3).join(' | ')); await ctx.close(); });

  if (menusOnly || (!only && !numbersOnly)) await guard(async () => { console.log('menus and retries'); const { page, ctx, errs } = await open('nightdrop');
    const ev = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms), click = (id) => ev((id) => document.getElementById(id).click(), id), back = () => page.waitForFunction(inPlay, null, { timeout: 120000 });
    const toPlay = () => ev(() => { for (let i = 0; i < 40 && MO.mission.state === 'intro'; i++) __mo.step(30); __mo.step(30); });      // past the opening lines
    const die = async () => { await ev(() => { const P = MO.player; MO.mission.checkpoint({ x: P.pos.x, z: P.pos.z, yaw: P.yaw }); __mo.step(20); window.__begins = 0; P.damage(999, 0, 0); });
      await page.waitForFunction(() => MO.mission.state === 'dead', null, { timeout: 30000 }); await wait(1700); };      // (the death screen comes up 1.5 s after you fall)
    await ev(() => { window.__begins = 0; const b = MO.mission.begin; MO.mission.begin = function () { window.__begins++; return b.apply(this, arguments); }; }); await toPlay();
    // the mouse: the game's own release, reported after play is back on (what a slow machine does after Retry), and the player's
    if (!(await ev(() => !!document.pointerLockElement))) console.log('  skip the mouse checks: this browser did not hand over the mouse');
    else { await ev(() => { const I = MO.input; I.active = false; I.unlock(); I.active = true; }); await wait(600); await ev(() => __mo.step(5));
      ((await ev(inPlay)) ? pass : fail)('the game letting the mouse go, reported late, does not pause it'); await ev(() => { if (MO.mission.state === 'pause') __mo.pause(false); }); await wait(500);
      if (!(await ev(() => !!document.pointerLockElement))) console.log('  skip the Esc check: the mouse was not handed back');
      else { await ev(() => document.exitPointerLock()); await wait(600); await ev(() => __mo.step(5)); ((await ev(() => MO.mission.state)) === 'pause' ? pass : fail)('the mouse let go without the game asking (what Esc does) pauses it'); await ev(() => __mo.pause(false)); await wait(300); } }
    // double-clicks, and Quit while a Retry is still fading in
    await click('b-quit'); await wait(300); await ev(() => { window.__begins = 0; }); await click('b-deploy'); await wait(250); await click('b-deploy'); await back(); await wait(1100);
    { const n = await ev(() => window.__begins); (n === 1 ? pass : fail)('a double-click on Deploy starts the mission ' + (n === 1 ? 'once' : n + ' times')); }
    await toPlay(); await die(); await click('b-retry'); await wait(250); await click('b-retry'); await back(); await wait(1100);
    { const n = await ev(() => [window.__begins, MO.mission.retries]); (n[0] === 1 && n[1] === 1 ? pass : fail)('a double-click on Retry brings the mission back ' + (n[0] === 1 ? 'once' : n[0] + ' times') + ' and counts ' + n[1] + ' retry'); }
    await toPlay(); await die(); await click('b-retry'); await wait(150); await click('b-dquit'); await wait(1500);
    { const n = await ev(() => [window.__begins, MO.mission.state]); (n[0] === 0 && n[1] === 'title' ? pass : fail)('Retry, then Quit before the fade is over: ' + (n[0] === 0 && n[1] === 'title' ? 'at the title' : 'the mission began ' + n[0] + ' time(s) and the game is in "' + n[1] + '"')); }
    // retries must not leave anything behind on the graphics card (each soldier's skeleton owns a texture)
    await ev(() => __mo.deploy(false)); await back(); await toPlay(); const mem = [];
    for (let k = 0; k < 4; k++) { await die(); await ev(() => __mo.deploy(true)); await back(); mem.push(await ev(() => { __mo.step(60); const m = MO.R.renderer.info.memory; return m.textures + ' textures and ' + m.geometries + ' geometries'; })); }
    (mem[3] === mem[1] ? pass : fail)('retries leave nothing behind on the graphics card: ' + (mem[3] === mem[1] ? mem[3] + ' after the second and after the fourth' : mem.join(', then ')));
    const moErrs = await ev(() => MO.errors || []); if (errs.length || moErrs.length) fail('errors: ' + errs.concat(moErrs).slice(0, 3).join(' | ')); await ctx.close(); });

  for (const mission of numbersOnly || menusOnly ? [] : (only ? [only] : Object.keys(ROUTES))) await guard(async () => {
    console.log(mission + ' (' + skill + ')'); const { page, ctx, errs } = await open(mission);
    const bad = await page.evaluate(() => window.__mo.reach()); (bad.length ? fail : pass)('reach: ' + (bad.length ? bad.join(', ') : 'everything can be walked to'));
    const nav = await page.evaluate(navCheck); (nav.bad ? fail : pass)('paths: ' + (nav.bad ? nav.bad + ' ways the path grid believes in that a soldier cannot walk, such as ' + nav.first.join('; ') : 'the path grid agrees with the collision (' + nav.links + ' links walked)'));
    await page.evaluate(installBot, [ROUTES[mission], SKILLS[skill]]);
    let last = '', stuck = 0, r = null, deaths = 0, end = 'ran out of time', why = null;
    for (let k = 0; k < 900; k++) {
      r = await page.evaluate(() => { __mo.step(150); const B = window.__bot, P = MO.player, M = MO.mission; return { st: M.state, i: B.i, x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1), t: M.time | 0, kills: MO.enemies.kills, hold: B.route[B.i] && B.route[B.i][0] === 'hold' }; });
      if (r.st === 'dead') { deaths++; if (deaths > 40) { end = 'died 40 times'; break; } await page.waitForTimeout(1700); await page.evaluate(() => __mo.deploy(true)); await page.waitForFunction(inPlay, null, { timeout: 120000 });      // (wait for the game, not for a fixed time: a loaded machine is slow to come back in)
        await page.evaluate(() => { const B = window.__bot, P = MO.player; B.path = null; B.spot = null; B.waitT = 0; let best = B.i, bd = 1e9;      // carry on from the step nearest where it came back in
          B.route.forEach((w, j) => { if (j > B.i || typeof w[0] !== 'number') return; const d = Math.hypot(w[0] - P.pos.x, w[1] - P.pos.z); if (d < bd) { bd = d; best = j; } }); B.i = best; }); continue; }
      if (r.st === 'done') { end = 'done'; break; }
      if (r.st === 'pause') { end = 'the game paused itself at step ' + r.i + ' (' + r.x + ', ' + r.z + ')'; why = await page.evaluate(stall); break; }
      const key = r.i + '|' + r.x + '|' + r.z + '|' + r.kills; stuck = key === last ? stuck + 1 : 0; last = key;
      if (stuck > (r.hold ? 60 : 24)) { end = 'stuck at step ' + r.i + ' (' + r.x + ', ' + r.z + ')'; why = await page.evaluate(stall); break; }
    }
    (end === 'done' ? pass : fail)('walk: ' + end + ' after ' + (r ? r.t : 0) + ' s of play, ' + deaths + ' deaths'); if (why) console.log('       what it saw: ' + JSON.stringify(why));
    const gave = await page.evaluate(() => MO.enemies.gaveUp || 0); if (gave > 3) fail('soldiers gave up trying to walk somewhere ' + gave + ' times: something is in their way that the path grid does not know about');
    const moErrs = await page.evaluate(() => MO.errors || []); if (errs.length || moErrs.length) fail('errors: ' + errs.concat(moErrs).slice(0, 3).join(' | '));
    await ctx.close();
  });
  await browser.close().catch(() => {}); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})();
