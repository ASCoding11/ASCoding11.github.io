/*
 * Longspur: you. Reads the keyboard and mouse (hud.js adds the touch controls through the same LS.input), walks and
 * rides the player's Actor, and flies the camera behind it.
 *
 *   LS.input   mx/mz from keys, tx/tz from the touch stick, lx/ly look still to apply, fire, aim, sprint, crouch and
 *              press.<name> for things that happen once (use, reload, steady, whistle, tonic, slot, holster, slow)
 *   LS.player  .a the Actor, .horse your Mount, .yaw/.pitch the camera, .use what the Use key would do now,
 *              .uses things in the world you can use: { x, z, r, label (text or function), go() }
 *              .spawn(x, z, heading), .giveHorse(coat, x, z), .steady 0..100, .stam 0..100, .mag rounds loaded
 *
 * On foot the stick moves you where the camera looks; on a horse it is the same, and the horse turns as fast as its
 * pace allows. Aiming brings the camera over the right shoulder. Nothing here smooths the mouse.
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, { clamp, lerp, smooth, ease, wrap, land, col, gfx, folk } = LS, TU = LS.TUNING, PI = Math.PI;
const I = LS.input = { mx: 0, mz: 0, tx: 0, tz: 0, lx: 0, ly: 0, fire: false, aim: false, sprint: false, crouch: false, slow: false, press: {}, keys: {}, locked: false };
I.tap = (n, v) => { I.press[n] = v == null ? true : v; };
const pl = LS.player = { a: null, horse: null, yaw: 0, pitch: -0.1, slot: 'revolver', stam: 100, stamT: 0, steady: 60, steadyOn: false, steadyK: 0, use: null, uses: [], shake: 0, rec: 0, fov: TU.cam.fov, dist: TU.cam.dist, rideK: 0,
  mag: { revolver: 6, rifle: 0, shot: 0 }, reload: 0, cool: 0, lastShot: -99, lastDraw: -99, downT: 0, pv: new T.Vector3(), edgeT: -99, spread: 0.01, bloom: 0, hitT: -9, killT: -9 };
const V1 = new T.Vector3(), V2 = new T.Vector3(), SLOTS = ['revolver', 'rifle', 'shot'];

// ---------- keys and mouse ----------
const KEY = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
const ONCE = { KeyE: 'use', KeyR: 'reload', KeyQ: 'steady', KeyH: 'whistle', KeyF: 'tonic', KeyX: 'holster', KeyC: 'slow', KeyM: 'map', Escape: 'pause', KeyP: 'pause', Enter: 'use' };
addEventListener('keydown', (e) => {
  if (LS.state !== 'play') return; const c = e.code;
  if (KEY[c]) { I.keys[KEY[c]] = true; e.preventDefault(); } else if (c === 'ShiftLeft' || c === 'ShiftRight') I.sprint = true; else if (c === 'Space' || c === 'ControlLeft') { I.crouch = true; e.preventDefault(); }
  else if (!e.repeat && ONCE[c]) { I.tap(ONCE[c]); if (c !== 'Escape') e.preventDefault(); } else if (!e.repeat && /^Digit[1-3]$/.test(c)) I.tap('slot', SLOTS[+c.slice(5) - 1]); else if (c === 'Tab') { e.preventDefault(); if (!e.repeat) I.tap('map'); }
});
addEventListener('keyup', (e) => { const c = e.code; if (KEY[c]) I.keys[KEY[c]] = false; else if (c === 'ShiftLeft' || c === 'ShiftRight') I.sprint = false; else if (c === 'Space' || c === 'ControlLeft') I.crouch = false; });
addEventListener('blur', () => { I.keys = {}; I.sprint = I.crouch = I.fire = false; if (LS.save.set.hold) I.aim = false; });
function mouse() {
  const cv = gfx.r.domElement;
  cv.addEventListener('mousedown', (e) => { if (LS.state !== 'play' || LS.COARSE) return; if (!I.locked && !LS.TEST && cv.requestPointerLock) { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (er) {} if (e.button === 0) return; }
    if (e.button === 0) I.fire = true; else if (e.button === 2) I.aim = LS.save.set.hold ? true : !I.aim; });
  addEventListener('mouseup', (e) => { if (e.button === 0) I.fire = false; else if (e.button === 2 && LS.save.set.hold) I.aim = false; });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('mousemove', (e) => { if (I.locked && LS.state === 'play') { I.lx += e.movementX || 0; I.ly += e.movementY || 0; } });
  cv.addEventListener('wheel', (e) => { if (LS.state !== 'play') return; e.preventDefault(); I.tap('cycle', e.deltaY > 0 ? 1 : -1); }, { passive: false });
  document.addEventListener('pointerlockchange', () => { const was = I.locked; I.locked = document.pointerLockElement === cv; if (was && !I.locked && LS.state === 'play' && !LS.TEST) LS.emit('pause'); });
}
pl.lock = () => { const cv = gfx.r.domElement; if (!LS.COARSE && !LS.TEST && cv.requestPointerLock && !I.locked) { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } };
pl.unlock = () => { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); I.keys = {}; I.fire = false; I.sprint = false; I.aim = false; };

// ---------- you and your horse ----------
pl.spawn = function (x, z, a) {
  if (pl.a) pl.a.remove(); const s = LS.save;
  const p = pl.a = new folk.Actor({ seed: 77, hat: '#5a4632', vest: '#4b3a2c', shirt: '#b8a98c', kerchief: '#8a2f25', holster: 1, body: 'vest', head: 'hunter', hp: TU.player.hp, team: 'player', name: 'you', moves: 'drifter' }, x, z, a || 0);
  p.hp = clamp(s.hp || TU.player.hp, 20, TU.player.hp); p.lastHurt = -99; pl.slot = s.guns[pl.slot] ? pl.slot : 'revolver'; p.setGun(pl.slot); pl.yaw = (a || 0) + PI; pl.pitch = -0.1; pl.downT = 0; pl.pv.set(x, p.y, z); pl.steadyOn = false; LS.time.scale = 1;
  for (const k of SLOTS) pl.mag[k] = s.guns[k] ? Math.min(LS.guns ? LS.guns.G[k].mag : 6, pl.mag[k] || (LS.guns ? LS.guns.G[k].mag : 6)) : 0;
  LS.focus.set(x, p.y, z); return p;
};
pl.giveHorse = function (coat, x, z, a) { if (pl.horse && !pl.horse.gone) pl.horse.remove(); const m = pl.horse = new folk.Mount(coat, x, z, a || 0, true); m.owner = 'player'; m.name = LS.save.horse && LS.save.horse.name || 'your horse'; m.hpMax = m.hp = 200; return m; };
pl.select = function (k) { if (!LS.save.guns[k] || pl.reload > 0) return; pl.slot = k; pl.a.setGun(k); pl.lastDraw = LS.time.t; pl.a.drawn = true; LS.emit('sfx', 'draw'); };
pl.startReload = function () { const k = pl.slot, G = LS.guns.G[k], S = LS.save.ammo; if (pl.reload > 0 || !pl.a.gun || pl.mag[k] >= G.mag || S[G.ammo] <= 0) return false; pl.reload = G.reload * (0.45 + 0.55 * (G.mag - pl.mag[k]) / G.mag); pl.reloadMax = pl.reload; pl.lastDraw = LS.time.t; LS.emit('sfx', 'reload', k); return true; };
pl.stopSteady = () => { if (pl.steadyOn) { pl.steadyOn = false; LS.emit('sfx', 'steadyOff'); } };

LS.system({ name: 'player', order: 20,
  init() { mouse(); },
  step(dt) {
    const a = pl.a, P = I.press, t = LS.time.t, S = LS.save; if (!a) { I.press = {}; return; }
    if (a.dead) { pl.stopSteady(); pl.downT += dt; if (pl.downT > 2.6 && !pl.downSent) { pl.downSent = true; LS.emit('playerDown'); } I.press = {}; return; } pl.downSent = false;
    const real = dt / Math.max(0.05, LS.time.scale);
    let mx = (I.keys.right ? 1 : 0) - (I.keys.left ? 1 : 0) + I.tx, mz = (I.keys.up ? 1 : 0) - (I.keys.down ? 1 : 0) + I.tz; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; } const mag = Math.min(1, ml);
    const fx = -Math.sin(pl.yaw), fz = -Math.cos(pl.yaw), dx = fx * mz + Math.cos(pl.yaw) * mx, dz = fz * mz - Math.sin(pl.yaw) * mx, m = a.mount;
    if (P.slow) I.slow = !I.slow;
    // guns
    const G = LS.guns.G; if (P.slot) pl.select(P.slot); if (P.cycle) { const own = SLOTS.filter((k) => S.guns[k]); pl.select(own[(own.indexOf(pl.slot) + P.cycle + own.length) % own.length]); }
    if (P.holster) { pl.lastDraw = -99; I.aim = LS.save.set.hold ? I.aim : false; }
    pl.cool -= dt; if (pl.reload > 0) { pl.reload -= dt; if (pl.reload <= 0) { const k = pl.slot, g = G[k], n = Math.min(g.mag - pl.mag[k], S.ammo[g.ammo]); pl.mag[k] += n; S.ammo[g.ammo] -= n; LS.emit('sfx', 'reloaded', k); } }
    if (P.reload) pl.startReload();
    const aim = I.aim && !!a.gun && pl.reload <= 0; a.aiming = aim || t - pl.lastShot < 0.45; a.aimYaw = pl.yaw + PI; a.aimPitch = pl.pitch; if (aim) pl.lastDraw = t; a.drawn = !!a.gun && t - pl.lastDraw < 9;
    a.crouch = lerp(a.crouch, I.crouch && !m ? 1 : 0, ease(10, dt));
    pl.bloom = Math.max(0, pl.bloom - dt * 2.4);
    const g = G[pl.slot], sp = m ? m.v : a.sp; pl.spread = pl.steadyOn ? 0.0004 : g.spread * (aim ? 1 : 3) * (1 + smooth(0.5, 7, sp) * (m ? 1.1 : 1.6)) * (1 - 0.35 * a.crouch) + pl.bloom * g.spread * 2.4;
    if (I.fire && a.gun && pl.cool <= 0 && pl.reload <= 0) { if (pl.mag[pl.slot] > 0) { pl.mag[pl.slot]--; pl.cool = g.rate; pl.lastShot = pl.lastDraw = t; pl.bloom = Math.min(1.6, pl.bloom + 0.55); LS.guns.playerFire(); pl.rec += g.kick; pl.pitch += g.kick; pl.shake = Math.min(1, pl.shake + g.kick * 9); } else { pl.cool = 0.3; if (!pl.startReload()) { LS.emit('sfx', 'empty'); LS.emit('toast', LS.t('Out of ammunition. The gunsmith sells more.'), 'ammo'); } } }
    // steady
    if (P.steady) { if (pl.steadyOn) pl.stopSteady(); else if (aim && pl.steady > 12) { pl.steadyOn = true; LS.emit('sfx', 'steadyOn'); } else if (!aim) LS.emit('toast', LS.t('Aim first, then steady your hand.'), 'steady'); }
    if (pl.steadyOn) { pl.steady -= TU.steady.cost * real; if (pl.steady <= 0 || !aim) { pl.steady = Math.max(0, pl.steady); pl.stopSteady(); } } else pl.steady = Math.min(TU.steady.max, pl.steady + TU.steady.back * dt);
    // moving
    if (m) {
      const want = mag > 0.15; m.ctl.a = want ? Math.atan2(dx, dz) : null; const gt = TU.horse.gaits; let v = 0;
      if (want) { v = I.sprint && m.stam > 1 ? gt[4] : I.slow ? (mag > 0.6 ? gt[2] : gt[1]) : mag < 0.45 ? gt[1] : mag < 0.8 ? gt[2] : gt[3]; if (Math.cos(Math.atan2(dx, dz) - m.a) < -0.3 && m.v < 2) v = Math.min(v, gt[2]); }
      m.ctl.v = v; a.mvx = a.mvz = 0; pl.stam = m.stam;
    } else {
      const sprint = I.sprint && mag > 0.5 && pl.stam > 0 && !aim && a.crouch < 0.5; const mo = a.mo; let v = aim ? Math.min(TU.player.aim, mo.walk) : a.crouch > 0.5 ? TU.player.crouch : sprint ? mo.sprint : I.slow ? mo.walk : mo.run;      // the speeds the Drifter's own captured walk, jog and sprint cover the ground at
      v *= mag < 0.5 && !sprint ? Math.max(0.47, mag * 1.6) : 1;      // a small push of the stick walks
      a.mvx = dx / (mag || 1) * (mag > 0.08 ? v : 0); a.mvz = dz / (mag || 1) * (mag > 0.08 ? v : 0);
      if (sprint && a.sp > 4) { pl.stam = Math.max(0, pl.stam - TU.player.sprintCost * dt); pl.stamT = t; } else if (t - pl.stamT > TU.player.staminaWait) pl.stam = Math.min(TU.player.stamina, pl.stam + TU.player.staminaBack * dt);
    }
    // healing, the tonic, the whistle
    if (t - (a.lastHurt || -99) > TU.player.hpWait && a.hp < a.hpMax) a.hp = Math.min(a.hpMax, a.hp + TU.player.hpBack * dt);
    if (P.tonic) { if (S.bag.tonic > 0 && a.hp < a.hpMax - 1) { S.bag.tonic--; a.hp = Math.min(a.hpMax, a.hp + 60); pl.steady = Math.min(TU.steady.max, pl.steady + 25); LS.emit('sfx', 'drink'); LS.emit('toast', LS.t('Tonic drunk. {n} left.', { n: S.bag.tonic }), 'tonic'); } else if (S.bag.tonic <= 0) LS.emit('toast', LS.t('No tonic left. The Mercantile sells it.'), 'tonic'); }
    if (P.whistle) { const h = pl.horse; LS.emit('sfx', 'whistle'); if (!h || h.dead || h.gone) LS.emit('toast', LS.t('You have no horse to call. Try the livery.'), 'horse'); else if (!m) { if (Math.hypot(h.x - a.x, h.z - a.z) < TU.horse.call) { h.mode = 'come'; h.target = a; } else LS.emit('toast', LS.t('Your horse is too far away to hear you.'), 'horse'); } }
    // what the Use key would do
    let best = null, bd = 1e9;
    if (m) best = pl.offUse || (pl.offUse = { label: () => LS.t('Get down'), go: () => { a.off(); m.mode = 'stay'; m.ctl.v = 0; LS.emit('sfx', 'dismount'); } });
    else { const M = folk.mounts; for (let i = 0; i < M.length; i++) { const h = M[i]; if (h.dead || h.rider || !(h.owner === 'player' || h.free)) continue; const d = Math.hypot(h.x - a.x, h.z - a.z); if (d < 2.7 && d < bd) { bd = d; best = h.use || (h.use = { label: () => LS.t('Mount up'), go: () => { if (pl.a.ride(h)) { h.mode = 'ridden'; LS.emit('sfx', 'mount'); LS.emit('mounted', h); } } }); } }
      for (let i = 0; i < pl.uses.length; i++) { const u = pl.uses[i]; if (u.off) continue; const d = Math.hypot(u.x - a.x, u.z - a.z); if (d < (u.r || 2.4) && d - (u.pri || 0) < bd) { const lb = typeof u.label === 'function' ? u.label() : u.label; if (lb) { bd = d - (u.pri || 0); best = u; } } } }
    pl.use = best; if (P.use && best) { best.go(); pl.use = null; }
    if (P.map) LS.emit('map'); if (P.pause) LS.emit('pause');
    if ((Math.abs(a.x) > 1915 || Math.abs(a.z) > 1915) && t - pl.edgeT > 12) { pl.edgeT = t; LS.emit('toast', LS.t('Nothing but dust out that way. Turn back.'), 'edge'); }
    I.press = {};
  },
  frame(dt) {
    const a = pl.a; if (!a || LS.testCam) { I.lx = I.ly = 0; return; }
    const C = TU.cam, set = LS.save.set, m = a.mount, cam = gfx.cam, k = a.aimK;
    if (LS.state === 'play' && !a.dead) { const s = C.sens * (set.sens || 1) * lerp(1, 0.6, k); pl.yaw -= I.lx * s; pl.pitch = clamp(pl.pitch - I.ly * s * (set.inv ? -1 : 1), C.pitchMin, C.pitchMax); } I.lx = I.ly = 0;
    const rb = pl.rec * ease(7, dt); pl.rec -= rb; pl.pitch -= rb * 0.8;
    // slow motion eases in and out on the real clock
    pl.steadyK = lerp(pl.steadyK, pl.steadyOn ? 1 : 0, ease(pl.steadyOn ? 1 / TU.steady.in : 1 / TU.steady.out, dt)); if (LS.state === 'play') LS.time.scale = lerp(1, TU.steady.scale, pl.steadyK); gfx.fx.steady = pl.steadyK;
    pl.rideK = lerp(pl.rideK, m ? 1 : 0, ease(5, dt)); const bx = m ? m.x : a.x, by = m ? m.y : a.y, bz = m ? m.z : a.z;
    pl.pv.x = bx; pl.pv.z = bz; pl.pv.y = Math.abs(pl.pv.y - by) > 3 ? by : lerp(pl.pv.y, by, ease(C.lag, dt));
    const up = lerp(C.up, C.upRide, pl.rideK) - 0.5 * a.crouch - (a.dead ? 0.9 * a.fall : 0), dist = lerp(lerp(C.dist, C.distRide, pl.rideK), lerp(C.distAim, 2.7, pl.rideK) * (a.gun === 'rifle' ? 1.25 : 1), k) + (a.dead ? 1.5 * a.fall : 0), side = lerp(lerp(C.side, 0.2, pl.rideK), lerp(C.sideAim, 0.75, pl.rideK), k);
    const cp = Math.cos(pl.pitch), fx = -Math.sin(pl.yaw) * cp, fy = Math.sin(pl.pitch), fz = -Math.cos(pl.yaw) * cp, rx = Math.cos(pl.yaw), rz = -Math.sin(pl.yaw);
    const px = pl.pv.x + rx * side, py = pl.pv.y + up, pz = pl.pv.z + rz * side; let d = dist;
    const hit = col.ray(px, py, pz, -fx, -fy, -fz, dist + 0.35); if (hit >= 0) d = Math.max(0.35, hit - 0.3);
    for (let i = 1; i <= 4; i++) { const q = d * i / 4, gy = land.h(px - fx * q, pz - fz * q) + 0.28; if (py - fy * q < gy) { d = Math.max(0.35, q - d / 4 * clamp((gy - (py - fy * q)) / Math.max(0.05, Math.abs(fy) * d / 4 + 0.3), 0, 1)); break; } }
    pl.dist = d < pl.dist ? d : lerp(pl.dist, d, ease(6, dt));
    let cx = px - fx * pl.dist, cy = py - fy * pl.dist, cz = pz - fz * pl.dist; const gy = land.h(cx, cz) + 0.25; if (cy < gy) cy = gy;
    pl.shake = Math.max(0, pl.shake - dt * 2.6); const sh = set.shake && !LS.CALM ? pl.shake * pl.shake * 0.02 : 0, tt = LS.time.real * 37;
    cam.position.set(cx, cy, cz); cam.rotation.set(pl.pitch + Math.sin(tt * 1.3) * sh, pl.yaw + Math.sin(tt) * sh, 0);
    const gal = m ? smooth(8.5, 13, m.v) : 0, fov = lerp(lerp(lerp(C.fov, C.fovRide, pl.rideK), C.fovGallop, gal), a.gun === 'rifle' ? 30 : C.fovAim, k) - 3 * pl.steadyK; pl.fov = lerp(pl.fov, fov, ease(9, dt));
    if (Math.abs(cam.fov - pl.fov) > 0.02) { cam.fov = pl.fov; cam.updateProjectionMatrix(); }
    a.g.visible = pl.dist > 0.6 || !!m; LS.focus.set(bx, by, bz);
  }
});
})();
