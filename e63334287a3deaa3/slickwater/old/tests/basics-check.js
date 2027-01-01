/* Basics check: node tests/basics-check.js   (exit 1 on any failure). Serve the repo root first; BASE overrides the address.
   One regression check for each thing the December 2026 audit found broken: pausing with a key at every screen rate,
   letting the mouse go, the hidden job timer, objectives with no place, a touch-screen laptop, a phone held upright,
   the first-run tips, the far camera, damage, and posts and traffic lights that are really there.
   The page's clock is replaced, so "60 Hz" means exactly one 60 Hz step a frame, and nothing is drawn. */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8816';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const clock = () => {
  localStorage.setItem('slickwater:preview', '1');
  let q = [], now = 0; window.requestAnimationFrame = (f) => { q.push(f); return q.length; }; performance.now = () => now;
  window.__tick = (ms, n) => { for (let i = 0; i < (n || 1); i++) { now += ms; const r = q; q = []; r.forEach((f) => f(now)); } };
};
async function open(b, o) {
  const ctx = await b.newContext(Object.assign({ viewport: { width: 640, height: 360 } }, o.ctx)); const p = await ctx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.addInitScript(clock); if (o.init) await p.addInitScript(o.init); if (o.save) await p.addInitScript((s) => { if (!localStorage.getItem('slickwater:save')) localStorage.setItem('slickwater:save', s); }, typeof o.save === 'string' ? o.save : JSON.stringify(o.save));
  await p.goto(BASE + '/e63334287a3deaa3/slickwater/?low' + (o.q || '')); await p.waitForFunction('window.__ready', null, { timeout: 90000, polling: 100 });
  await p.evaluate(() => { SW.R.draw = () => {}; __tick(16.6667, 2); SW.game.start(); __tick(16.6667, 4); });
  return { p, ctx, errs };
}
const HZ = 1000 / 60;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  {
    const { p, ctx, errs } = await open(b, { q: '&only=player,vehicle,mission,missions/first,hints,hud', save: { v: 1, settings: {}, missions: { 'borrowed-time': { done: true, best: 90 } }, cash: 400 } });
    // ---- real key presses, at the frame rates screens really have
    for (const hz of [60, 144, 30]) for (const key of ['Escape', 'KeyP']) {
      let n = 0;
      for (let i = 0; i < 6; i++) {
        await p.keyboard.down(key); await p.evaluate((ms) => __tick(ms, 3), 1000 / hz); await p.keyboard.up(key);
        if (await p.evaluate(() => SW.state) === 'pause') n++;
        await p.evaluate(() => { SW.game.resume(); }); await p.evaluate((ms) => __tick(ms, 1 + 2), 1000 / hz);
      }
      ok(n === 6, key + ' at ' + hz + ' Hz paused ' + n + ' of 6 times');
    }
    await p.keyboard.press('Escape'); await p.evaluate((ms) => __tick(ms), HZ); const was = await p.evaluate(() => SW.state);
    await p.evaluate((ms) => __tick(ms, 40), HZ); await p.keyboard.press('Escape'); await p.evaluate((ms) => __tick(ms), HZ);
    ok(was === 'pause' && await p.evaluate(() => SW.state) === 'play', 'a second Esc resumes');
    // ---- the mouse let go without a key press (what Chrome does with the first Esc)
    let r = await p.evaluate((ms) => { SW.emit('pointerlock', false); const a = SW.state; __tick(ms, 2); SW.game.resume(); __tick(ms, 2); SW.hud.toggleMap(); SW.emit('pointerlock', false); return [a, SW.state, SW.hud.mapOpen()]; }, HZ);
    ok(r[0] === 'pause', 'letting the mouse go pauses'); ok(r[1] === 'play' && r[2] === false, 'with the map open it closes the map instead');
    // ---- the big map holds the game still, and lets it go again
    r = await p.evaluate((ms) => { SW.hud.toggleMap(); __tick(ms, 1); const a = SW.time; __tick(ms, 60); const b = SW.time; SW.hud.toggleMap(); __tick(ms, 60); return [b - a, SW.time - b, SW.state]; }, HZ);
    ok(r[0] === 0 && r[1] > 0.5 && r[2] === 'play', 'time stands still while the big map is open (' + r[0] + ' s) and runs on after it (' + r[1].toFixed(2) + ' s)');
    // ---- the job clock
    r = await p.evaluate((ms) => { SW.mission.start('lunch-rush'); __tick(ms, 2); const a = SW.mission.clock.left, t1 = document.querySelector('.obj-clock').textContent, h1 = document.querySelector('.obj-clock').hidden; __tick(ms, 300); const t2 = document.querySelector('.obj-clock').textContent;
      SW.mission.clock.left = 9; __tick(ms, 2); const late = document.querySelector('.obj-clock').classList.contains('late'); SW.mission.fail('x'); __tick(ms, 2); return { a, t1, h1, t2, late, after: document.querySelector('.obj-clock').hidden, clock: SW.mission.clock }; }, HZ);
    ok(!r.h1 && /^\d:\d\d$/.test(r.t1) && r.t1 !== r.t2, 'Lunch Rush shows its clock counting down (' + r.t1 + ' then ' + r.t2 + ')'); ok(r.late, 'the clock turns red in the last 10 s'); ok(r.after && !r.clock, 'and goes away with the job');
    // ---- a job's lines stop with it: giving one up says no more, and the next one starts with its own
    r = await p.evaluate((ms) => { const line = () => (document.querySelector('.sw-subs').hidden ? '' : document.querySelector('.sub-line').textContent), more = () => { SW.hud.say('Odell', 'left over 1'); SW.hud.say('Odell', 'left over 2'); };
      SW.mission.start('lunch-rush'); const own = line(); more(); __tick(ms, 2); SW.mission.abandon(); __tick(ms, 2); const quit = line(); more(); __tick(ms, 2); SW.mission.start('lunch-rush'); __tick(ms, 2); const next = line();
      let late = 0; for (let i = 0; i < 20; i++) { __tick(ms, 60); if (/left over/.test(line())) late++; } SW.mission.abandon(); __tick(ms, 300); return { own, quit, next, late }; }, HZ);
    ok(r.own && !r.quit && r.next === r.own && !r.late, 'a job given up says no more, and the next starts with its own line (' + [r.own.slice(0, 24), r.quit, r.next.slice(0, 24), r.late].join(' | ') + ')');
    // ---- an objective with no place has no distance and no arrow
    r = await p.evaluate((ms) => { __tick(ms, 400); SW.mission.objective = { text: 'Lose the Harbor Patrol', x: null, z: null, r: 0 }; __tick(ms, 10); const q = (s) => document.querySelector(s).hidden; const a = [q('.obj-dist'), q('.mini-dist')]; SW.mission.objective = null; __tick(ms, 2); return a; }, HZ);
    ok(r[0] && r[1], 'an objective with no place shows no distance');
    // ---- the result card tells the money right and gets out of the way
    r = await p.evaluate((ms) => { const d = { id: 'q', title: 'Q', reward: 400 }; SW.emit('mission:done', d, { reward: 550, bonus: 150, time: 75, best: false, bestTime: 70 }); __tick(ms, 2); return document.querySelector('.scr-result').innerText; }, HZ);
    ok(/\$550/.test(r) && /\$150/.test(r) && !/\$700/.test(r) && /1:15/.test(r) && /1:10/.test(r), 'result card: ' + r.replace(/\s+/g, ' '));
    await p.evaluate((ms) => __tick(ms, 60), HZ); await p.keyboard.press('KeyW'); ok(await p.evaluate(() => document.querySelector('.scr-result').hidden), 'any key closes it');
    r = await p.evaluate((ms) => { SW.emit('mission:fail', { id: 'q', title: 'Q' }, 'No'); __tick(ms, 300); return document.querySelector('.scr-result').hidden; }, HZ); ok(r, 'it closes by itself within 5 s');
    // ---- far camera, on foot and in a car, remembered
    const camD = () => p.evaluate(() => Math.hypot(SW.R.camera.position.x - SW.player.pos.x, SW.R.camera.position.z - SW.player.pos.z));
    r = await p.evaluate((ms) => { SW.player.pos.x = 434; SW.player.pos.z = 104; SW.player.yaw = 1.57; __tick(ms, 90); return 0; }, HZ); const d0 = await camD();
    await p.keyboard.press('KeyC'); await p.evaluate((ms) => __tick(ms, 120), HZ); const d1 = await camD();
    ok(d1 > d0 * 1.35, 'C: the camera goes from ' + d0.toFixed(1) + ' to ' + d1.toFixed(1) + ' m on foot');
    await p.evaluate((ms) => { const v = SW.vehicles.spawn('sedan', 440, 104, 1.57, {}); SW.vehicles.enter(v); __tick(ms, 150); }, HZ); const c1 = await camD();
    await p.keyboard.press('KeyC'); await p.evaluate((ms) => __tick(ms, 150), HZ); const c0 = await camD();
    ok(c1 > c0 * 1.35, 'and from ' + c0.toFixed(1) + ' to ' + c1.toFixed(1) + ' m in a car'); ok(await p.evaluate(() => JSON.parse(localStorage.getItem('slickwater:save')).settings.farCam === false), 'the choice is saved');
    // ---- damage: smoke, less power, a bar
    r = await p.evaluate((ms) => { const v = SW.player.vehicle, run = (h) => { v.pos.set(300, 0, 104); v.cx = v.px = 300; v.cz = v.pz = 104; v.vel.set(0, 0, 0); v.yaw = v.cyaw = v.pyaw = 1.57; v.health = h; SW.input.set('moveZ', 1); __tick(ms, 240); SW.input.set('moveZ', 0); return v.speed; }; const a = run(100), bar1 = document.querySelector('.spd-cond i').style.transform, b2 = run(0); __tick(ms, 5); const s = SW.R.scene.children.filter((o) => o.isInstancedMesh && o.visible && o.renderOrder === 3).length; return { a, b2, bar1, bar2: document.querySelector('.spd-cond i').style.transform, s }; }, HZ);
    ok(r.a > 15 && r.b2 < r.a * 0.55 && r.b2 > 4, 'a sedan reaches ' + r.a.toFixed(1) + ' m/s in 4 s when sound and ' + r.b2.toFixed(1) + ' when wrecked'); ok(r.bar1 !== r.bar2 && r.s === 1, 'its bar empties and it smokes');
    // ---- running into a parked car does not knock you down; a moving one does
    r = await p.evaluate((ms) => { const V = SW.vehicles, P = SW.player; V.exit(); __tick(ms, 30); SW.vehicles.list.slice().forEach((v) => V.remove(v)); const c = V.spawn('sedan', 500, 100, 1.57, {}); P.pos.set(494, 0, 100); P.camYaw = P.yaw = 1.57; P.health = 100; SW.input.set('sprint', 1); SW.input.set('moveZ', 1); __tick(ms, 300); SW.input.set('sprint', 0); SW.input.set('moveZ', 0); return { hp: P.health, moved: c.pos.x }; }, HZ);
    ok(r.hp === 100, 'running into a parked car for 5 s leaves health at ' + r.hp);
    // ---- the first-run tips
    r = await p.evaluate((ms) => { SW.save.hints = {}; SW.game.start(); const seen = []; for (let i = 0; i < 40; i++) { __tick(ms, 60); const h = document.querySelector('.sw-hint'); if (!h.hidden && seen.indexOf(h.lastChild.textContent) < 0) seen.push(h.lastChild.textContent); } return { seen, saved: Object.keys(JSON.parse(localStorage.getItem('slickwater:save')).hints) }; }, HZ);
    ok(r.seen.length >= 2 && /W A S D/.test(r.seen[0]) && /coral ring/.test(r.seen[1]) && r.saved.indexOf('move') >= 0, 'tips: ' + r.seen.map((s) => s.slice(0, 40)).join(' | '));
    r = await p.evaluate((ms) => { SW.game.start(); let n = 0; for (let i = 0; i < 20; i++) { __tick(ms, 60); if (!document.querySelector('.sw-hint').hidden && /W A S D/.test(document.querySelector('.sw-hint').textContent)) n++; } return n; }, HZ); ok(r === 0, 'and never again');
    ok(await p.evaluate(() => !!document.querySelector('.scr-title a[href="/e63334287a3deaa3/"]') && !!document.querySelector('.scr-pause a[href="/e63334287a3deaa3/"]')), 'the title and pause menus link to the Back Room');
    ok(!errs.length && !(await p.evaluate(() => SW.errors.length)), 'no errors ' + errs.concat(await p.evaluate(() => SW.errors)).join(' | ')); await ctx.close();
  }
  { // ---- a laptop with a touch screen: the mouse is the main pointer
    const { p, ctx } = await open(b, { q: '&only=player,hud', ctx: { hasTouch: true, viewport: { width: 1366, height: 768 } }, init: () => { const m = window.matchMedia.bind(window); window.matchMedia = (q) => (/pointer: coarse/.test(q) ? { matches: false, addListener() {}, addEventListener() {} } : m(q)); } });
    const r = await p.evaluate((ms) => { const y = SW.player.camYaw; const v = document.getElementById('view'); Object.defineProperty(document, 'pointerLockElement', { get: () => v }); const e = new MouseEvent('mousemove', { movementX: 120 }); document.dispatchEvent(e); __tick(ms, 3); return { touch: SW.touch, turned: Math.abs(SW.player.camYaw - y), tc: !!document.querySelector('.sw-tc') }; }, HZ);
    ok(!r.touch && !r.tc && r.turned > 0.05, 'touch-screen laptop: no touch buttons, and the mouse looks around (' + r.turned.toFixed(2) + ' rad)'); await ctx.close();
  }
  { // ---- a phone held upright: the "turn your phone" card pauses the game
    const { p, ctx } = await open(b, { q: '&only=player,hud', ctx: { hasTouch: true, isMobile: true, viewport: { width: 800, height: 380 } } });
    ok(await p.evaluate(() => SW.touch && SW.state === 'play'), 'phone sideways: touch controls, playing'); await p.setViewportSize({ width: 390, height: 844 });
    const r = await p.evaluate((ms) => { __tick(ms, 2); const t = SW.time; __tick(ms, 120); return { s: SW.state, dt: SW.time - t }; }, HZ); ok(r.s === 'pause' && r.dt === 0, 'phone upright: ' + r.s + ', ' + r.dt + ' s pass behind the card'); await ctx.close();
  }
  { // ---- posts are solid, and every four-way crossroads shows the light its cars obey
    const { p, ctx } = await open(b, { q: '&only=stream,player,vehicle' });
    const r = await p.evaluate((ms) => {
      const C = SW.city, lamp = C.chunk(4, 1).props.find((q) => q.type === 'lamp' && q.x > 4 * 96 + 50 && q.z < 96 + 8), V = SW.vehicles, v = V.spawn('sedan', lamp.x - 30, lamp.z, Math.PI / 2, {}); V.enter(v); v.vel.set(18, 0, 0); SW.input.set('moveZ', 1); __tick(ms, 90); SW.input.set('moveZ', 0);
      const out = { stopped: v.health < 100, bench: 0, poles: 0, lit: 0 }; for (const ch of C.chunks) for (const q of ch.props) { if (q.type === 'signal') out.poles++; if (q.type === 'bench' && ch.circles.some((c) => Math.hypot(c.x - q.x, c.z - q.z) < 0.01)) out.bench++; if (q.type === 'bench') out.benches = (out.benches || 0) + 1; }
      out.nodes = C.nodes.filter((n) => n.lights).length; const L = SW.R.scene.children.find((o) => o.name === 'sw-signals'); out.lit = L.count; return out; }, HZ);
    ok(r.stopped, 'a car hits a lamp post instead of passing through it'); ok(r.bench === r.benches && r.bench > 10, r.bench + ' of ' + r.benches + ' benches are solid'); ok(r.poles === r.nodes * 4 && r.lit > 20, r.poles + ' traffic lights for ' + r.nodes + ' four-way crossroads, ' + r.lit + ' lit near the player'); await ctx.close();
  }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
