/*
 * Longspur: plays the game by script in headless Chrome and says what broke.
 *
 *   python3 -m http.server 8977          (in the repo folder)
 *   BASE=http://127.0.0.1:8977 node e63334287a3deaa3/longspur/tests/play-check.js [story] [menus] [touch]
 *
 * story   a scripted player takes all five jobs and one poster from start to finish (about 4 minutes)
 * menus   the title, a shop, a night at the hotel, the train, going down, saving and Continue, through the real buttons
 * touch   a phone-sized screen with real touches and the game's own draw loop: stick, look, aim, fire, Use, pause, map
 *
 * The story run steps the game itself (window.__lsStop stops the page's loop; LS.skipDraw skips the picture) so it
 * is quick; it tops the player's health up and counts what was lost, so it checks that every job can be finished,
 * not that it is fair. The touch run uses the page's own loop, which is slow without a graphics card.
 */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8977', want = process.argv.slice(2), all = !want.length;
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'];
let failed = 0; const ok = (what, pass, got) => { if (!pass) failed++; console.log((pass ? 'ok   ' : 'FAIL ') + what + (pass ? '' : '   got ' + JSON.stringify(got))); };
async function open(b, o) {
  const ctx = await b.newContext({ viewport: { width: o.w || 640, height: o.h || 360 }, hasTouch: !!o.touch, isMobile: !!o.touch }), p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|favicon/.test(m.text())) p.errs.push(m.text()); });
  await p.addInitScript((stop) => { try { localStorage.setItem('longspur:preview', '1'); localStorage.removeItem('longspur:v1'); } catch (e) {} window.__lsStop = stop; }, !o.loop);
  await p.goto(BASE + '/e63334287a3deaa3/longspur/'); await p.waitForFunction('window.__lsReady', null, { timeout: 240000 }); p.ctx = ctx; return p;
}
// helpers that run in the page
const KIT = `const LS = __ls, pl = LS.player, I = LS.input, L = LS.life, S = LS.story, wait = (ms) => new Promise((r) => setTimeout(r, ms)); LS.skipDraw = true; let lost = 0, lastHp = 100, clock = 0, lastHit = 0;
  let downs = 0; const tick = () => { LS.tick(1 / 30); const h = pl.a.hp; if (h < lastHp) lost += lastHp - h; if (pl.a.dead) { downs++; pl.a.dead = false; pl.a.fall = 0; pl.downT = 0; pl.a.g.rotation.set(0, 0, 0); } if (pl.a.hp < 70) pl.a.hp = 100; lastHp = pl.a.hp; };
  const run = (s, f) => { const n = Math.round(s * 30); for (let i = 0; i < n; i++) { if (f && f(i / 30) === false) return i / 30; tick(); if (i % 3 === 0) LS.draw(0.1); } return s; };
  const use = () => { run(0.2); const lb = pl.use ? (typeof pl.use.label === 'function' ? pl.use.label() : pl.use.label) : 'none'; I.press.use = true; run(0.2); return lb; };
  const go = (x, z) => { if (pl.a.mount) pl.a.off(); pl.a.place(x, z, 0); run(0.3); }, sp = (k, i) => LS.town.spots[k][i || 0], sheriff = () => { const q = sp('sheriff'); go(q.x, q.z + 1.5); return use(); };
  const aimAt = (e, t, up, tight) => { I.aim = true; const c = LS.gfx.cam.position, dx = e.x - c.x, dy = e.y + up - c.y, dz = e.z - c.z, wy = Math.atan2(-dx, -dz), wp = Math.atan2(dy, Math.hypot(dx, dz)); pl.yaw += LS.wrap(wy - pl.yaw) * 0.3; pl.pitch += (wp - pl.pitch) * 0.3; I.fire = Math.abs(LS.wrap(wy - pl.yaw)) < tight && Math.abs(wp - pl.pitch) < Math.max(tight, 0.02) && Math.floor(t * 2) % 2 === 0; };
  const foes = () => { const al = []; for (const g of L.gangs) for (const a of g) if (!a.dead) al.push(a); return al.sort((a, b) => Math.hypot(a.x - pl.a.x, a.z - pl.a.z) - Math.hypot(b.x - pl.a.x, b.z - pl.a.z)); };
  const spotBy = (e, t) => { for (let k = 0; k < 24; k++) { const an = t * 2.3 + k * 1.7, r = 12 + (k % 4) * 4, x = e.x + Math.sin(an) * r, z = e.z + Math.cos(an) * r; if (LS.land.slope(x, z) < 0.3 && LS.land.depth(x, z) <= 0 && LS.col.sees(x, LS.land.h(x, z) + 1.5, z, e.x, e.y + 1.3, e.z)) return [x, z]; } return [e.x + 14, e.z]; };
  LS.on('hitmark', () => { lastHit = clock; });
  const fight = (max) => { let tp = -9; lastHit = clock; run(max || 200, (t) => { clock += 1 / 30; const al = foes(); if (!al.length) return false; const e = al[0], d = Math.hypot(e.x - pl.a.x, e.z - pl.a.z); if ((d > 45 || clock - lastHit > 7) && t - tp > 5) { tp = t; lastHit = clock; const q = spotBy(e, t); pl.a.place(q[0], q[1], 0); } aimAt(e, t, 1.2, 0.03); }); I.aim = I.fire = false; run(1); return foes().length; };
  const who = () => foes().map((a) => ({ name: a.name, x: Math.round(a.x), z: Math.round(a.z), y: +a.y.toFixed(1), ground: +LS.land.h(a.x, a.z).toFixed(1), hp: Math.round(a.hp), away: Math.round(Math.hypot(a.x - pl.a.x, a.z - pl.a.z)), seen: LS.col.sees(pl.a.x, pl.a.y + 1.5, pl.a.z, a.x, a.y + 1.3, a.z), riding: !!a.mount }));
  const refill = () => { LS.save.ammo.revolver = 300; LS.save.ammo.rifle = 300; LS.save.ammo.shot = 100; };
  const click = (txt) => { const b = [...document.querySelectorAll('.scr .btn')].find((x) => x.textContent.trim().startsWith(txt)); if (!b) return false; b.click(); return true; };`;
async function story(b) {
  const p = await open(b, {}), r = await p.evaluate(`(async () => { ${KIT} const out = { done: [], fail: [] }; LS.on('jobDone', (n, pay) => { out.done.push(n + ' $' + pay + ' lost ' + Math.round(lost)); lost = 0; }); LS.on('jobFail', (n, why) => out.fail.push(n + ': ' + why));
    click('New game'); await wait(700); LS.skipDraw = true; refill(); run(1);
    // 1: the Sheriff, the horse, the bottles
    sheriff(); go(pl.horse.x + 1.2, pl.horse.z); use(); run(1); out.mounted = !!pl.a.mount; go(170, 34); run(1); out.bottles = S.bottles.filter((x) => !x.dead).length;
    run(60, (t) => { const x = S.bottles.find((q) => !q.dead); if (!x) return false; aimAt({ x: x.x, y: x.y, z: x.z }, t, 0, 0.004); }); I.aim = I.fire = false; run(0.5); out.bottlesLeft = S.bottles.filter((x) => !x.dead).length; sheriff(); run(0.5);
    // 2: the rustlers
    refill(); sheriff(); let q = sp('rancher'); go(q.x + 1, q.z + 1); use(); q = sp('rustle'); go(q.x + 30, q.z + 10); run(1); out.rustlersLeft = fight(); if (out.rustlersLeft) out.stuck = { at: 'rustlersLeft', me: [Math.round(pl.a.x), Math.round(pl.a.z)], who: who() }; q = sp('rancher'); go(q.x + 1, q.z + 1); use(); run(1);
    // 3: the pay coach
    refill(); sheriff(); let c = S.coach; out.coach = !!c; if (c) { go(c.x + 3, c.z + 3); use(); let T0 = 0; run(900, (t) => { c = S.coach; if (!c || !S.job || S.job.id !== 'pay' || S.job.goal !== LS.t('Ride guard on the coach to Pewter Mine')) return false; const al = foes(); if (al.length) { aimAt(al[0], t, 1.2, 0.03); if (Math.hypot(al[0].x - pl.a.x, al[0].z - pl.a.z) > 50 && t - T0 > 4) { T0 = t; pl.a.place(al[0].x + 20, al[0].z + 6, 0); } } else { I.aim = I.fire = false; if (Math.hypot(c.x - pl.a.x, c.z - pl.a.z) > 20) pl.a.place(c.x + 6, c.z + 6, 0); } }); I.aim = I.fire = false; out.coachHp = S.coach ? Math.round(S.coach.hp) : -1; q = sp('pay'); go(q.x + 1, q.z + 1); use(); run(1); }
    // 4: the hideout
    refill(); sheriff(); q = LS.land.P.hideout; go(q.x + 60, q.z + 60); run(1); out.hideoutLeft = fight(300); if (out.hideoutLeft) out.stuck = { at: 'hideoutLeft', me: [Math.round(pl.a.x), Math.round(pl.a.z)], who: who() }; q = sp('loot'); go(q.x + 1, q.z + 1); use(); sheriff(); run(1);
    // 5: Kell
    refill(); sheriff(); go(-20, 0); run(2); out.dusk = +LS.sky.hour.toFixed(1); out.kellLeft = fight(300); if (out.kellLeft) out.stuck = { at: 'kellLeft', me: [Math.round(pl.a.x), Math.round(pl.a.z)], who: who() }; sheriff(); run(1); out.story = LS.save.story;
    // a poster
    refill(); sheriff(); out.poster = S.job && S.job.id; if (S.job && S.job.mark) { go(S.job.mark.x + 30, S.job.mark.z + 20); run(1); out.posterLeft = fight(); if (out.posterLeft) out.stuck = { at: 'posterLeft', me: [Math.round(pl.a.x), Math.round(pl.a.z)], who: who() }; sheriff(); run(1); } out.cash = LS.save.cash; out.guns = LS.save.guns; out.downs = downs; return out; })()`);
  ok('the first job gives you a horse', r.mounted, r); ok('six bottles stand on the fence and all six can be shot', r.bottles === 6 && r.bottlesLeft === 0, r); ok('the rustlers can be beaten', r.rustlersLeft === 0, r); ok('the pay coach arrives', r.coach && r.coachHp > 0, r);
  ok('the hideout can be cleared', r.hideoutLeft === 0, r); ok('Kell rides in at dusk and can be stopped', r.dusk > 17.5 && r.dusk < 19.5 && r.kellLeft === 0, r); ok('all five jobs are done, in order, none lost', r.story === 5 && r.done.length >= 5 && !r.fail.length, r);
  ok('a poster can be taken and collected', r.poster === 'bounty' && r.posterLeft === 0 && r.done.length === 6, r); ok('the shotgun is given by the mine', r.guns.shot === 1, r); ok('no single moment took the scripted player from 70 health to nothing', r.downs === 0, r.downs); ok('no errors on the page', !p.errs.length, p.errs); console.log('     ' + r.done.join(' | ')); await p.ctx.close();
}
async function menus(b) {
  const p = await open(b, {}), r = await p.evaluate(`(async () => { ${KIT} const out = {}; out.title = [...document.querySelectorAll('.scr .btn')].map((x) => x.textContent); click('New game'); await wait(700); LS.skipDraw = true; run(1); out.began = [LS.state, LS.hud.open];
    LS.save.cash = 200; LS.emit('shop', 'guns'); out.shop = LS.hud.open; document.querySelector('.item .btn').click(); out.bought = [LS.save.cash, LS.save.guns.rifle]; click('Leave'); out.left = [LS.state, LS.hud.open];
    LS.emit('shop', 'hotel'); document.querySelector('.item .btn').click(); await wait(1000); out.slept = [LS.state, +LS.sky.hour.toFixed(1), LS.save.cash]; LS.emit('shop', 'depot'); document.querySelector('.item .btn').click(); await wait(1000); out.train = [Math.round(pl.a.x), Math.round(pl.a.z)];
    run(0.5); const cash = LS.save.cash; pl.a.hp = 1; pl.a.hurt(999, null); LS.tick(1 / 30); for (let i = 0; i < 100; i++) LS.tick(1 / 30); LS.draw(0.1); out.down = [LS.state, LS.hud.open]; click('Get up'); await wait(1000); for (let i = 0; i < 20; i++) LS.tick(1 / 30); out.up = [LS.state, pl.a.dead, Math.round(pl.a.hp), cash - LS.save.cash, S.job && S.job.id];
    LS.emit('pause'); out.pause = LS.hud.open; click('Map'); out.map = [LS.hud.open, !!document.querySelector('.mapbox canvas')]; click('Close'); click('Settings'); out.settings = document.querySelectorAll('.row').length; click('Back'); click('How to play'); out.how = document.querySelectorAll('.kr').length; click('Back');
    click('Save and leave'); await wait(700); out.title2 = [LS.state, [...document.querySelectorAll('.scr .btn')].map((x) => x.textContent)[0]]; const at = JSON.parse(localStorage.getItem('longspur:v1')).at; click('Continue'); await wait(700); out.cont = [LS.state, Math.abs(pl.a.x - at.x) < 1 && Math.abs(pl.a.z - at.z) < 1, LS.save.guns.rifle];
    BackRoomLang.set('es'); LS.emit('pause'); out.es = document.querySelector('.scr h2').textContent; BackRoomLang.set('en'); return out; })()`);
  ok('the title offers a new game', r.title[0] === 'New game' && r.began[0] === 'play' && !r.began[1], r); ok('a shop opens, sells and closes', r.shop === 'shop' && r.bought[0] === 140 && r.bought[1] === 1 && r.left[0] === 'play', r); ok('a night at the hotel ends at seven', r.slept[0] === 'play' && r.slept[1] === 7 && r.slept[2] === 137, r);
  ok('the train goes to Dry Wells', Math.abs(r.train[0] + 1150) < 15 && Math.abs(r.train[1] - 1179) < 15, r); ok('going down shows the doctor and costs a tenth of your cash', r.down[1] === 'down' && r.up[0] === 'play' && !r.up[1] && r.up[2] >= 60 && r.up[3] === 13, r); ok('the first job starts again after going down', r.up[4] === 'hat', r);
  ok('pause, map, settings and how to play open', r.pause === 'pause' && r.map[0] === 'map' && r.map[1] && r.settings >= 7 && r.how >= 12, r); ok('Save and leave, then Continue, puts you back where you were', r.title2[0] === 'title' && r.title2[1] === 'Continue' && r.cont[0] === 'play' && r.cont[1] && r.cont[2] === 1, r);
  ok('Spanish reaches the menus', r.es === 'En pausa', r); ok('no errors on the page', !p.errs.length, p.errs); await p.ctx.close();
}
async function touch(b) {
  const W = 720, H = 340, p = await open(b, { w: W, h: H, touch: true, loop: true }), ev = (f) => p.evaluate(f), cdp = await p.ctx.newCDPSession(p), t = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
  await p.waitForTimeout(1200); await p.tap('.scr .btn.go'); await p.waitForFunction('__ls.state === "play"', null, { timeout: 90000 }); const at = () => ev(() => [__ls.player.a.x, __ls.player.a.z]);
  const overAt = async (w, h) => { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(900); return over(); };
  const over = () => ev(() => { for (const q of ['.tb.steady', '.tb.use', '#hud .prompt', '#hud .talk']) { const e = document.querySelector(q); if (e) { e.classList.add('on'); e.style.transition = 'none'; } } const ps = document.querySelector('#hud .prompt span'), tk = document.querySelector('#hud .talk'); if (ps) ps.textContent = 'Ask the Sheriff for work'; if (tk && tk.children[1]) { tk.children[0].textContent = 'Sheriff Brandt'; tk.children[1].textContent = __ls.hud.parts('Eres el peón del que me telegrafió el ferrocarril. Bien. La banda de Kell tiene esta cuenca agarrada por el cuello y yo tengo un ayudante menos que la semana pasada.').sort((a, b) => b.length - a.length)[0]; }
    const els = [...document.querySelectorAll('#touch .tb, #hud > *')].filter((e) => { const c = getComputedStyle(e); return c.display !== 'none' && +c.opacity > 0.05 && e.offsetWidth > 0 && !/xh|toasts|card|veil|fade|hit/.test(e.className); }), R = els.map((e) => [e.className.split(' ').slice(0, 2).join('.'), e.getBoundingClientRect()]), out = []; for (let i = 0; i < R.length; i++) { const a = R[i][1]; if (a.left < -1 || a.top < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) out.push(R[i][0] + ' off the screen'); for (let j = i + 1; j < R.length; j++) { const q = R[j][1]; if (a.left < q.right - 1 && q.left < a.right - 1 && a.top < q.bottom - 1 && q.top < a.bottom - 1) out.push(R[i][0] + ' over ' + R[j][0]); } } return out; });
  for (const [w, h] of [[720, 340], [667, 375], [844, 390], [932, 430], [390, 844], [360, 740], [820, 1180]]) { const o = await overAt(w, h); ok('nothing on the HUD overlaps or leaves the screen at ' + w + ' x ' + h + ', with Use, Steady, a prompt and a line of talk all showing', !o.length, o); } await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(900);
  const a0 = await at(); await t('touchStart', [[W * 0.2, H * 0.7]]); await t('touchMove', [[W * 0.2, H * 0.7 - 70]]); await p.waitForTimeout(3000); await t('touchEnd', []); const a1 = await at(); ok('the stick walks you forward', Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) > 1.5, [a0, a1]);
  const y0 = await ev(() => __ls.player.yaw); await t('touchStart', [[W * 0.6, H * 0.55]]); await t('touchMove', [[W * 0.6 + 60, H * 0.55]]); await p.waitForTimeout(600); await t('touchEnd', []); const y1 = await ev(() => __ls.player.yaw); ok('dragging the right side turns the view', Math.abs(y1 - y0) > 0.2, [y0, y1]);
  await p.tap('.tb.aim'); await p.waitForTimeout(1500); const r = await p.locator('.tb.fire').boundingBox(); await t('touchStart', [[r.x + r.width / 2, r.y + r.height / 2]]); await p.waitForTimeout(700); await t('touchEnd', []); ok('Aim, then Fire, spends a round', (await ev(() => __ls.player.mag.revolver)) < 6, null); await p.tap('.tb.aim');
  await ev(() => { const q = __ls.town.spots.sheriff[0]; __ls.player.a.place(q.x, q.z + 1.5, 0); }); await p.waitForTimeout(1200); await p.tap('.tb.use'); await p.waitForTimeout(1500); ok('Use talks to the Sheriff', (await ev(() => __ls.story.job.goal)).indexOf('livery') > 0, null);
  await p.tap('.tb.pause'); await p.waitForTimeout(600); const s1 = await ev(() => __ls.hud.open); await p.tap('.scr .btn.go'); await p.waitForTimeout(600); await p.tap('.tb.map'); await p.waitForTimeout(1500); const s2 = await ev(() => __ls.hud.open); await p.tap('.scr .btn.go'); await p.waitForTimeout(600); ok('Pause and Map open and close', s1 === 'pause' && s2 === 'map' && (await ev(() => __ls.state)) === 'play', [s1, s2]);
  ok('no errors on the page', !p.errs.length, p.errs); await p.ctx.close();
}
(async () => { const b = await chromium.launch({ args: ARGS }); try { if (all || want.includes('menus')) await menus(b); if (all || want.includes('touch')) await touch(b); if (all || want.includes('story')) await story(b); } catch (e) { failed++; console.log('FAIL the check itself stopped: ' + e.message.split('\n')[0]); }
  await b.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0); })();
