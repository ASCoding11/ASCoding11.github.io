#!/usr/bin/env node
/* WWII: Ironwing: the flying checks. Run from the repo root with the site served:

     python3 -m http.server 8765 &
     node e63334287a3deaa3/ironwing/tests/play.js             all of it
     node e63334287a3deaa3/ironwing/tests/play.js landing     one part (BASE=http://... for another address)

   Everything goes through the ?test hooks (window.__IW__) and the game's own inputs, stepped without waiting.
   landing   by hand with the mouse, direct mouse and touch; what must still go wrong; the wire holds whatever you do to the
             stick; short landings still catch it; auto-land is quick, hands back control and is left alone by fighters.
   deck      the camera stays above the deck however far up you look; the first prompts are launch and gear; the flaps go with the gear; and
             out of rounds near home you are told how to rearm.
   helper    the mouse helper: the nose keeps up with a moving circle, hard turns hold their height, a dive at a target stays
             yours until the last safe moment, and the sea and a mountain range are still cleared with the aim held into them.
   rockets   with the HUD's rocket mark on a flak pit, a rocket from under either wing hits it, from 400 to 1,100 m.
   bombs     a bomb lands where its ring was; with the ring on a ship under way, it hits her.
   keys      with the mouse still, the arrows and A D fly a turn that holds when you let go; with it moving, they roll as before.
   drones    the fleet leaves Flight School's target drones to you, and the radio says which mark to put on them and what to press.
   marks     one distance at your target, not two over each other; a base's targets are named; the compass can be read; the count of what is left reads right.
   home      in every mission that ends on a deck, an enemy on your tail and no rounds left never keeps you from auto-land.
   finish    your side cripples enemy aircraft and leaves you the finish; one nobody finishes goes in by itself.
   fight     enemy fighters can be beaten: no faster than you flat out, slower round a long turn, and only 1 / 2 / 3 on you at
             once; a new save starts on Recruit and a saved difficulty is left alone; each difficulty
             has better enemies than the one before.
   ending    pausing just after a win or a death still brings the results or the failed screen.
   advice    the failed screen says what brought you down and gives one piece of advice for it and for that mission; every way to fail has both;
             the figures it quotes are the game's; and the longest of it fits a phone in both languages.
   opening   from the deck to the first enemy shot is about half a minute in every strike, and the kilometres they tell you are the real ones.
   teach     the first time a ship is close ahead in Dawn Strike the game says how to fire a rocket, on a computer and a phone; once.
   score     every mission ends with a score whose lines add up to it; the best for each difficulty is kept with the medals, announced when
             it is beaten and shown in the flight plan; a save from before there were scores, or with nonsense in them, does no harm.
   scramble  it opens with Hold the Atoll or Fleet Shield and says so; every wave says what is coming and is more than the one before;
             there is time to land between them; the Wraiths go home; it ends with you or the ship, says how far you got and keeps the
             best wave and score; it never becomes the mission you are on, and has no checkpoint.
   layout    on a phone, upright (390x844 down to 360x640) and sideways (844x390, 667x375), in English and Spanish, with the longest words
             up: no control, panel or line of text lies over another or leaves the screen, also after the phone is turned; in a hard
             climb the words that the gun sight passes over go faint.
   laptop    on a computer no letter of the flying screen is under 13 px or over another; far out to sea the game says to turn back, and
             stops once you have; Last Light's second wave is named like the first.
   spanish   every text in the scripts, the page and the tables has its Spanish; with the switch on ES every screen, film chart, HUD and
             message shows Spanish only, and nothing is cut off; the switch turns the page back exactly.
   ground    guns, tanks, hangars and masts are really drawn from 1,000 m, and the guns stand on trodden ground.
   trips     strike missions: rearmed, you are back in the air short of the target, at a fair place or not at all; every tank of
             Kalder Reef is a checkpoint, and older checkpoints open where they were; the time medals, and medals won before, hold.
   music     silent before the first tap; then in the menus, the films and on the way home, never in the fight or while paused; Music at
             nothing, Volume at nothing or Mute: not a note is worked out; at the volumes a new player has it stays quiet.
   low       on Low every light copy (assets/lite.gz) fits its model, beside the carrier there are under 80,000 triangles, near and
             far copies change over, the pictures only Medium and High draw are not fetched, the menu does not wait for the ground's models, and without the file the full models are drawn.
   menus     the whole title menu shows on a small laptop, Done in Settings and Controls on a phone; P pauses and resumes; a save with wrong
             settings, or a checkpoint in a locked mission, does no harm; the picture comes back after the graphics card is reset.
   touch     on a phone, in both languages, no order, radio line, message, prompt or menu names a key or the mouse.
   open      with the preview gate off (as on the day it opens): nothing of stats.js shows in flight, in a film or over the
             pause menu, on a phone or a laptop, and its button is in the title menu. */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765', want = process.argv[2]; let bad = 0, n = 0;
const ok = (c, what, more) => { n++; if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + what + (more !== undefined && (!c || process.env.V) ? ': ' + JSON.stringify(more) : '')); };
async function open(b, o = {}) {
  const c = await b.newContext(Object.assign({ viewport: o.vp || { width: 480, height: 300 } }, o.touch ? { hasTouch: true, isMobile: true } : {}));
  await c.addInitScript(ls => { try { localStorage.setItem('ironwing:preview', '1'); localStorage.setItem('ironwing:terms', '1'); if (!sessionStorage.t) for (const k in ls) localStorage.setItem(k, ls[k]); sessionStorage.t = 1; } catch (e) {} }, o.ls || {});
  const p = await c.newPage(); p.setDefaultTimeout(240000); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  await p.goto(BASE + '/e63334287a3deaa3/ironwing/?q=0&noclouds' + (o.q == null ? '&test&unlock' : o.q)); await p.waitForFunction(() => window.IW && IW.state && IW.state() === 'menu');
  if (o.q == null) await p.evaluate(() => __IW__.pauseLoop(true)); return p;
}
const start = async (p, id, diff) => { await p.evaluate(([id, d]) => { IW.save.diff = d; return __IW__.start(id, 0); }, [id, diff || 0]); await p.waitForFunction(() => IW.state() === 'play'); await p.evaluate(() => __IW__.step(5)); };

// one approach to the Resolute from 1,600 m, flown by a simple hand that keeps its aim on the deck and its speed over the deck at v
const approach = (p, o) => p.evaluate(o => {
  const D = Math.PI / 180, P = IW.player, d = IW.units.decks()[0], td = d.touchdown(), V = THREE.Vector3, cl = (v, a, b) => Math.max(a, Math.min(b, v)), R = 1600; IW.S.control = o.mode === 'direct' ? 'direct' : 'aim';
  if (o.jet) { P.create('jet'); __IW__.step(5); }
  const w = d.toWorld(o.x || 0, d.y + 2 + R * Math.tan((o.slope || 4) * D), td.z - R); __IW__.teleport(w.x, w.y, w.z, d.dir.x, -0.06, d.dir.z, (o.v || 58) + 12); P.gear = P.gearWant = 1; P.flaps = P.flapsWant = 1;
  let vy = null, end = 'time', mx = 0, my = 0; const on = e => { if (vy == null) vy = +e.vy.toFixed(1); }; IW.on('touchdown', on);
  for (let i = 0; i < 60 * 60; i++) {
    const l = d.toLocal(P.pos), dz = td.z - l.z, rel = P.vel.distanceTo(d.vel), s = d.toWorld(o.aimX || 0, d.y + 2 + (o.up || 0), td.z + 30).sub(P.pos).normalize();
    s.x += 0.008 * Math.sin(i / 37); s.y += 0.008 * Math.sin(i / 29); if (dz < 40 || P.grounded) s.copy(P.fwd()).setY(P.grounded ? (o.pull || 0) : 0); s.normalize();
    const t = P.grounded ? 0 : cl(0.42 + ((o.v || 58) - rel) * 0.05, 0, 1);
    if (o.mode === 'touch') IW.input.throttle = t; else { IW.input.sim('thrUp', P.throttle < t - 0.02); IW.input.sim('thrDown', P.throttle > t + 0.02); }
    if (!o.mode) IW.camera.aim.copy(s); else {      // a stick has no circle to hold on the deck: this hand reads the glide slope and the line, as the HUD shows them
      const err = d.y + 1.8 + Math.max(0, dz - 40) * Math.tan(3.5 * D) - l.y, q = cl((-3.5 * D + cl(err * 0.006, -0.06, 0.06) - Math.asin(P.vel.y / P.speed)) * 6 - P.w.p * 0.4 + 0.12, -0.5, 0.6);
      const side = P.vel.clone().sub(d.vel).dot(d.toWorld(1, 0, 0).sub(d.toWorld(0, 0, 0))), r = cl((cl(l.x * 0.004 + side * 0.05, -0.35, 0.35) - P.bank()) * 1.6, -0.6, 0.6), I = IW.input;
      if (o.mode === 'touch') { I.stick.x = P.grounded ? 0 : r; I.stick.y = P.grounded ? (o.pull || 0) : q; I.stick.active = true; } else { I.mdx = (r - mx) / 0.004 / IW.S.sens; I.mdy = (q - my) / 0.004 / IW.S.sens; mx = r * Math.exp(-2.2 / 60); my = q * Math.exp(-1.2 / 60); }
    }
    __IW__.step(1); if (P.state === 'rearm') { end = 'landed'; break; } if (!P.alive) { end = IW.mission.failReason; break; } if (dz < -160 && !P.grounded) { end = 'went round'; break; }
  }
  for (const a of ['thrUp', 'thrDown']) IW.input.sim(a, false); IW.input.stick.active = false; IW.input.stick.x = IW.input.stick.y = 0; IW.S.control = 'aim';
  return { end, vy, byHand: IW.mission.stats.landedByHand };
}, o);

const PARTS = {
  async landing(b) {
    let p = await open(b); const land = async o => { await start(p, 'school'); const r = await approach(p, o); await p.waitForTimeout(r.end === 'landed' ? 0 : 2400); return r; };
    for (const o of [{ slope: 3.5 }, { slope: 6, v: 62 }, { x: 120, v: 54 }]) { const r = await land(o); ok(r.end === 'landed' && r.vy > -6 && r.byHand === 1, 'mouse: a hand landing ' + JSON.stringify(o), r); }
    for (const o of [{ jet: 1, slope: 3.5, v: 62 }, { jet: 1, slope: 7, v: 64 }, { jet: 1, slope: 7, v: 70 }]) { const r = await land(o); ok(r.end === 'landed' && r.vy > -6 && r.byHand === 1, 'the jet: a hand landing, steep ones too ' + JSON.stringify(o), r); }
    let r = await land({ mode: 'direct', slope: 3.5 }); ok(r.end === 'landed', 'direct mouse: a hand landing', r);
    r = await land({ v: 84 }); ok(/Too fast/.test(r.end), 'too fast is still a crash', r);
    r = await land({ up: 260 }); ok(r.end === 'went round', 'pointing above the deck goes round again', r);
    r = await land({ x: 320, aimX: 320 }); ok(r.end !== 'landed', 'pointing beside the ship is no landing', r);
    // the wire
    for (const pull of [0.27, 1]) { r = await land({ pull }); ok(r.end === 'landed', 'the wire holds with the mouse pulled up ' + pull, r); }
    r = await p.evaluate(async () => { await __IW__.start('school', 0); __IW__.step(5); const P = IW.player, d = IW.units.decks()[0], f = d.dir, w = d.toWorld(0, d.y + 2.1, -114);      // wheels down just over the stern, well short of the wires, 58 m/s over the deck
      __IW__.teleport(w.x, w.y, w.z, f.x, -0.03, f.z, 70); P.gear = P.gearWant = 1; P.flaps = P.flapsWant = 1; P.throttle = 0; let z = null; for (let i = 0; i < 900 && P.alive && P.state !== 'rearm'; i++) { IW.camera.aim.copy(P.fwd()).setY(0).normalize(); __IW__.step(1); if (z == null && P.grounded) z = d.toLocal(P.pos).z; } return { z, st: P.state, alive: P.alive, why: IW.mission.failReason, wires: d.wires }; });
    ok(r.st === 'rearm' && r.z < r.wires[0], 'a landing short of the wires still rolls into one', r);
    // auto-land
    const auto = o => p.evaluate(async o => { await __IW__.start('school', 0); __IW__.step(5); const P = IW.player, d = IW.units.decks()[0], w = d.toWorld(900, d.y + 500, -6500), T = {}; __IW__.teleport(w.x, w.y, w.z, 1, 0, 0, 110);
      IW.input.sim('land', true); __IW__.step(40); IW.input.sim('land', false); T.st = P.state; if (o.foe) T.foe = IW.mission.bandits({ n: 3, pos: P.pos.clone().add(new THREE.Vector3(0, 200, -900)), toward: P.pos.clone() }).length;
      let i = 40; for (; i < 9000 && P.alive && P.state !== 'rearm'; i++) { if (o.cancel && i === 200) { IW.input.sim(o.cancel, true); __IW__.step(3); IW.input.sim(o.cancel, false); T.after = P.state; T.gear = P.gearWant; __IW__.step(60); T.later = P.state; break; } if (o.pull && P.state === 'fly') IW.camera.aim.copy(P.fwd()).setY(0.4).normalize(); __IW__.step(1); }
      T.s = Math.round(i / 60); T.end = P.state; T.hp = P.hp; return T; }, o);
    r = await auto({}); ok(r.st === 'autoland' && r.end === 'rearm' && r.s <= 32, 'auto-land from 6.5 km is down within 32 s', r);
    for (const [id, x, y, z, a] of [['thunderhead', 900, 500, -5000, 1.6], ['thunderhead', -3000, 900, 2500, -2.5], ['thunderhead', 100, 200, -1600, 0], ['lastlight', 900, 500, -6500, 1.6], ['lastlight', -4000, 1500, 3000, 3]]) {
      await start(p, id); r = await p.evaluate(([x, y, z, a]) => { const P = IW.player; if (!P.jet) P.create('jet'); __IW__.step(5); const d = IW.units.decks()[0], w = d.toWorld(x, d.y + y, z), f = d.dirToWorld(new THREE.Vector3(Math.sin(a), 0, Math.cos(a))); for (const e of IW.units.planes) if (e.team === 'red') e.gone = true; __IW__.god(true); __IW__.teleport(w.x, w.y, w.z, f.x, 0, f.z, 170); __IW__.step(3); let vy = null; IW.on('touchdown', e => { if (vy === null) vy = +e.vy.toFixed(1); }); IW.input.sim('land', true); __IW__.step(40); IW.input.sim('land', false); let i = 0; for (; i < 6000 && P.alive && P.state !== 'rearm' && !(P.grounded && P.speed < 3); i++) __IW__.step(1); return { jet: P.jet, wires: !!d.wires, down: P.grounded, alive: P.alive, vy, s: Math.round(i / 60) }; }, [x, y, z, a]);
      ok(r.jet && r.alive && r.down && r.vy > -3, 'the jet: auto-land, ' + (r.wires ? 'the ship' : 'a runway') + ' from ' + [x, y, z], r); }
    r = await auto({ pull: 1 }); ok(r.end === 'rearm', 'auto-land survives the mouse pulled up on the wire', r);
    r = await auto({ foe: 1 }); ok(r.end === 'rearm' && r.hp === 100, 'fighters leave an aircraft in auto-land alone', r);
    for (const k of ['land', 'gear', 'thrUp']) { r = await auto({ cancel: k }); ok(r.after === 'fly' && r.later === 'fly' && r.gear === (k === 'gear' ? 0 : 1), 'auto-land hands back on ' + k, r); }
    ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
    p = await open(b, { touch: true, vp: { width: 844, height: 390 } });
    for (const o of [{ mode: 'touch', slope: 3.5 }, { mode: 'touch', slope: 3.5, pull: 1 }]) { r = await land(o); ok(r.end === 'landed', 'touch: a hand landing ' + JSON.stringify(o), r); }
    ok(!p.errs.length, 'no errors on touch', p.errs); await p.context().close();
  },
  async deck(b) {
    const p = await open(b); await start(p, 'school');
    // the camera, on the deck, with the circle pushed up by 0 to 80 degrees
    let r = await p.evaluate(() => { const C = IW.camera, d = IW.units.decks()[0], P = IW.player, out = []; for (const e of [0, 10, 20, 35, 50, 80]) { C.point(d.heading, e * Math.PI / 180); __IW__.render(); const c = IW.world.camera.position; out.push([e, +(c.y - d.y).toFixed(1), +c.distanceTo(P.render).toFixed(1)]); } C.point(d.heading, 0); return out; });
    ok(r.every(x => x[1] > 1.5 && x[2] > 8), 'on the deck the camera stays above it and behind you, however far up you look', r);
    // the prompts, from a standing start to the first climb
    const words = () => p.evaluate(() => { for (let i = 0; i < 3; i++) __IW__.render(); const e = document.getElementById('prompt'); return e.hidden ? '' : document.getElementById('promptKey').textContent + '|' + document.getElementById('promptTx').textContent; });
    ok(await words() === 'W|Full throttle to launch', 'waiting on the deck you are told how to launch, though the ship is under way', await words());
    const fly = n => p.evaluate(n => { const C = IW.camera, d = IW.units.decks()[0]; IW.input.sim('thrUp', true); C.point(d.heading, 0.16); __IW__.step(n); return { up: Math.round(IW.player.pos.y - d.y), low: IW.player.low() }; }, n);
    const seen = []; for (let i = 0; i < 24; i++) { r = await fly(30); const w = await words(); if (w && w !== seen[seen.length - 1]) seen.push(w); if (/Raise/.test(w)) break; }
    ok(!seen.some(w => /auto-land/.test(w)) && /^G\|Raise the gear/.test(seen[seen.length - 1]) && r.up < 40, 'off the deck the first prompt is the gear, at once, and never the way back down', [seen, r]);
    // the flaps go with the gear, and F still sets them
    r = await p.evaluate(() => { const P = IW.player, tap = a => { IW.input.sim(a, true); __IW__.step(2); IW.input.sim(a, false); __IW__.step(1); }, out = [P.flaps]; tap('gear'); for (let i = 0; i < 20; i++) { IW.camera.point(0, 0.05); __IW__.step(30); } out.push([P.gear, P.flaps]);
      tap('flaps'); __IW__.step(120); out.push(P.flaps); tap('gear'); __IW__.step(200); out.push([P.gear, P.flaps]); tap('flaps'); tap('flaps'); __IW__.step(200); out.push(P.flaps); tap('gear'); __IW__.step(240); out.push([P.gear, P.flaps]); tap('gear'); __IW__.step(240); tap('gear'); tap('flaps'); __IW__.step(300); out.push([P.gear, P.flaps]); return out; });
    ok(JSON.stringify(r) === '[0.5,[0,0],0.5,[1,0.5],0,[0,0],[0,1]]', 'the flaps come in after the wheels and are half out again with them; F still sets them by hand', r);
    // straight after a launch the first F brings them in, whether the wheels are up yet or not; from then on it goes round as ever
    await start(p, 'school'); r = await p.evaluate(() => { const P = IW.player, tap = (a, n) => { IW.input.sim(a, true); __IW__.step(2); IW.input.sim(a, false); __IW__.step(n); }, d = IW.units.decks()[0], out = []; tap('flaps', 1); out.push(P.flapsWant); tap('flaps', 1); tap('flaps', 1); out.push(P.flapsWant);
      IW.input.sim('thrUp', true); for (let i = 0; i < 40 && (P.grounded || P.pos.y < d.y + 40); i++) { IW.camera.point(d.heading, 0.16); __IW__.step(15); } out.push(P.grounded, P.gearWant, P.flapsWant); for (let i = 0; i < 4; i++) { tap('flaps', 1); out.push(P.flapsWant); } return out; });
    ok(r.join() === '1,0.5,false,1,0.5,0,0.5,1,0', 'just off the deck, F brings the flaps in first', r);
    // the speed panel: over the deck while on it, through the air soon after; never a warning colour for standing still
    await start(p, 'school'); r = await p.evaluate(() => { const P = IW.player, d = IW.units.decks()[0], g = document.getElementById('hudc').getContext('2d'), f0 = g.fillText; let last = null, spd = null; g.fillText = function (t) { if (last === 'SPD') spd = [+t, g.fillStyle]; last = t; return f0.apply(g, arguments); }; const read = () => { __IW__.render(); return spd; };
      const out = { still: read(), ship: Math.round(d.vel.length() * 3.6) }; IW.input.sim('thrUp', true); let jump = 0, was = 0; for (let i = 0; i < 700; i++) { IW.camera.point(d.heading, 0.16); __IW__.step(1); const v = read()[0]; jump = Math.max(jump, Math.abs(v - was)); was = v; if (!P.grounded && !out.off) out.off = i; if (out.off && i > out.off + 150) break; } out.jump = jump; out.air = [was, Math.round(P.speed * 3.6)]; g.fillText = f0; return out; });
    ok(r.ship > 20 && r.still[0] === 0 && r.still[1] === '#e4e0d2' && r.off && r.jump <= 6 && Math.abs(r.air[0] - r.air[1]) <= 1, 'the speed panel says 0 standing on the deck, and the speed through the air after the launch, without a jump', r);
    // out of rounds, near home
    r = await p.evaluate(() => { const P = IW.player, d = IW.units.decks()[0], w = d.toWorld(500, 500, -4000); __IW__.teleport(w.x, w.y, w.z, d.dir.x, 0, d.dir.z, 110); P.bombs = 0; __IW__.step(2); return 1; }); const full = await words(); await p.evaluate(() => { IW.player.ammo = 0; });
    ok(full === '' && await words() === 'L|Out of rounds: hold to land and rearm', 'out of rounds near home, you are told how to get more', [full, await words()]);
    ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async helper(b) {
    const p = await open(b);
    for (const [kind, id, v, lag, near] of [['Kestrel', 'atoll', 125, 1, 420], ['jet', 'narrows', 200, 2.2, 620]]) { await start(p, id);
      const r = await p.evaluate(([kind, v]) => { __IW__.god(true); const D = Math.PI / 180, P = IW.player, C = IW.camera, out = { died: 0 }; for (const e of IW.units.planes) if (!e.isPlayer) e.gone = true; __IW__.step(2); IW.input.sim('thrUp', true); __IW__.step(120); IW.input.sim('thrUp', false);
        const aim = (h, e) => C.aim.set(Math.sin(h) * Math.cos(e), Math.sin(e), Math.cos(h) * Math.cos(e)), put = y => __IW__.teleport(-30000, y, -30000, 0, 0, 1, v), off = () => C.aim.angleTo(P.fwd()) / D;
        put(1200); let lo = 1e9; for (let i = 0; i < 16 * 60; i++) { aim(Math.min(180, i * 2) * D, 0); __IW__.step(1); lo = Math.min(lo, P.pos.y); } out.lost = Math.round(1200 - lo); out.end = +off().toFixed(1);
        put(1500); let sum = 0; for (let i = 0; i < 14 * 60; i++) { aim(i / 5 * D, 0); __IW__.step(1); if (i >= 8 * 60) sum += off() / 360; } out.lag = +sum.toFixed(2);
        put(1500); aim(8 * D, 0); let over = 0; for (let i = 0; i < 360; i++) { __IW__.step(1); over = Math.max(over, Math.atan2(P.fwd().x, P.fwd().z) / D - 8); } out.overshoot = +over.toFixed(1);
        out.dives = [15, 30, 50].map(dive => { put(900 + dive * 20); let low = 1e9, at = null, on = 0; for (let i = 0; i < 3600 && P.alive; i++) { aim(0, -dive * D); __IW__.step(1); low = Math.min(low, P.pos.y); if (off() < 2.5) on++; if (at == null && on > 30 && off() > 6) at = Math.round(P.pos.y / Math.sin(dive * D)); if (at != null && P.vel.y > 0) break; } if (!P.alive) out.died++; return [at, Math.round(low)]; });
        if (kind === 'jet') for (const x of [-5000, -3500, -2200, 2200, 3500, 5000]) for (const y of [150, 350, 600]) { if (!P.alive) break; __IW__.teleport(x, y, 4800, 0, 0, 1, v); for (let i = 0; i < 45 * 60 && P.alive; i++) { aim(0, -2 * D); __IW__.step(1); } if (!P.alive) { out.died++; out.hill = [x, y]; } }
        return out; }, [kind, v]);
      ok(r.lost < 20 && r.end < 3, kind + ': a hard turn right round holds its height', r); ok(r.lag < lag, kind + ': the nose keeps up with a circle moving 12 degrees a second (within ' + lag + ')', r.lag); ok(r.overshoot < 1.2, kind + ': and does not swing past a small correction', r.overshoot);
      ok(r.dives.every(d => d[0] < near), kind + ': dives of 15, 30 and 50 degrees stay yours to within ' + near + ' m', r.dives); ok(!r.died && r.dives.every(d => d[1] > 12), kind + ': and still miss the sea' + (kind === 'jet' ? ', and the hills' : ''), r); }
    ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async rockets(b) {
    const p = await open(b); await start(p, 'reefraid');
    const r = await p.evaluate(() => { __IW__.god(true); const V = THREE.Vector3, P = IW.player, pit = IW.units.byTag('flak')[0], out = {}; pit.damage = () => {}; for (const e of IW.units.planes) if (!e.isPlayer) e.gone = true; __IW__.step(2); if (!IW.combat.predictRocket) return { none: 'no rocket mark in this build' };
      const at = pit.pos.clone(); at.y += pit.hy * 0.5;
      for (const d of [400, 700, 1100]) for (const wing of [0, 1]) { const from = at.clone().add(new V(-Math.cos(0.21) * d, Math.sin(0.21) * d, 0)); let up = 0, side = 0, r = null;
        for (let n = 0; n < 12; n++) { const a = at.clone().add(new V(0, up, side)).sub(from).normalize(); __IW__.teleport(from.x, from.y, from.z, a.x, a.y, a.z, 125); r = IW.combat.predictRocket(P); if (r.hit === pit) break; const k = d / Math.max(50, r.p.distanceTo(from)), hit = from.clone().add(r.p.clone().sub(from).multiplyScalar(k)); up += (at.y - hit.y) * 0.8; side += (at.z - hit.z) * 0.8; }
        const h0 = IW.mission.stats.rocketHits; P.rkN = wing; IW.combat.rocket(P); __IW__.teleport(from.x, from.y + 900, from.z, -1, 0, 0, 125); __IW__.step(300); out[d + (wing ? ' right' : ' left')] = [r.hit === pit, IW.mission.stats.rocketHits - h0]; }
      return out; });
    ok(!r.none && Object.values(r).every(x => x[0]), 'the mark finds the pit from 400, 700 and 1,100 m', r); ok(!r.none && Object.values(r).every(x => x[1] === 1), 'and the rocket, from either wing, hits what the mark is on', r);
    ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async bombs(b) {
    const p = await open(b); await start(p, 'dawnstrike');
    const r = await p.evaluate(() => {
      __IW__.god(true); const V = THREE.Vector3, P = IW.player, C = IW.combat, out = { sea: [], ship: [] }; for (const e of IW.units.planes) if (!e.isPlayer) e.gone = true; IW.save.cp = null;
      const fall = () => { const b = C.bombs[C.bombs.length - 1]; let l = b.pos.clone(); for (let i = 0; i < 1200 && C.bombs.includes(b); i++) { l.copy(b.pos); __IW__.step(1); } return l; };
      for (const [y, dy] of [[100, 0], [300, 0], [700, -0.5]]) { __IW__.teleport(-20000, y, -20000, 0, dy, 1, 120); const r = C.predictBomb(P); C.dropBomb(P); __IW__.teleport(-20000, 1500, -20000, 0, 0, 1, 120); const l = fall(); out.sea.push(Math.round(Math.hypot(l.x - r.p.x, l.z - r.p.z))); }
      // a player's drop: steer the ring (as the HUD draws it) over the middle of a destroyer under way, and let go when it is there
      const s = IW.units.ships.find(s => s.team === 'red' && s.kind === 'destroyer'), f = s.vel.clone().normalize(), side = new V(f.z, 0, -f.x); let hit = 0, lead = new V(); s.damage = (a, w, k) => { if (k === 'bomb' && a > 300) hit++; }; out.speed = +s.vel.length().toFixed(1);
      for (const [y, h] of [[100, side], [250, side], [400, side], [250, f], [400, f], [250, f.clone().add(side).normalize()]]) {
        const st = s.pos.clone().addScaledVector(h, -2600); __IW__.teleport(st.x, y, st.z, h.x, 0, h.z, 125); hit = 0; lead.set(0, 0, 0); let done = null;
        for (let i = 0; i < 2400 && !done; i++) { const to = s.pos.clone().add(lead).sub(P.pos).setY(0); if (to.length() > 250) IW.camera.aim.copy(to.normalize().setY((y - P.pos.y) * 0.002)).normalize(); __IW__.step(1); const r = C.predictBomb(P); if (r && r.show) lead.copy(r.p).sub(r.show); if (r && (r.show || r.p).clone().sub(s.pos).dot(h) > 0) { C.dropBomb(P); fall(); done = 1; } }
        out.ship.push([y, h === side ? 'beam' : h === f ? 'astern' : 'quarter', hit]); }
      return out; });
    ok(r.sea.every(m => m <= 9), 'a bomb lands where the ring was, level or in a dive', r.sea); ok(r.speed > 5 && r.ship.every(x => x[2] === 1), 'with the ring on a ship under way, the bomb hits her, from any side and height', r);
    ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async keys(b) {
    const p = await open(b); await start(p, 'atoll');
    const fly = (keys, moving, s) => p.evaluate(([keys, moving, s]) => { __IW__.god(true); const D = 180 / Math.PI, P = IW.player; for (const e of IW.units.planes) if (!e.isPlayer) e.gone = true; __IW__.teleport(-20000, 1500, -20000, 0, 0, 1, 120); P.throttle = 1; IW.camera.mouse(moving ? 1 : 0, 0); __IW__.step(moving ? 30 : 240);
      const hd = () => Math.atan2(P.fwd().x, P.fwd().z) * D, h0 = hd(), aim0 = IW.camera.aim.clone(); let bank = 0; for (const a of keys) IW.input.sim(a, true); for (let i = 0; i < s * 60; i++) { if (moving) IW.camera.mouse(0, 0); __IW__.step(1); bank = Math.max(bank, Math.abs(P.bank() * D)); } const aimMoved = IW.camera.aim.angleTo(aim0) * D; for (const a of keys) IW.input.sim(a, false); const y = P.pos.y;
      const wrap = d => ((d + 540) % 360) - 180, right = -wrap(hd() - h0); __IW__.step(180); const after = -wrap(hd() - h0); return { right: Math.round(right), after3s: Math.round(after), bank: Math.round(bank), level: Math.round(P.bank() * D), climb: Math.round(Math.asin(P.fwd().y) * D), rose: Math.round(P.pos.y - 1500), aimMoved: Math.round(aimMoved) }; }, [keys, moving, s]);
    let r = await fly(['rollR'], false, 4); ok(r.right > 45 && Math.abs(r.after3s - r.right) < 12 && Math.abs(r.level) < 12 && Math.abs(r.rose) < 120, 'D for four seconds turns right, and the new heading holds', r);
    r = await fly(['rollL2'], false, 4); ok(r.right < -45 && Math.abs(r.after3s - r.right) < 12, 'left arrow turns left', r);
    r = await fly(['pitchUp'], false, 3); ok(r.climb > 12 && r.rose > 60 && Math.abs(r.level) < 12, 'down arrow climbs, and keeps climbing', r);
    r = await fly(['rollR'], true, 1); ok(r.aimMoved === 0 && r.bank > 60, 'with the mouse in use D still rolls and leaves the circle alone', r);
    ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async drones(b) {
    const p = await open(b); await start(p, 'school');
    const r = await p.evaluate(() => { __IW__.god(true); const P = IW.player, U = IW.units; P.pos.y += 0; for (let i = 0; i < 4; i++) { const cv = U.ships.find(s => s.team === 'blue'), a = i * 1.57; U.spawnPlane({ kind: 'raider', team: 'red', role: 'drone', pos: cv.pos.clone().add(new THREE.Vector3(Math.cos(a) * 900, 300, Math.sin(a) * 900)), dir: new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), home: cv.pos.clone(), ring: 900, tag: 'near' }); }
      __IW__.step(60 * 60); const left = U.byTag('near').filter(d => d.alive), hp = left.reduce((s, d) => s + d.hp, 0), n = left.length; if (left[0]) left[0].damage(500, P, 'gun'); return { left: n, hp, mine: left[0] && !left[0].alive }; });
    ok(r.left === 4 && r.hp === 88, 'a minute beside the fleet leaves four drones untouched', r); ok(r.mine, 'and your own guns still bring one down', r);
    // flown for real from the last ring on: the radio names the mark to use and the button for it, and what falls is a target drone
    const w = await p.evaluate(async () => { await __IW__.start('school', 0); const P = IW.player, M = IW.mission, U = IW.units, said = [], say = M.say; M.say = (who, t) => { said.push(t); return say(who, t); }; __IW__.god(true); __IW__.step(5);
      __IW__.teleport(0, 200, 900, 0, 0, 1, 110); __IW__.step(5); for (const g of M.gates) { __IW__.teleport(g.p.x, g.p.y, g.p.z, g.n.x, g.n.y, g.n.z, 110); __IW__.step(3); } const shoot = said[said.length - 1];
      document.getElementById('feed').innerHTML = ''; U.byTag('drone')[0].damage(500, P, 'gun'); __IW__.step(5); const feed = document.getElementById('feed').textContent; for (const d of U.byTag('drone')) d.damage(500, P, 'gun'); __IW__.step(5); M.say = say; return { shoot, feed, drop: said[said.length - 1] }; });
    ok(/cross on the orange circle/.test(w.shoot) && /left button or Space/.test(w.shoot) && /\(B\) when the ring/.test(w.drop), 'the radio says which mark to use and what to press', w); ok(/target drone/.test(w.feed), 'and a drone shot down is called one', w.feed);
    ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async marks(b) {
    const p = await open(b, { vp: { width: 960, height: 540 } }); await start(p, 'school');
    let r = await p.evaluate(async () => { __IW__.god(true); const P = IW.player; __IW__.teleport(0, 200, 900, 0, 0, 1, 110); __IW__.step(5); for (const g of IW.mission.gates) { __IW__.teleport(g.p.x, g.p.y, g.p.z, g.n.x, g.n.y, g.n.z, 110); __IW__.step(3); } const e = IW.units.byTag('drone')[1]; for (const d of IW.units.byTag('drone')) if (d !== e) d.gone = true; __IW__.step(30); const w = e.pos.clone().addScaledVector(e.dir, -700); __IW__.teleport(w.x, w.y, w.z, e.dir.x, 0, e.dir.z, 90); __IW__.step(2);
      const g = document.getElementById('hudc').getContext('2d'), f0 = g.fillText; let rec = []; g.fillText = function (t, x, y) { if (/^[\d.,]+ k?m$/.test(t)) rec.push([t, Math.round(x), Math.round(y)]); return f0.apply(g, arguments); }; for (let i = 0; i < 3; i++) __IW__.render(); rec = []; __IW__.render(); g.fillText = f0;
      const c = e.pos.clone().project(IW.world.camera), x = (c.x + 1) / 2 * innerWidth, y = (1 - c.y) / 2 * innerHeight; return { at: [Math.round(x), Math.round(y)], near: rec.filter(q => Math.hypot(q[1] - x, q[2] - y) < 70), all: rec.length }; });
    ok(r.near.length === 1, 'one distance stands at your target, not two over each other', r);
    // over a base each kind of target is named, and no two of the lines lie over each other
    await start(p, 'reefraid'); r = await p.evaluate(() => { __IW__.god(true); const P = IW.player, U = IW.units; __IW__.teleport(-1500, 900, 8000, 0.7, 0, 0.7, 110); __IW__.step(30); for (const e of U.planes) if (!e.isPlayer) e.gone = true; const f = U.byTag('fuel')[0].pos, out = {}, g = document.getElementById('hudc').getContext('2d'), f0 = g.fillText;
      for (const d of [6000, 3000, 1200, -3000]) { const from = f.clone().add(new THREE.Vector3(-0.5, 0.3, -0.8).multiplyScalar(d)), to = f.clone().sub(from).normalize().multiplyScalar(d < 0 ? -1 : 1); __IW__.teleport(from.x, from.y, from.z, to.x, to.y, to.z, 110); let rec = []; g.fillText = function (t, x, y) { if (/k?m$/.test(t) && t.length > 3 && g.fillStyle === '#d8ac4e') { const w = g.measureText(t).width; rec.push([t, x - w / 2, y, x + w / 2]); } return f0.apply(g, arguments); }; __IW__.render(); rec = []; __IW__.render(); g.fillText = f0;
        out[d] = { lines: rec.map(q => q[0]), over: rec.some((a, i) => rec.some((b, j) => j > i && Math.abs(a[2] - b[2]) < 11 && a[1] < b[3] && b[1] < a[3])) }; }
      return out; });
    ok(/^fuel tank/.test(r[1200].lines[0]) && /^fuel tank/.test(r[3000].lines[0]) && r[6000].lines.length && r[-3000].lines.length && !Object.values(r).some(q => q.over), 'Kalder Reef: the nearest target of a kind is named, and no line lies over another', r);
    // the compass has a dark strip behind it, so that it can be read against a bright sky
    r = await p.evaluate(() => { __IW__.render(); const c = document.getElementById('hudc'), q = c.width / innerWidth, k = Math.min(1.25, Math.max(0.62, Math.min(innerWidth, innerHeight) / 760)), d = c.getContext('2d').getImageData(Math.round((innerWidth / 2 - 90 * k) * q), Math.round(9 * k * q), Math.round(180 * k * q), 2).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 85) n++; return +(n * 4 / d.length).toFixed(2); });
    ok(r > 0.98, 'the compass stands on a dark strip', r);
    // how many are left, in words that fit the number
    r = {}; for (const id of ['atoll', 'fleetshield']) for (const l of ['en', 'es']) { await start(p, id); r[id + l] = await p.evaluate(l => { BackRoomLang.set(l); __IW__.god(true); const U = IW.units, M = IW.mission, w = IW.player.pos; __IW__.teleport(w.x, 900, w.z, 0, 0, 1, 120); __IW__.step(60 * 8); const o = M.objs.find(o => /^wave/.test(o.id)), out = [];
      for (let i = 0; i < 9; i++) { out.push(IW.t(o.count())); const e = U.byTag('w0').find(e => e.alive && e.role !== 'fighter' && e.st !== 'egress'); if (!e) break; e.alive = false; } IW.combat.torps.push({}); out.push(IW.t(o.count())); IW.combat.torps.length = 0; BackRoomLang.set('en'); return out; }, l); }
    const last = k => r[k].slice(-3).join(); ok(last('atollen') === '1 bomber,0 bombers,0 bombers' && last('atolles') === '1 bombardero,0 bombarderos,0 bombarderos' && last('fleetshielden') === '1 bomber,0 bombers,torpedoes running' && last('fleetshieldes') === '1 bombardero,0 bombarderos,torpedos en el agua', 'one bomber is a bomber, and with torpedoes still running the list says so', r);
    ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async home(b) {
    const p = await open(b); const ids = await p.evaluate(() => IW.missions.list ? IW.missions.list.map(m => m.id) : []); let n = 0;
    for (const id of ids) {
      await start(p, id);
      const r = await p.evaluate(() => { const P = IW.player, U = IW.units, M = IW.mission, land = () => M.objs.some(o => o.id === 'land' && o.state === 'active'); __IW__.god(true);
        const tail = () => U.spawnPlane({ kind: 'raider', role: 'fighter', team: 'red', tag: 'left', skill: 1, pos: P.pos.clone().addScaledVector(P.fwd(), -700), dir: P.fwd().clone() });
        if (P.grounded) { const w = P.pos; __IW__.teleport(w.x, w.y + 600, w.z, 0, 0, 1, 130); }
        for (let i = 0; i < 900 && !land(); i++) { __IW__.step(30); P.throttle = 0.8; if (P.pos.y < 400) __IW__.teleport(P.pos.x, 700, P.pos.z, P.fwd().x, 0, P.fwd().z, 130); for (const e of U.targets.slice()) if (e.alive && !e.isPlayer && e.team === 'red' && e.tag !== 'left') e.damage(1e6, P, 'bomb', e.pos); const fl = U.byTag('ferry')[0]; if (fl && M.objs.some(o => o.id === 'meet' && o.state === 'active')) { const w = fl.pos.clone().add(new THREE.Vector3(0, 80, -300)); __IW__.teleport(w.x, w.y, w.z, fl.dir.x, 0, fl.dir.z, 130); } else for (const e of U.byTag('ferry')) e.arrived = true; for (const e of (M.testGates || [])) e.passed = true; if (!U.byTag('left').some(e => e.alive)) tail(); }
        if (!land()) return { land: false, objs: M.objs.filter(o => o.state === 'active').map(o => o.id) };
        // a late one as well, on your tail five seconds in: it has 45 s before it gives up and then needs time to draw 2,200 m away, unless the ships get it
        P.ammo = 0; const d = U.decks()[0], at = () => { const w = d.toWorld(0, 500, -4000); __IW__.teleport(w.x, w.y, w.z, d.dir.x, 0, d.dir.z, 120); }; at(); for (const e of U.byTag('left')) e.pos.copy(P.pos).addScaledVector(P.fwd(), -700); __IW__.step(300); const late = tail(); const near = P.canAutoland();
        let ok = null; for (let i = 0; i < 120 && ok === null; i++) { at(); __IW__.step(60); if (late.alive && !late.quit) late.pos.copy(P.pos).addScaledVector(P.fwd(), -700); const c = P.canAutoland(); if (c && c !== 'enemy') ok = i + 1; }      // it never loses you: only going home of its own accord sets you free
        return { land: true, first: near === 'enemy' ? 'refused' : 'ok', okAfter: ok, wentHome: !!late.quit }; });
      if (!r.land && !['longreach', 'narrows', 'school'].includes(id)) ok(false, id + ' reaches its landing', r); else if (r.land) { n++; ok(r.first === 'refused' && r.okAfter !== null && r.okAfter <= 90, id + ': auto-land is free again within 90 s', r); }
    }
    ok(n >= 7, 'every mission that ends on a deck was tried', n); ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async finish(b) {
    const p = await open(b);
    for (const diff of [0, 1, 2]) {
      await start(p, 'atoll', diff);
      const r = await p.evaluate(() => { __IW__.god(true); const P = IW.player, U = IW.units, V = THREE.Vector3; for (const e of U.planes) if (!e.isPlayer) e.gone = true; __IW__.teleport(-20000, 1500, -20000, 0, 0, 1, 120); __IW__.step(2);
        const mk = (kind, role, o) => U.spawnPlane(Object.assign({ kind, role, team: 'red', tag: 'x', pos: P.pos.clone().add(new V(600, 0, 1500)), dir: new V(0, 0, 1) }, o || {})), wing = U.spawnPlane({ kind: 'fighter', role: 'fighter', team: 'blue', tag: 'wing', name: 'Hale', pos: P.pos.clone().add(new V(0, 3000, -9000)), dir: new V(0, 0, 1) });
        const a = mk('raider', 'fighter'), b = mk('bomber', 'bomber', { target: { pos: P.pos.clone().add(new V(0, -1500, 60000)), alive: true } }), out = {}; for (const e of [a, b]) for (let i = 0; i < 400; i++) e.damage(2, wing, 'gun', e.pos);
        out.alive = [a.alive, b.alive]; if (!a.alive) return out; out.left = +(a.hp / a.maxHp).toFixed(2); __IW__.step(30); out.fights = !!a.tgt; const k0 = IW.mission.stats.kills; let n = 0; while (a.alive && n < 99) { a.damage(IW.TUNING.guns.dmg, P, 'gun', a.pos); n++; } out.rounds = n; out.yours = IW.mission.stats.kills - k0;
        wing.gone = true; P.pos.y += 0; let s = 0; __IW__.teleport(-20000, 1500, -20000, 0, 0, -1, 120); const c = mk('raider', 'fighter'); for (let i = 0; i < 400; i++) c.damage(2, wing, 'gun', c.pos); c.quit = new V(1, 0, 0); const y0 = c.pos.y; while (b.alive && s < 90) { __IW__.step(60); s++; if (s === 30) out.sank = Math.round(y0 - c.pos.y); } out.aloneFor = s; out.set = IW.TUNING.ai.lameFor; return out; });
      if (diff < 2) { ok(r.alive[0] && r.alive[1] && r.left === 0.3 && !r.fights, 'difficulty ' + diff + ': 800 damage from a wingman leaves both alive and out of the fight', r); ok(r.yours === 1 && r.rounds <= 8, 'and a few of your rounds finish it, to your name', r); ok(r.aloneFor > r.set * 0.8 && r.aloneFor < r.set + 10, 'one nobody finishes goes in by itself, after TUNING.ai.lameFor', r); ok(r.sank > 200, 'and a crippled one sinks, even when its raid is called home', r); }
      else ok(!r.alive[0] && !r.alive[1], 'Veteran: a wingman finishes what he starts, as before', r);
    }
    ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async fight(b) {
    for (const [name, sv, is] of [['a new save starts on Recruit', null, 0], ['a saved Regular stays Regular', 1, 1], ['a saved Veteran stays Veteran', 2, 2]]) {
      const p = await open(b, { q: '', ls: sv == null ? {} : { 'ironwing:save': JSON.stringify({ v: 2, diff: sv, missions: {}, settings: {}, cp: null, seen: {}, last: null }) } });
      const d = await p.evaluate(() => [IW.save.diff, (JSON.parse(localStorage.getItem('ironwing:save') || '{}')).diff]); ok(d[0] === is && (sv == null || d[1] === sv), name, d); await p.context().close(); }
    const p = await open(b);
    for (const diff of [0, 1, 2]) { await start(p, 'dawnstrike', diff);
      const r = await p.evaluate(() => { __IW__.god(true); const V = THREE.Vector3, U = IW.units; for (const e of U.planes) if (!e.isPlayer) e.gone = true; __IW__.step(2);
        const at = new V(3000, 900, -9000); __IW__.teleport(at.x, at.y, at.z, 0, 0, 1, 110); const six = []; for (let i = 0; i < 6; i++) six.push(U.spawnPlane({ kind: 'raider', role: 'fighter', team: 'red', pos: at.clone().add(new V(Math.sin(i) * 1500, 100, Math.cos(i) * 1500)), dir: new V(0, 0, 1), tag: 'test' }));
        let most = 0, sum = 0; for (let i = 0; i < 30 * 60; i++) { __IW__.teleport(at.x, at.y, at.z, 0, 0, 1, 110); __IW__.step(1); if (i > 240) { const k = six.filter(e => e.alive && e.tgt === IW.player && !e.wait).length; most = Math.max(most, k); sum += k; } } return { most, mean: +(sum / 1560).toFixed(2) }; });
      ok(r.most <= diff + 1 && r.mean > 0.5, ['Recruit', 'Regular', 'Veteran'][diff] + ': no more than ' + (diff + 1) + ' on you at once', r); }
    await start(p, 'dawnstrike', 1);
    const run = (kind, far) => p.evaluate(([kind, far]) => { __IW__.god(true); const V = THREE.Vector3, U = IW.units; for (const e of U.planes) if (!e.isPlayer) e.gone = true; __IW__.step(2);
      const e = U.spawnPlane({ kind, role: 'fighter', team: 'red', pos: new V(3000, 1500, -9000), dir: new V(0, 0, 1), tag: 'test' }); let top = 0, turned = 0, n = 0, last = e.dir.clone();
      for (let i = 0; i < 25 * 60; i++) { e.st = 'fight'; e.stT = 0; const d = e.dir.clone().setY(0).normalize(), a = far ? d : new V(-d.z, 0, d.x), w = e.pos.clone().addScaledVector(a, far ? 2500 : 500); __IW__.teleport(w.x, 1500, w.z, d.x, 0, d.z, 100); __IW__.step(1); if (i > 15 * 60) { top = Math.max(top, e.speed); turned += e.dir.angleTo(last); n++; } last.copy(e.dir); }
      return { speed: Math.round(top), degPerS: +(turned / n * 60 / Math.PI * 180).toFixed(1) }; }, [kind, far]);
    let r = await run('raider', true); ok(r.speed > 130 && r.speed <= 148, 'a Raider chasing from far off is no faster than the Kestrel (148 m/s)', r);
    r = await run('ejet', true); ok(r.speed > 170, 'a Wraith jet still is', r);
    r = await run('raider', false); ok(r.degPerS > 8 && r.degPerS < 24.5, 'a Raider that keeps turning is out-turned by the Kestrel (24.5 degrees a second)', r);
    // the difficulties: each step up has the better enemies, and Regular's first mission keeps gentler ones than its others
    r = await p.evaluate(() => { const D = IW.TUNING.diff, up = k => D[0][k] < D[1][k] && D[1][k] < D[2][k]; return { up: ['aiAim', 'aiTurn', 'aaAim', 'dmgTaken', 'onYou'].filter(k => !up(k)), first: IW.diff().aiAim, rest: D[1].aiAim }; });
    ok(!r.up.length && r.first < r.rest, 'Recruit, Regular, Veteran: better aim, harder turns and more damage each time; Dawn Strike on Regular is gentler than the rest', r);
    r = await p.evaluate(() => { const D = IW.TUNING.diff, bad = []; for (const id in IW.missions.byId) { const g = Object.assign({}, D[1], IW.missions.byId[id].regular); for (const k of ['aiAim', 'aiTurn', 'aaAim']) if (g[k] < D[0][k] || g[k] > D[2][k]) bad.push(id + ' ' + k); } return bad; });
    ok(!r.length, 'and in no mission do they aim or turn better on Recruit than on Regular', r);
    // Veteran: harder than Regular in every mission, though never again so hard that hardly anybody can win it (a scripted pilot won 6 first tries in 144 with aim 1.05 and damage 1.45)
    r = await p.evaluate(() => { const bad = [], o = {}, M = IW.mission, d0 = M.def, k0 = M.diff; for (const def of IW.missions.list.concat(IW.missions.byId.scramble || [])) { const row = d => { M.def = def; M.diff = d; return IW.diff(); }, g = row(1), v = row(2); o[def.id] = [v.aiAim, v.dmgTaken, v.aaAim]; for (const k of ['aiAim', 'aiTurn', 'aaAim', 'dmgTaken', 'onYou']) if (!(v[k] > g[k])) bad.push(def.id + ' ' + k); if (v.aiAim > 0.95 || v.dmgTaken > 0.85 || v.aaAim > 0.8 || v.onYou > 3) bad.push(def.id + ' too hard'); } M.def = d0; M.diff = k0; return { bad, o }; });
    ok(!r.bad.length, 'Veteran is harder than Regular in every mission, and within what can be won', r);
    // whom does a fighter pick with your wingman nearer to it than you are?
    const pick = async diff => { await start(p, 'atoll', diff); return p.evaluate(() => { __IW__.god(true); const V = THREE.Vector3, U = IW.units; for (const e of U.planes) if (!e.isPlayer) e.gone = true; __IW__.teleport(-20000, 1500, -20000, 0, 0, 1, 110); __IW__.step(2); const P = IW.player, mk = (team, x, z) => U.spawnPlane({ kind: team === 'red' ? 'raider' : 'fighter', role: 'fighter', team, pos: P.pos.clone().add(new V(x, 0, z)), dir: new V(0, 0, 1) });
      mk('blue', 300, 500); const e = mk('red', 0, 1400); e.pickTarget(); return e.tgt === P ? 'you' : 'wingman'; }); };
    r = [await pick(0), await pick(1)]; ok(r.join() === 'wingman,you', 'on Recruit a fighter takes your wingman if he is nearer; on Regular it goes for you', r);
    ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async ending(b) {
    const p = await open(b);
    for (const [how, scr] of [['complete', 'results'], ['fail', 'failed']]) for (const wait of [200, 3000]) {
      await start(p, 'school'); await p.evaluate(() => __IW__.pauseLoop(false)); await p.evaluate(h => { IW.mission[h]('Test.'); }, how); await p.waitForTimeout(150); await p.evaluate(() => IW.app.pause()); const a = await p.evaluate(() => IW.state()); await p.waitForTimeout(wait);
      const mid = await p.evaluate(() => IW.menus.cur); await p.evaluate(() => IW.app.resume()); await p.waitForTimeout(3000); const r = await p.evaluate(() => [IW.state(), IW.menus.cur]);
      ok(a === 'paused' && mid === 'pause' && r[0] === 'results' && r[1] === scr, how + ', paused for ' + wait + ' ms: ' + scr + ' comes after Resume', [a, mid, r]); await p.evaluate(() => __IW__.pauseLoop(true)); }
    await start(p, 'school'); await p.evaluate(() => { IW.mission.fail('Test.'); IW.app.pause(); IW.app.quit(); }); await p.waitForTimeout(2600); ok(await p.evaluate(() => IW.state() === 'menu' && IW.menus.cur === 'campaign'), 'quitting from that pause leaves nothing behind');
    await start(p, 'school'); await p.evaluate(() => { IW.mission.fail('Test.'); }); await start(p, 'school'); await p.waitForTimeout(2600); ok(await p.evaluate(() => IW.state() === 'play' && !IW.mission.failed), 'nor does restarting');
    ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async advice(b) {
    const fs = require('fs'), dir = __dirname + '/../js/', src = ['flight.js', 'mission.js', ...fs.readdirSync(dir + 'missions').map(f => 'missions/' + f)].map(f => fs.readFileSync(dir + f, 'utf8')).join('\n');
    const reasons = [...new Set([...src.matchAll(/(?:crash|M\.fail)\((?:deck \? )?([^;]*?)\);/g)].flatMap(m => [...m[1].matchAll(/'((?:[^'\\]|\\.)+)'/g)].map(q => q[1])).concat('Shot down.'))];
    const p = await open(b), D = 'IW.debrief'; const bare = await p.evaluate(L => L.filter(r => { const k = IW.debrief.REASON[r]; return !k || !(IW.debrief.TIPS[k] || {})['*']; }), reasons);
    ok(reasons.length >= 14 && !bare.length, 'every way a mission can fail has its advice', bare.length ? bare : reasons.length);
    // shot down for real, by one thing after another: what the screen then says
    const died = async (id, diff, by, set) => { await start(p, id, diff); return p.evaluate(async ([by, set]) => { const P = IW.player, U = IW.units, M = IW.mission; M.time = 100; if (set) new Function('P', 'M', 'U', set)(P, M, U); const e = new Function('U', 'return ' + by)(U); P.damage(30, { isPlane: true, role: 'fighter', kind: 'raider' }); M.time += 60; P.damage(20, e, e.how); P.damage(1e4, e, e.how); for (let i = 0; i < 20 && !M.failed; i++) __IW__.step(60); await new Promise(r => setTimeout(r, 2500)); return [document.getElementById('fWhy').textContent, document.getElementById('fTip').hidden ? '' : document.getElementById('fTipTx').textContent, IW.menus.cur]; }, [by, set || '']); };
    const air = '__IW__.teleport(0, 900, 2000, 0, 0, 1, 130); ', plane = (role, kind) => `({ isPlane: true, role: '${role}', kind: '${kind}' })`;
    for (const [what, id, by, say, tip, set] of [
      ['a fighter', 'dawnstrike', plane('fighter', 'raider'), 'Shot down by an enemy fighter.', /six kilometres/], ['a fighter, elsewhere', 'atoll', plane('fighter', 'raider'), 'Shot down by an enemy fighter.', /turn hard/, 'P.hp = 100;'],
      ['a fighter, with no rounds left', 'atoll', plane('fighter', 'raider'), 'Shot down by an enemy fighter.', /no rounds left/, 'P.ammo = 0;'], ['a jet in the fjord', 'narrows', plane('fighter', 'ejet'), 'Shot down by a Wraith jet.', /faster than a Wraith/], ['a tail gunner', 'fleetshield', plane('torpedo', 'torpedo'), 'Shot down by the gunners of a torpedo bomber.', /500 metres/],
      ['a cruiser\'s flak', 'dawnstrike', "Object.assign(U.byTag('ca')[0], { how: 'flak' })", 'Shot down by flak from a cruiser.', /Change direction/], ['a destroyer\'s light guns', 'dawnstrike', "Object.assign(U.byTag('dd')[0], { how: 'gun' })", 'Shot down by the light guns of a destroyer.', /one fast pass/], ['the reef\'s flak', 'reefraid', "Object.assign(U.byTag('flak')[0], { how: 'flak' })", 'Shot down by flak from the ground.', /three flak guns first/],
      ['the guns on the rim', 'narrows', "Object.assign(U.byTag('rim')[0], { how: 'flak' })", 'Shot down by the big guns on the rim.', /430 metres/], ['anything, long since hurt, near the deck', 'fleetshield', plane('fighter', 'raider'), 'Shot down by an enemy fighter.', /land/, 'P.hp = 40;']]) {
      const r = await died(id, 0, by, air + (set || '')); ok(r[0] === say && tip.test(r[1]) && r[2] === 'failed', what + ': it says so, and what to do about it', r); }
    const r = await p.evaluate(() => { const o = {}, M = IW.mission, P = IW.player, say = (id, why, f) => { M.def = IW.missions.byId[id]; M.flags = {}; P.landingAt = null; if (f) f(); IW.menus.failed(why); return document.getElementById('fTipTx').textContent; }; o.sea = say('dawnstrike', 'Hit the sea.'); o.night = say('blackwater', 'Hit the sea.'); o.short = say('dawnstrike', 'Hit the sea.', () => { P.landingAt = {}; }); o.dive = say('fleetshield', 'The Resolute was sunk.'); o.torp = say('fleetshield', 'The Resolute was sunk.', () => { M.flags.torpHit = 1; }); o.field = say('atoll', 'Kestrel Field was flattened.'); IW.menus.failed('Something new.'); o.unknown = document.getElementById('fTip').hidden && document.getElementById('fWhy').textContent;
      // the figures it quotes
      const T = IW.TUNING; o.figures = [T.light.range === 1700, T.flak.range > 4000 && T.flak.range < 5000, T.ai.chase * 1.5 < 235, IW.missions.byId.narrows.briefing.join().includes('four hundred metres'), T.rearm === 4]; return o; });
    ok(/PULL UP/.test(r.sea) && /ALT/.test(r.night) && /ON SLOPE/.test(r.short) && /2,000/.test(r.dive) && /torpedo/i.test(r.torp) && /bombers/.test(r.field) && r.unknown === 'Something new.', 'the sea, a landing that fell short, the carrier by bomb or by torpedo and the field each have their own', r); ok(r.figures.every(Boolean), 'the figures it quotes are the game\'s', r.figures);
    // the longest of it, on every size of screen, in both languages
    const wide = []; for (const l of ['en', 'es']) for (const [w, h] of [[1366, 768], [390, 844], [844, 390], [667, 375], [360, 640]]) { await p.setViewportSize({ width: w, height: h }); await p.evaluate(l => BackRoomLang.set(l), l);
      wide.push(...await p.evaluate(async at => { const out = [], M = IW.mission, seen = new Set(); M.cp = 1; for (const k in IW.debrief.TIPS) for (const id in IW.debrief.TIPS[k]) { const tip = IW.debrief.TIPS[k][id]; if (tip.length < 120 || seen.has(tip)) continue; seen.add(tip); const was = IW.debrief.lost; IW.debrief.lost = () => ({ say: 'Shot down by the light guns of a {what}.', vars: { what: IW.t('torpedo bomber') }, tip }); IW.menus.failed(''); IW.debrief.lost = was; await new Promise(r => setTimeout(r, 0)); const q = document.querySelector('#failed .panel'), r = q.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight + 0.5 || q.scrollHeight > q.clientHeight + 1 || q.scrollWidth > q.clientWidth + 1) out.push(at + ' ' + tip.slice(0, 30)); } return out; }, l + ' ' + w + 'x' + h)); }
    ok(!wide.length, 'the longest advice fits a computer and a phone, in both languages', wide); ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async opening(b) {
    const p = await open(b), W = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen'];
    for (const id of ['dawnstrike', 'reefraid', 'blackwater', 'lastlight']) {
      const secs = []; let r; for (let i = 0; i < 2; i++) { await start(p, id, 1); r = await p.evaluate(() => { const P = IW.player, M = IW.mission, U = IW.units, C = IW.combat, s0 = C.shoot, f0 = C.flak, d = U.decks()[0]; let first = 0, air = null, said = []; const h0 = IW.hud.say; IW.hud.say = (w, t) => { said.push(t); return h0(w, t); };
        const foes = ['fuel', 'tanker', 'hadrun', 'dd'].map(t => U.byTag(t)).find(L => L.length), km = Math.min(...foes.map(e => Math.hypot(e.pos.x - d.toWorld(0, 0, 0).x, e.pos.z - d.toWorld(0, 0, 0).z))) / 1000, mark = o => { if (!first && o && o.team === 'red' && !P.grounded && o.pos.distanceTo(P.pos) < 4500) first = M.time; };
        C.shoot = function (o, x, own) { mark(own); return s0.apply(C, arguments); }; C.flak = function (o, t, e, own) { mark(own); return f0.apply(C, arguments); }; IW.input.sim('thrUp', true);
        for (let i = 0; i < 60 * 120 && !first; i++) { if (!P.grounded && air == null) air = M.time; const t = foes.reduce((a, e) => a && a.pos.distanceTo(P.pos) < e.pos.distanceTo(P.pos) ? a : e, null), w = t.pos.clone().sub(P.pos); if (P.grounded) IW.camera.point(d.heading, 0.16); else { IW.camera.point(Math.atan2(w.x, w.z), (420 - P.pos.y) / 1500); if (P.gearWant > 0.5 && !P.low()) { IW.input.sim('gear', true); __IW__.step(2); IW.input.sim('gear', false); } } __IW__.step(1); }
        C.shoot = s0; C.flak = f0; IW.hud.say = h0; IW.input.sim('thrUp', false); return { empty: Math.round(first - (air || 0)), km, words: M.def.briefing.concat(said).join(' ') }; }); secs.push(r.empty); }
      const told = [...r.words.matchAll(/(\w+) kilometres(?! (out|above|to run))/g)].map(m => W.indexOf(m[1])).filter(x => x > 5);
      ok(secs.every(x => x >= 15 && x <= 37), id + ': the first shot comes about half a minute after you leave the deck, or sooner', secs); if (id !== 'lastlight') ok(told.length && told.every(x => Math.abs(x - r.km) < 0.8), id + ': the kilometres you are told are the real ones', [told, +r.km.toFixed(1)]);
    }
    ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async teach(b) {
    for (const touch of [false, true]) {
      const p = await open(b, touch ? { vp: { width: 844, height: 390 }, touch: true } : {}); await start(p, 'dawnstrike');
      const at = (d, o) => p.evaluate(([d, o]) => { __IW__.god(true); const P = IW.player, U = IW.units, s = U.byTag('dd')[0], f = o === 'away' ? -1 : 1; for (const e of U.planes) if (!e.isPlayer) e.gone = true; __IW__.teleport(s.pos.x, 250, s.pos.z - d, 0, 0, f, 110); __IW__.step(1); for (let i = 0; i < 2; i++) __IW__.render(); const e = document.getElementById('prompt'); return e.hidden ? '' : document.getElementById('promptKey').textContent + '|' + document.getElementById('promptTx').textContent; }, [d, o]), rk = /Rockets: (fire|tap Rkt) when the two small arrows turn gold/;
      const r = [await at(4000), await at(1200), await at(1200, 'away')]; ok(!r[0] && rk.test(r[1]) && (touch ? /^\|.*tap Rkt/ : /^R\|/).test(r[1]) && !r[2], (touch ? 'on a phone' : 'on a computer') + ', Dawn Strike says how to fire a rocket when a ship is close in front, not before', r);
      await p.evaluate(() => { IW.input.sim('rocket', true); __IW__.step(3); IW.input.sim('rocket', false); }); const after = await at(1200), fired = await p.evaluate(() => IW.mission.stats.rockets);
      ok(fired > 0 && !after, 'and says no more once one is fired', [fired, after]);
      if (!touch) {
        await p.evaluate(() => { IW.save.missions.dawnstrike = { done: true, medal: 'bronze', best: 600, diff: 1 }; }); await start(p, 'dawnstrike'); const again = await at(1200); await p.evaluate(() => { IW.save.missions = {}; }); await start(p, 'blackwater'); const other = await p.evaluate(() => { __IW__.god(true); const s = IW.units.ships.find(s => s.team !== 'blue'); __IW__.teleport(s.pos.x, 250, s.pos.z - 1200, 0, 0, 1, 110); __IW__.step(1); __IW__.render(); return document.getElementById('prompt').hidden; });
        ok(!again && other, 'nor in a Dawn Strike flown again after it was won, nor in another mission', [again, other]);
      }
      ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
    }
  },
  async score(b) {
    const old = { v: 2, diff: 1, missions: { school: { done: true, medal: 'gold', best: 300, diff: 1 }, dawnstrike: { done: true, medal: 'silver', best: 800, diff: 2 }, atoll: { done: true, medal: 'bronze', best: 500, diff: 0, score: { 0: 'many', 1: -5, 2: null } }, longreach: { done: true, medal: '', best: 400, diff: 0, score: 7 } }, settings: {}, seen: {}, last: null, cp: null };
    const p = await open(b, { vp: { width: 1366, height: 768 }, ls: { 'ironwing:save': JSON.stringify(old) } }), txt = q => p.evaluate(q => [...document.querySelectorAll(q)].filter(e => e.checkVisibility()).map(e => e.textContent), q);
    const sums = await p.evaluate(() => { const s = { time: 432.7, kills: 7, sunk: 2, destroyed: 0, damage: 34.6 }, r = IW.debrief.score({ par: 660 }, s, 2), esc = IW.debrief.score({}, Object.assign({}, s, { damage: 400, destroyed: 3, sunk: 0 }), 0); return { r: r.rows.map(x => x[2]), total: r.total, esc: esc.rows.map(x => x[0] + ' ' + x[2]), et: esc.total, par: IW.missions.list.map(d => d.id + ' ' + (d.par || 0)) }; });
    ok(sums.r.join() === '700,600,1000,650,456' && sums.total === 3406 && sums.esc.join() === 'Aircraft downed 700,Targets destroyed 300,Goals met 0,Damage taken 0' && sums.et === 1000, 'aircraft, ships, targets, goals, damage and time: the lines are right and add up', sums);
    ok(sums.par.filter(x => / 0$/.test(x)).join() === 'longreach 0,thunderhead 0', 'every mission you set the pace of pays for time', sums.par);
    // an old save opens as it was
    await p.evaluate(() => IW.menus.show('campaign')); const plan = await txt('#missionList .ms .top'), kept = await p.evaluate(() => [IW.save.missions.dawnstrike.medal, IW.save.missions.dawnstrike.best, IW.best('atoll', 0), IW.best('atoll', 1), IW.best('longreach', 1), document.querySelectorAll('#missionList .medal.gold,#missionList .medal.silver,#missionList .medal.bronze').length]);
    ok(!plan.length && kept.join() === 'silver,800,0,0,0,3', 'a save without scores (or with nonsense for them) opens with its medals and times, and no score', [plan, kept]);
    // three flights on Regular, one on Veteran: won for real, with a time and damage of their own
    const win = async (id, diff, time, dmg, kills) => { await start(p, id, diff); await p.evaluate(async ([time, dmg, kills]) => { const M = IW.mission; M.time = time; M.stats.damage = dmg; M.stats.kills = kills; M.complete(); await new Promise(r => setTimeout(r, 1800)); }, [time, dmg, kills]); return p.evaluate(() => ({ at: IW.menus.cur, score: document.getElementById('rScore').textContent, say: document.getElementById('rBest').textContent, lit: document.getElementById('rBest').classList.contains('new'), rows: [...document.querySelectorAll('#rTally div')].map(e => e.children[2].textContent.replace(/,/g, '') * 1), saved: JSON.stringify(IW.save.missions[IW.mission.def.id].score), medal: IW.save.missions[IW.mission.def.id].medal, best: IW.save.missions[IW.mission.def.id].best })); };
    const w = [await win('dawnstrike', 1, 500, 40, 3), await win('dawnstrike', 1, 400, 20, 5), await win('dawnstrike', 1, 640, 90, 2), await win('dawnstrike', 2, 650, 90, 1)], num = s => +s.replace(/,/g, '');
    ok(w.every(x => x.at === 'results' && x.rows.reduce((a, b) => a + b, 0) === num(x.score)), 'the results show the score and lines that add up to it', w.map(x => [x.score, x.rows]));
    ok(/^Your first on Regular/.test(w[0].say) && w[1].say === 'New best! It was ' + w[0].score && w[1].lit && w[2].say === 'Best on Regular: ' + w[1].score && !w[2].lit && /^Your first on Veteran/.test(w[3].say), 'a new best is announced, a lower score is not, and each difficulty has its own', w.map(x => x.say));
    ok(w[3].saved === JSON.stringify({ 1: num(w[1].score), 2: num(w[3].score) }) && w[3].medal === 'silver' && w[3].best === 400, 'the best of each is saved beside the medal and the best time', w[3]);
    const seen = async d => { await p.evaluate(d => { IW.menus.show('campaign'); document.querySelector('[data-diff="' + d + '"]').click(); }, d); return txt('#missionList .ms .top'); };
    const list = [await seen(0), await seen(1), await seen(2)]; ok(!list[0].length && list[1].join() === 'Best ' + w[1].score && list[2].join() === 'Best ' + w[3].score, 'the flight plan shows your best at the difficulty chosen', list);
    await p.evaluate(() => IW.resetStory()); ok(await p.evaluate(() => IW.best('dawnstrike', 1)) === 0, 'Reset the story clears them too'); ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async scramble(b) {
    const sv = (...ids) => ({ 'ironwing:save': JSON.stringify({ v: 2, diff: 1, missions: Object.fromEntries(ids.map(i => [i, { done: true, medal: 'bronze', best: 500, diff: 1 }])), settings: {}, seen: { atoll: 1 }, last: 'atoll', cp: null }) });
    let p = await open(b, { q: '&test', ls: sv('school', 'dawnstrike'), vp: { width: 1366, height: 768 } }); await p.evaluate(() => __IW__.pauseLoop(true));
    const row = () => p.evaluate(() => { IW.menus.show('campaign'); const L = [...document.querySelectorAll('#missionList .ms')], e = L[L.length - 1], o = { n: L.length, t: e.querySelector('.t').textContent, l: e.querySelector('.l').textContent, st: e.querySelector('.st').textContent.trim(), off: e.disabled }; IW.menus.show('title'); o.title = !document.getElementById('mScramble').hidden; return o; });
    let r = await row(); await p.evaluate(() => __IW__.start('scramble', 0)); ok(r.n === 11 && r.t === 'Scramble' && /^Win Hold the Atoll or Fleet Shield/.test(r.l) && r.off && !r.title && await p.evaluate(() => IW.state()) === 'menu', 'closed at first: the flight plan says how to open it, the title does not have it, and it cannot be started', r);
    await start(p, 'atoll', 1); await p.evaluate(async () => { IW.mission.complete(); await new Promise(r => setTimeout(r, 1900)); }); r = await p.evaluate(() => [IW.menus.cur, document.getElementById('rOpen').checkVisibility() && document.getElementById('rOpen').textContent]); const r2 = await row(); ok(r[0] === 'results' && /^Scramble is open/.test(r[1]) && r2.title && !r2.off && r2.st === 'Open', 'Hold the Atoll won opens it, and the results say so', [r, r2]);
    await start(p, 'atoll', 1); await p.evaluate(async () => { IW.mission.complete(); await new Promise(r => setTimeout(r, 1900)); }); ok(await p.evaluate(() => document.getElementById('rOpen').hidden), 'and only the first time');
    r = []; for (const [w, h] of [[1366, 768], [1366, 640], [1280, 600], [900, 506], [844, 390], [667, 375], [390, 844]]) { await p.setViewportSize({ width: w, height: h }); for (const l of ['en', 'es']) { await p.evaluate(l => { BackRoomLang.set(l); IW.save.missions.scramble = { wave: { 1: 12 }, score: { 1: 11350 } }; IW.menus.show('title'); }, l); await p.waitForTimeout(150); const q = await p.evaluate(() => { const e = [...document.querySelectorAll('#title button, #title a')].filter(e => e.checkVisibility()).map(e => e.getBoundingClientRect()); let hit = 0; e.forEach((a, i) => e.forEach((c, j) => { if (j > i && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) hit++; })); return [e.length, Math.round(Math.max(...e.map(x => x.bottom)) - innerHeight), hit]; }); if (q[0] < 9 || q[1] > 0 || q[2]) r.push([w, h, l, q]); } }
    ok(!r.length, 'with one item more the title menu is still whole at every size, in both languages', r); await p.evaluate(() => { BackRoomLang.set('en'); delete IW.save.missions.scramble; }); await p.setViewportSize({ width: 1366, height: 768 });
    // twelve waves, each shot down at once. The ship and you cannot be hurt until we say so
    await start(p, 'scramble', 1); r = await p.evaluate(() => { __IW__.god(true); const P = IW.player, U = IW.units, M = IW.mission, cv = U.byTag('carrier')[0], hp = cv.maxHp, out = [], say = [], h0 = IW.hud.say; IW.hud.say = (w, t) => { say.push(t); return h0(w, t); }; const up = () => { const w = cv.toWorld(0, 0, 1500); __IW__.teleport(w.x, 900, w.z, 0, 0, 1, 120); cv.hp = hp; IW.combat.torps.length = 0; };
      for (let n = 1; n <= 12; n++) { up(); let i = 0; for (; i < 60 && M.flags.wave < n; i++) __IW__.step(60); const L = U.byTag('w' + n), kinds = {}; for (const e of L) kinds[e.kind] = (kinds[e.kind] || 0) + 1; out.push({ n: M.flags.wave, wait: i, kinds, all: L.length, far: Math.round(Math.min(...L.map(e => Math.hypot(e.pos.x - cv.pos.x, e.pos.z - cv.pos.z)))), skill: Math.max(...L.filter(e => e.role === 'fighter').map(e => e.skill)), row: [IW.diff().aiAim, IW.diff().dmgTaken, IW.diff().onYou], call: say[say.length - 1], obj: M.objs.find(o => o.id === 'wave').text, said: document.getElementById('toast').textContent, mark: M.objs.find(o => o.id === 'wave').marker().length });
        if (n < 12) { __IW__.kill('w' + n); for (let q = 0; q < 5 && M.flags.beaten < n; q++) { IW.combat.torps.length = 0; __IW__.step(60); } } }
      IW.hud.say = h0; return out; });
    const k = r.map(x => x.kinds), first = t => k.findIndex(x => x[t]) + 1; ok(r.every((x, i) => x.n === i + 1 && x.all === x.mark && x.said === 'Wave ' + (i + 1) && x.obj === 'Beat wave ' + (i + 1) && x.call && x.far > 5500), 'every wave is announced, starts far off and is marked', r);
    ok(new Set(r.slice(0, 7).map(x => x.call)).size === 7 && k[0].raider === 2 && k[1].raider === 4 && first('dive') === 3 && first('torpedo') === 4 && first('ejet') === 5 && r.slice(7).every(x => x.kinds.torpedo && x.kinds.dive && x.kinds.raider), 'more fighters, then dive bombers, then torpedo bombers, then jets, then all of them', k);
    ok(r.slice(3).every((x, i) => x.row[0] > r[i + 2].row[0] && x.row[1] > r[i + 2].row[1] && x.skill > r[i + 2].skill) && r[0].row[2] === 2 && r[6].row[2] === 3 && r[10].row[2] === 4, 'and from the fourth wave the pilots are better each time, with more of them on you later', r.map(x => x.row));
    ok(Math.max(...r.map(x => x.all)) <= 15 && r.slice(1).every(x => x.wait >= 26 && x.wait <= 36), 'never more than 15 aircraft in a wave, and half a minute between them', r.map(x => [x.all, x.wait]));
    // time to land and rearm; the Wraiths go home by themselves
    r = await p.evaluate(() => { const P = IW.player, U = IW.units, M = IW.mission, cv = U.byTag('carrier')[0], d = U.decks()[0]; __IW__.kill('w12'); IW.combat.torps.length = 0; __IW__.step(90); const beat = M.flags.beaten, w = d.toWorld(300, 500, -2600); __IW__.teleport(w.x, w.y, w.z, d.dir.x, 0, d.dir.z, 110); P.ammo = 5; P.rockets = 0; const t0 = M.time; IW.input.sim('land', true); let i = 0; for (; i < 60 && P.state !== 'rearm'; i++) { __IW__.step(60); if (P.state === 'autoland') IW.input.sim('land', false); } for (let j = 0; j < 8 && P.state === 'rearm'; j++) __IW__.step(60); const back = M.time - t0, full = P.ammo > 1000 && P.rockets === 6, wave = M.flags.wave; __IW__.step(30); const soon = M.flags.wave;
      M.flags.wave = 4; __IW__.kill(); for (let j = 0; j < 80 && M.flags.wave < 5; j++) { __IW__.step(60); IW.combat.torps.length = 0; __IW__.kill('w13'); } const js = U.byTag('w5').filter(e => e.kind === 'ejet'); for (const e of U.byTag('w5')) if (e.kind !== 'ejet') e.damage(1e6, P, 'bomb', e.pos); const c = cv.toWorld(0, 0, 1500); __IW__.teleport(c.x, 900, c.z, 0, 0, 1, 120); let s = 0; for (; s < 90 && M.flags.beaten !== 5; s++) __IW__.step(60); return { beat, back: Math.round(back), full, wave, soon, jets: js.length, s }; });
    ok(r.beat === 12 && r.full && r.wave <= 13 && r.soon === 13 && r.back < 30, 'between waves there is time to land and rearm, and the next comes when you are ready', r); ok(r.jets === 2 && r.s > 25 && r.s < 62, 'Wraiths you cannot catch leave within a minute, and the wave is over', r);
    // the end: the ship goes down
    r = await p.evaluate(async () => { __IW__.god(false); const M = IW.mission; M.flags.beaten = 7; M.flags.clean = 5; M.stats.kills = 21; IW.save.cp = null; IW.units.byTag('carrier')[0].damage(1e6, null, 'bomb', IW.units.byTag('carrier')[0].pos); __IW__.step(10); await new Promise(r => setTimeout(r, 2600)); const q = id => document.getElementById(id); return { at: IW.menus.cur, t: q('fTitle').textContent, why: q('fWhy').textContent, tip: q('fTip').checkVisibility(), score: q('fScore').textContent, best: q('fBest').textContent, rows: [...document.querySelectorAll('#fTally div')].map(e => +e.children[2].textContent.replace(/,/g, '')), cp: q('fCp').hidden && !IW.save.cp, save: JSON.stringify(IW.save.missions.scramble), last: IW.save.last, pick: IW.missions.pick().id }; });
    ok(r.at === 'failed' && r.t === 'Scramble: 7 waves beaten' && r.score === '6,850' && r.rows.join() === '3500,1250,2100' && r.tip && /^Your first on Regular/.test(r.best) && r.cp, 'it ends when the ship is lost, and says how far you got and what it was worth', r);
    ok(r.save === JSON.stringify({ wave: { 1: 7 }, score: { 1: 6850 } }) && r.last === 'atoll' && r.pick === 'longreach', 'the best wave and score are kept, and the story goes on where it was', r);
    // that screen on a phone, with each piece of advice it can show: the score, the advice and the buttons in view without a finger
    r = []; for (const [w, h] of [[844, 390], [667, 375], [390, 844]]) { await p.setViewportSize({ width: w, height: h }); for (const l of ['en', 'es']) r.push(...await p.evaluate(async ([l, at]) => { BackRoomLang.set(l); IW.menus.failed('The Resolute was sunk.'); const T = IW.debrief.TIPS, bad = [], S = document.querySelector('#failed .scroll'), R = document.getElementById('fRestart'), X = document.getElementById('fTipTx'); await new Promise(r => setTimeout(r, 60));
      for (const k of ['fighter', 'wraith', 'gunner', 'sea', 'fast', 'carrier']) { X.textContent = IW.t(T[k].scramble || T[k]['*']); const b = R.getBoundingClientRect(); if (S.scrollHeight > S.clientHeight + 1 || b.bottom > innerHeight || b.top < 0) bad.push([at, l, k, S.scrollHeight - S.clientHeight]); } return bad; }, [l, w + 'x' + h])); }
    ok(!r.length, 'on a phone the score, the advice and the buttons are all in view', r); await p.evaluate(() => BackRoomLang.set('en')); await p.setViewportSize({ width: 1366, height: 768 });
    // again, lost early; then given up after a better one
    const again = async (f, how) => { await p.evaluate(() => IW.app.retry(false)); await p.waitForFunction(() => IW.state() === 'play'); return p.evaluate(async ([f, how]) => { const M = IW.mission, w0 = M.flags.wave; Object.assign(M.flags, f); if (how === 'quit') { IW.app.pause(); IW.app.quit(); } else { IW.player.pos.y = 3000; IW.player.damage(1e6, null); for (let i = 0; i < 900 && !M.failed; i++) __IW__.step(1); await new Promise(r => setTimeout(r, 2600)); } return { w0, t: document.getElementById('fTitle').textContent, best: document.getElementById('fBest').textContent, save: JSON.stringify(IW.save.missions.scramble), at: IW.menus.cur }; }, [f, how]); };
    r = [await again({ beaten: 1 }), await again({ beaten: 9, clean: 9 }, 'quit')]; ok(r[0].w0 === 0 && r[0].t === 'Scramble: one wave beaten' && r[0].best === 'Best on Regular: 6,850' && r[0].save === JSON.stringify({ wave: { 1: 7 }, score: { 1: 6850 } }), 'Restart begins at the first wave, and a worse run changes nothing', r[0]);
    ok(r[1].save === JSON.stringify({ wave: { 1: 9 }, score: { 1: 6850 } }) && r[1].at === 'campaign' && (await row()).st.includes('Wave 9'), 'a run you give up counts too', r[1]);
    await p.evaluate(() => { IW.menus.show('campaign'); [...document.querySelectorAll('#missionList .ms')].pop().click(); }); ok(await p.evaluate(() => IW.menus.cur === 'briefing' && /wave 9, 6,850 points/.test(document.getElementById('bCrit').textContent) && document.getElementById('bCp').hidden), 'the briefing tells your best'); ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  /* every group on the flying screen (each touch control, each panel, the radar, the compass, the objectives, the radio line…) stays on
     the screen and off the others, with the longest words the game has, in both languages. What is drawn on the HUD's canvas is read
     by listening to its drawing calls; marks that belong to a place in the world (targets, the gun cross) are left out */
  async layout(b) {
    const fs = require('fs'), dir = __dirname + '/../js/', src = ['mission.js', ...fs.readdirSync(dir + 'missions').map(f => 'missions/' + f)].map(f => fs.readFileSync(dir + f, 'utf8')).join('\n');
    const says = [...src.matchAll(/M\.say\('(?:[^'\\]|\\.)*', '((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, '\''));
    const p = await open(b, { touch: true, vp: { width: 844, height: 390 } }); await start(p, 'dawnstrike');
    await p.evaluate(says => {
      const cv = document.getElementById('hudc'), g = cv.getContext('2d'), P = IW.player, M = IW.mission, U = IW.units, fr = window.LAY = { says };
      let rec = null; const f0 = g.fillText, r0 = g.fillRect, a0 = g.arc, c0 = g.rect, s0 = g.strokeRect;
      g.fillText = function (t, x, y) { if (rec) { const m = g.measureText(t); rec.txt.push({ t, x, y, b: [x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent, x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent] }); } return f0.apply(g, arguments); };
      g.fillRect = function (x, y, w, h) { if (rec) (w > 60 && h > 40 ? rec.panel : rec.small).push([x, y, x + w, y + h]); return r0.apply(g, arguments); };
      g.arc = function (x, y, r) { if (rec && r > 35) rec.radar = [x - r, y - r, x + r, y + r]; return a0.apply(g, arguments); };
      g.rect = function (x, y, w, h) { if (rec) rec.compass = [x, y, x + w, y + h]; return c0.apply(g, arguments); };
      g.strokeRect = function (x, y, w, h) { if (rec) rec.aid = [x, y, x + w, y + h]; return s0.apply(g, arguments); };
      const longest = L => L.map(s => [IW.t(s), s]).sort((a, b) => b[0].length - a[0].length)[0][1];
      const OBJ = { reef: [['Take off', 1], ['Destroy the fuel tanks', 0, '1/3'], ['Destroy the radar mast', 0], ['Silence the heavy flak', 0, '2/3'], ['Destroy the hangars', 0, '0/3', 1]], herons: [['Take off from Kestrel Field', 1], ['Join the Herons over the field', 1], ['Get the Herons to Tern Rock', 0, '4/4'], ['Sink the supply ship off Tern Rock', 0, 0, 1]] };
      // one flying screen with everything on it: what the game itself puts up in that state, a long radio line, a message, three feed lines
      fr.scene = (state, objs, turned) => {
        IW.touchUI.upright = true; if (!turned) IW.hud.reset(); const d = U.decks()[0], w = d.toWorld(0, 0, 0);
        P.state = 'fly'; P.grounded = state === 'deck'; P.gear = P.gearWant = 1; P.hp = 25; P.bombs = 0; P.rockets = 0; P.throttle = 0.3; P.speed = state === 'deck' ? 0 : 60; P.landed = false;
        if (state !== 'deck') { const q = d.toWorld(0, d.y + 60, -1200); P.pos.copy(q); P.vel.copy(d.dir).multiplyScalar(60); } else P.pos.copy(w).setY(d.y + 2);
        if (state === 'autoland') P.state = 'autoland'; if (state === 'gear' || state === 'trouble') P.pos.y = 400; if (state === 'trouble') P.gear = P.gearWant = 0; P.stalled = state === 'trouble';
        M.objs = OBJ[objs].map(([text, done, n, optional], i) => ({ id: 'o' + i, text, state: done ? 'done' : 'active', optional: !!optional, count: n ? () => n : null, marker: null })); if (state === 'approach') M.objs.push({ id: 'land', text: 'Land on the Resolute', state: 'active' });
        M.wards = [0, 1, 2, 3].map(i => ({ alive: true, hp: 1, maxHp: 1, name: 'Whistler ' + i })); M.wardTitle = 'Ferry flight'; M.alert = state === 'trouble' ? 'RADAR CEILING: GET DOWN' : null;
        if (!turned) { IW.hud.show(true); IW.hud.objectives(); IW.hud.say('Kestrel Field', longest(says)); IW.hud.toast(state === 'approach' ? 'Objective done' : 'Enemy aircraft too close to land'); document.head.insertAdjacentHTML('beforeend', '<style>*{animation:none!important;transition:none!important}</style>');
        for (let i = 0; i < 3; i++) IW.hud.feed(IW.t('{who} hit a {what}: finish it', { who: 'Brandt', what: IW.t(longest(['torpedo bomber', 'dive bomber'])) }).replace('{who}', 'Brandt').replace('{what}', 'torpedo bomber')); }
        const planes = U.planes, ships = U.ships; U.planes = []; U.ships = []; IW.time = 0.4; IW.hud.frame(0.001); rec = { txt: [], panel: [], small: [] }; IW.hud.frame(0.001); const R = rec; rec = null; U.planes = planes; U.ships = ships;
        // the groups
        const G = [], add = (n, b) => { if (b && b[2] > b[0]) G.push([n, b.map(v => +v.toFixed(1))]); }, inn = (b, x, y) => b && x >= b[0] - 1 && x <= b[2] + 1 && y >= b[1] - 1 && y <= b[3] + 1, dom = (n, e) => { if (e && e.checkVisibility({ checkOpacity: true })) { const r = e.getBoundingClientRect(); add(n, [r.left, r.top, r.right, r.bottom]); } }, bad = [], $ = id => document.getElementById(id);
        for (const id of ['tStick', 'tThr', 'tFire', 'tBomb', 'tRkt', 'tGear', 'tLand', 'tPause', 'sub', 'prompt', 'toast', 'objHead']) dom(id, $(id)); dom('THR', document.querySelector('#tThr span'));
        for (const e of $('objList').children) dom('objective: ' + e.textContent, e); for (const e of $('feed').children) dom('feed: ' + e.textContent, e);
        R.panel.forEach((q, i) => add(i ? 'weapons panel' : 'speed panel', q)); add('radar', R.radar); add('compass', R.compass); add('landing aid', R.aid);
        if (/approach|gear|trouble/.test(state)) { const x = innerWidth / 2, y = LAY.sight[innerWidth + 'x' + innerHeight]; add('gun sight', [x - 7, y - 7, x + 7, y + 7]); }      // (not on the deck or while the landing officer flies)
        for (const t of R.txt) { const q = R.panel.find(q => inn(q, t.x, t.y)); if (q) { if (t.b[0] < q[0] || t.b[2] > q[2] || t.b[3] > q[3] - 2) bad.push(t.t + ' sticks out of its panel or touches its edge'); for (const o of R.small) if (inn(q, o[0], o[1]) && Math.min(o[2], t.b[2]) > Math.max(o[0], t.b[0]) && Math.min(o[3], t.b[3]) - Math.max(o[1], t.b[1]) > -0.8) bad.push(t.t + ' touches the bar by it'); for (const o of R.txt) if (o !== t && inn(q, o.x, o.y) && Math.min(o.b[2], t.b[2]) - Math.max(o.b[0], t.b[0]) > 0.5 && Math.min(o.b[3], t.b[3]) - Math.max(o.b[1], t.b[1]) > 1 && o.t > t.t) bad.push(t.t + ' over ' + o.t); } else if (!inn(R.compass, t.x, t.y)) add('"' + t.t + '"', t.b); }
        for (const b of document.querySelectorAll('#touch .b')) { const r = document.createRange(); r.selectNodeContents(b); const w = r.getBoundingClientRect().width, W = b.getBoundingClientRect().width; if (w > W - 6) bad.push('"' + b.textContent + '" does not fit its button: ' + Math.round(w) + ' of ' + Math.round(W)); }
        for (const [n, q] of G) if (q[0] < -0.5 || q[1] < -0.5 || q[2] > innerWidth + 0.5 || q[3] > innerHeight + 0.5) bad.push(n + ' leaves the screen ' + q);
        for (let i = 0; i < G.length; i++) for (let j = 0; j < i; j++) { const a = G[i][1], c = G[j][1], x = Math.min(a[2], c[2]) - Math.max(a[0], c[0]), y = Math.min(a[3], c[3]) - Math.max(a[1], c[1]); if (x > 1 && y > 1) bad.push(G[j][0] + ' x ' + G[i][0] + ' (' + Math.round(x) + 'x' + Math.round(y) + ')'); }
        return { bad, n: G.length };
      };
      // where the gun sight rests in level flight at this size: really flown, until the camera has settled
      fr.sight = {}; fr.rest = async () => { __IW__.god(true); __IW__.teleport(2000, 700, 2000, 0, 0, 1, 110); for (let i = 0; i < 16; i++) { __IW__.step(15); await new Promise(r => setTimeout(r, 5)); } __IW__.render(); const v = P.render.clone().addScaledVector(P.fwd(), IW.TUNING.guns.converge).project(IW.world.camera); return fr.sight[innerWidth + 'x' + innerHeight] = Math.round((1 - v.y) / 2 * innerHeight); };
      // pulled up hard, the sight climbs over the words: every one it lies on is faint, and none is once it is clear of them
      fr.climb = async () => { __IW__.god(true); IW.hud.reset(); IW.hud.show(true); __IW__.teleport(2000, 700, 2000, 0, 0, 1, 150); const o = { over: 0, solid: 0, faint: 0 };
        for (let i = 0; i < 70; i++) { if (i % 30 === 0) { IW.hud.say('Kestrel Field', longest(says)); IW.hud.toast('Enemy aircraft too close to land'); } IW.input.throttle = 1; IW.input.stick.active = true; IW.input.stick.x = 0; IW.input.stick.y = i < 45 ? 1 : 0; __IW__.step(4); __IW__.render(); await new Promise(r => setTimeout(r, 4));
          const v = P.render.clone().addScaledVector(P.fwd(), IW.TUNING.guns.converge).project(IW.world.camera), x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; if (v.z > 1) continue;
          for (const id of ['sub', 'toast', 'prompt']) { const e = document.getElementById(id), q = e.getBoundingClientRect(); if (!e.checkVisibility({ checkOpacity: true })) continue; const f = e.hasAttribute('data-faint'); if (x > q.left && x < q.right && y > q.top && y < q.bottom) { o.over++; if (!f) o.solid++; } else if (f && (y < q.top - 40 || y > q.bottom + 40)) o.faint++; } }
        IW.input.stick.active = false; IW.input.stick.y = 0; return o; };
    }, says);
    for (const [w, h] of [[390, 844], [360, 740], [375, 667], [390, 664], [360, 640], [844, 390], [667, 375]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400); const y = await p.evaluate(() => LAY.rest()); ok(y > h * 0.35 && y < h * 0.6, w + 'x' + h + ': the gun sight in level flight is found', y); for (const lang of ['en', 'es']) {
      await p.evaluate(l => { IW.hud.resize(); if (window.BackRoomLang) BackRoomLang.set(l); }, lang); await p.waitForTimeout(100); const bad = []; let n = 0;
      for (const [s, o] of [['deck', 'reef'], ['approach', 'herons'], ['autoland', 'reef'], ['gear', 'herons'], ['trouble', 'reef']]) { const r = await p.evaluate(([s, o]) => LAY.scene(s, o), [s, o]); n += r.n; r.bad.forEach(x => bad.push(s + ': ' + x)); if (process.env.SHOT) { await p.evaluate(() => { document.body.classList.add('playing'); document.getElementById('portrait').hidden = true; }); await p.screenshot({ path: process.env.SHOT + '_' + w + '_' + lang + '_' + s + '.png' }); } }
      ok(!bad.length && n > 60, w + 'x' + h + ' ' + lang + ': nothing overlaps or leaves the screen', bad.length ? bad : n);
    } }
    for (const [w, h] of [[390, 844], [844, 390]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400); const r = await p.evaluate(() => LAY.scene('trouble', 'reef', true)); ok(!r.bad.length, 'turned to ' + w + 'x' + h + ' in flight: the same', r.bad); }
    await start(p, 'dawnstrike');
    for (const [w, h] of [[844, 390], [375, 667]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400); const r = await p.evaluate(() => { IW.hud.resize(); return LAY.climb(); }); ok(r.over > 3 && !r.solid && !r.faint, w + 'x' + h + ': in a hard climb the words the gun sight passes over go faint', r); }
    // the "turn your phone" card: over the flight, never over the pause screen, a menu or the results
    await p.setViewportSize({ width: 390, height: 844 }); await start(p, 'dawnstrike');
    const card = await p.evaluate(async () => { const o = {}, on = () => !document.getElementById('portrait').hidden, wait = () => new Promise(r => setTimeout(r, 60)); IW.touchUI.upright = false; __IW__.render(); o.flying = on(); IW.app.pause(); await wait(); o.pause = on(); IW.menus.show('settings'); o.settings = on(); IW.menus.show('pause'); IW.app.resume(); __IW__.render(); o.again = on(); await wait();
      IW.player.pos.y = -30; __IW__.step(2); IW.player.hp = 0; IW.emit('missionFailed', 'Hit the sea.'); await new Promise(r => setTimeout(r, 2600)); o.state = IW.state(); o.results = on(); IW.touchUI.upright = true; return o; });
    ok(card.flying && !card.pause && !card.settings && card.again && card.state === 'results' && !card.results, 'the "turn your phone" card is over the flight only', card);
    ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  /* EN | ES. words: every text a player can be shown has its Spanish in js/es.js: read out of the code (any text in the scripts that reads
     like words), out of the page and out of the game's own tables. shown: with the switch on ES, every screen, chart, HUD and
     message is drawn, and every word on it must be one the Spanish uses (or a name). fit: and nothing on a screen is cut off */
  async spanish(b) {
    const fs = require('fs'), vm = require('vm'), dir = __dirname + '/../', read = f => fs.readFileSync(dir + f, 'utf8'), load = f => { const d = {}, B = { add: o => Object.assign(d, o) }; vm.runInNewContext(f, { window: { BackRoomLang: B }, BackRoomLang: B }); return d; };
    const ES = Object.assign(load(read('js/es.js')), load(/BackRoomLang\.add\(\{.*?\}\)/.exec(read('index.html'))[0])), shared = {}; for (const m of read('../lang.js').matchAll(/'((?:[^'\\]|\\.)+)': '((?:[^'\\]|\\.)+)'/g)) shared[m[1]] = m[2];
    // the same in both: aircraft, ships, pilots, units, keys
    const SAME = ['WWII: Ironwing', 'WWII: Frontline', 'Resolute', 'Hadrun', 'Hale', 'Okoro', 'Brandt', 'Ruiz', 'Kestrel', 'Whistler', 'Wraith', 'Back Room', 'Language / Idioma', 'Esc', 'EN', 'ES', 'English', 'Español', 'km', 'km/h', 'Radar', 'DD', 'CA', 'CV', 'AO', 'II', 'NE', 'SE', 'NO', 'SO'];
    const norm = s => s.replace(/\s+/g, ' ').trim(), keys = Object.keys(Object.assign({}, shared, ES)), rx = k => new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\w+\}/g, '.+?') + '$');
    const pats = keys.filter(k => /\{/.test(k) && !/\w\{x\}$/.test(k) && k.replace(/\{\w+\}/g, '').replace(/[^A-Za-z]/g, '').length > 3).map(rx), known = v => { v = norm(v); return SAME.includes(v) || keys.includes(v) || pats.some(r => r.test(v)); };
    ok(Object.entries(ES).every(([k, v]) => (k.match(/\{\w+\}/g) || []).sort().join() === (v.match(/\{\w+\}/g) || []).sort().join()), 'every {part} of a text is in its Spanish too', Object.entries(ES).filter(([k, v]) => (k.match(/\{\w+\}/g) || []).sort().join() !== (v.match(/\{\w+\}/g) || []).sort().join()).map(e => e[0]));
    // words, in the scripts: anything in quotes that starts with a capital or has two words, and is not code
    const files = ['core', 'audio', 'flight', 'combat', 'units', 'mission', 'debrief', 'story', 'cine', 'films', 'hud', 'touch', 'menus', 'main', 'locker'].map(f => 'js/' + f + '.js').concat(fs.readdirSync(dir + 'js/missions').map(f => 'js/missions/' + f)), miss = []; let n = 0;
    const code = v => /[<>=#\[\]]|rgba?\(|"[A-Z]|px|::|^[\w:-]+:[\w:]*$|\.js$|^\/|\w\/\w+\/|^(uniform|varying) |^button,a$|^7 km$|^\s*use strict|^(\.|\()|^(Key|Arrow|Shift|Control|Digit|Mouse\d|Space$|Escape|Enter|YXZ|Error|Locker,)|^[a-z][\w-]*$|^[a-z]+( [a-z]+)?\s?$|^\s?[a-z]{1,8}$|^[A-Z]{1,2}$| could not start: |^ (km|medal)$/.test(v) && !keys.includes(v);
    for (const f of files) for (const m of read(f).matchAll(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|'((?:[^'\\\n]|\\.)*)'/g)) { if (m[1] == null) continue; const v = m[1].replace(/\\'/g, '\''); if (!/[A-Za-z]{2}/.test(v) || code(v)) continue; n++;
      // a piece that another is added to ('Stop raid ' + n) is looked for inside the texts instead
      if (!known(v) && !((/^[\s,./%]|\s$/.test(v) || /^(high|angels two)$/.test(v)) && keys.some(k => k.includes(v.trim())))) miss.push(f + ': ' + v); }
    ok(!miss.length && n > 700, 'every text in the scripts has Spanish', miss.length ? miss : n);
    // words, on the page itself: its text and what its labels say (single letters are keys)
    const ent = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', times: '\u00d7', larr: '\u2190', middot: '\u00b7' }, un = t => norm(t.replace(/&(\w+);/g, (m, e) => ent[e] || m).replace(/&#(\d+);/g, (m, e) => String.fromCharCode(e)));
    const page = read('index.html').replace(/<!--[\s\S]*?-->|<(script|style|title)[\s\S]*?<\/\1>/g, ''), said = [...page.matchAll(/>([^<]+)</g), ...page.matchAll(/(?:title|aria-label|placeholder|alt)="([^"]+)"/g)].map(m => un(m[1])).filter(t => /[A-Za-z]{2}/.test(t));
    ok(said.length > 90 && said.every(known), 'every text on the page has Spanish', said.every(known) ? said.length : said.filter(t => !known(t)));
    { const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.addInitScript(() => localStorage.setItem('lang:v1', 'es')); const q = await c.newPage(); await q.goto(BASE + '/e63334287a3deaa3/ironwing/', { waitUntil: 'load' }); await q.waitForTimeout(200);
      const t = norm(await q.evaluate(() => document.body.innerText)); ok(/Todavía no está disponible Este juego todavía se está haciendo\. Volver al Back Room/.test(t), 'the "Not available yet" page is Spanish too', t.slice(0, 160)); await c.close(); }
    const p = await open(b, { ls: { 'lang:v1': 'es' }, q: '&test&unlock&locker=1', vp: { width: 1366, height: 768 } }); await p.evaluate(() => __IW__.pauseLoop(true)); await p.waitForFunction(() => IW.locker);
    ok(await p.evaluate(() => window.BackRoomLang && BackRoomLang.get() === 'es' && IW.t('Take off') === 'Despega'), 'the page is in Spanish');
    // words, in the tables
    const table = await p.evaluate(() => { const L = []; for (const d of IW.missions.list.concat(IW.missions.byId.scramble)) L.push(d.title, d.kind, d.line, d.locked, ...d.briefing, ...d.medals.map(m => m.text)); L.push(IW.story.prologue.title, ...IW.story.prologue.text, ...Object.values(IW.story.chapters).flatMap(c => [c.before, c.after]), ...IW.DIFF_NAMES);
      for (const f of Object.values(IW.films)) for (const s of f.shots) { L.push(s.slug, ...(typeof s.cap === 'string' ? [s.cap] : (s.cap || []).map(c => c[1]))); if (s.chart) L.push(s.chart.kicker, s.chart.title, ...Object.values(s.chart.names || {}), s.chart.mark && s.chart.mark[2]); }
      for (const s of IW.locker.SLOTS) L.push(s.name, s.one, s.plain, s.say, s.seen); for (const l of IW.locker.LOOKS) L.push(l.name, l.say, l.earn && l.earn.how); return L.filter(Boolean); });
    ok(table.length > 300 && table.every(known), 'every mission, briefing, medal, film, story and Locker text has Spanish', table.filter(t => !known(t)));
    // shown: what stands on the screen now, on the page and on its canvases
    const vocab = new Set(), W = s => (norm(s).match(/[A-Za-zÀ-ÿ]{2,}/g) || []).map(w => w.toLowerCase()); for (const v of [...Object.values(ES), ...Object.values(shared), ...SAME]) W(v).forEach(w => vocab.add(w));
    await p.evaluate(() => { window.CV = new Set(); for (const f of ['fillText', 'strokeText']) { const o = CanvasRenderingContext2D.prototype[f]; CanvasRenderingContext2D.prototype[f] = function (t) { CV.add(String(t)); return o.apply(this, arguments); }; }
      const seen = e => e.checkVisibility({ checkVisibilityCSS: true });
      window.LOOK = () => { const out = [...CV], cut = []; CV.clear(); const w = document.createTreeWalker(document.getElementById('app'), 4); for (let n; (n = w.nextNode());) if (/\S/.test(n.data) && seen(n.parentElement)) out.push(n.data); document.querySelectorAll('#app [title],#app [aria-label]').forEach(e => { if (seen(e)) out.push(e.title, e.getAttribute('aria-label') || ''); });
        const S = document.querySelector('.screen:not([hidden])'); if (S) S.querySelectorAll('button,a,h1,h2,h3,p,label,select,li,span,b,.t,.l,.k').forEach(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (!r.width || !seen(e) || e.closest('svg,.logo')) return; if (r.left < -1 || r.right > innerWidth + 1) cut.push('off the side: ' + e.textContent.trim().slice(0, 40)); else if (c.display !== 'inline' && c.overflowX !== 'auto' && e.scrollWidth > e.clientWidth + 2 && e.clientWidth) cut.push('cut: ' + e.textContent.trim().slice(0, 40)); });
        return [out, cut]; }; });
    const wrong = [], cut = []; let looks = 0, es = true; const look = async at => { await p.waitForTimeout(30); const [t, c] = await p.evaluate(() => LOOK()); looks++; if (es) for (const s of new Set(t)) if (!SAME.includes(norm(s)) && W(s).some(w => !vocab.has(w))) wrong.push(at + ': ' + norm(s).slice(0, 90)); c.forEach(x => cut.push(at + ' ' + x)); };
    const say = f => p.evaluate(f), sizes = [[1366, 768], [844, 390], [390, 844], [667, 375], [360, 740]].flatMap(s => [[...s, 'en'], [...s, 'es']]);      // (in English only whether it fits)
    for (const [w, h, l] of sizes) { const at = w + 'x' + h + ' ' + l + ' '; es = l === 'es'; await p.setViewportSize({ width: w, height: h }); await p.evaluate(l => BackRoomLang.set(l), l);
      await say(() => { IW.save.missions = {}; IW.save.cp = null; IW.menus.show('gate'); }); await look(at + 'note'); await say(() => IW.menus.show('title')); await look(at + 'title'); await say(() => IW.menus.show('campaign')); await look(at + 'flight plan, new');
      await say(() => { IW.missions.list.forEach((d, i) => { IW.save.missions[d.id] = { done: true, medal: ['gold', 'silver', 'bronze', ''][i % 4], diff: i % 3 }; }); IW.menus.show('campaign'); }); await look(at + 'flight plan, all flown'); await say(() => IW.menus.show('title')); await look(at + 'title at the end'); await say(() => IW.menus.show('story')); await look(at + 'story');
      await say(() => { document.getElementById('stReset').click(); }); await look(at + 'reset'); await say(() => { IW.save.cp = { mission: 'thunderhead', diff: 1, idx: 1, data: {} }; IW.menus.show('title'); }); await look(at + 'title with a checkpoint');
      for (const s of ['settings', 'controls']) { await say('IW.menus.show("' + s + '")'); await look(at + s); }
      for (const id of await say(() => IW.missions.list.map(d => d.id))) { await say('IW.menus.briefing(IW.missions.byId["' + id + '"])'); await look(at + 'briefing ' + id); await say('IW.mission.def = IW.missions.byId["' + id + '"]; IW.menus.results({ medal: "gold", crit: IW.mission.def.medals.map((m, i) => ({ text: m.text, ok: !!i })), stats: { time: 432, kills: 3, sunk: 1, destroyed: 2, shots: 400, hits: 90, damage: 12, landedByHand: 1 } })'); await look(at + 'results ' + id); }
      for (const [n, was] of [[12, 0], [12, 4000], [1, 12000], [0, 12000]]) { await p.evaluate(([n, was]) => { const M = IW.mission; IW.save.missions.scramble = { wave: { [IW.save.diff]: 12 }, score: { [IW.save.diff]: 12000 } }; IW.menus.briefing(M.def = IW.missions.byId.scramble); M.score = IW.debrief.waves({ kills: n * 7 }, { beaten: n, clean: n >> 1 }); M.was = was; }, [n, was]); await look(at + 'briefing scramble'); await say(() => IW.menus.failed('The Resolute was sunk.')); await look(at + 'scramble over ' + n); }
      await say(() => { IW.menus.show('title'); }); await look(at + 'title with Scramble'); await say(() => { IW.menus.show('campaign'); }); await look(at + 'flight plan with Scramble'); await say(() => { IW.mission.def = IW.missions.byId.atoll; IW.mission.score = null; IW.menus.results({ medal: '', crit: [], opened: true, was: 9000, stats: { time: 432, kills: 3, sunk: 1, destroyed: 2, shots: 0, hits: 0, damage: 12, landedByHand: 1 } }); }); await look(at + 'results, Scramble opens');
      await say(() => { IW.menus.failed('Too fast for the deck.'); }); await look(at + 'failed'); await say(() => { document.getElementById('pauseObj').textContent = 'Stop raid 2 of 3'; IW.menus.show('pause'); }); await look(at + 'pause');
      for (const t of ['camo', 'decal', 'badge', 'smoke']) { await say('IW.locker.open("title"); IW.locker.loadShop().then(() => document.querySelector("#lkTabs [data-t=' + t + ']").click())'); await p.waitForTimeout(150); await look(at + 'Locker ' + t); for (const id of await say(() => [...document.querySelectorAll('#lkList .lk')].map(e => e.dataset.id))) { await say('document.querySelector("[data-id=' + id + ']").click()'); await look(at + 'Locker ' + id); } }
      await say(() => { IW.locker.close(); }); }
    // in the air: each mission as it starts, its chart, every message, every kill, the HUD in every state; upright on a phone, where the words have least room
    await p.setViewportSize({ width: 640, height: 400 });
    for (const id of await say(() => IW.missions.list.map(d => d.id))) { await say('IW.save.cp = null; __IW__.start("' + id + '", 0, { film: true })'); await p.waitForFunction(() => IW.state() === 'film'); for (let i = 0; i < 9 && await say(() => IW.state() === 'film' && !IW.cine.world()); i++) { await say(() => __IW__.film.render(1)); await look('chart ' + id); }
      await say(() => { for (let i = 0; i < 60 && IW.cine.on; i++) IW.cine.skip(); }); await p.waitForFunction(() => IW.state() === 'play'); await say(() => { __IW__.god(true); __IW__.step(20); IW.hud.frame(0.4); }); await look('start ' + id); }
    await start(p, 'scramble', 1); await say(() => { __IW__.god(true); __IW__.step(600); IW.hud.frame(0.4); }); await look('Scramble, wave 1'); await say(() => { __IW__.kill('w1'); __IW__.step(120); IW.hud.frame(0.4); IW.save.diff = 0; }); await look('Scramble, between waves');
    const toasts = files.flatMap(f => [...read(f).matchAll(/toast\(([^;]*)\)/g)].flatMap(m => [...m[1].matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(q => q[1]))).filter(t => /[a-z]{2}/i.test(t));
    for (const t of toasts) { await p.evaluate(t => IW.hud.toast(IW.t(t, { n: 50 })), t); await look('message'); }
    await say(() => { const names = ['raider', 'bomber', 'torpedo', 'dive', 'ejet', 'heron'], ships = ['destroyer', 'cruiser', 'carrier', 'tanker'], ground = ['aa', 'flak', 'fuel', 'radar', 'depot', 'barracks', 'tower', 'hangar', 'bunker', 'raft'], f = document.getElementById('feed'), all = [];
      const kill = (v, k) => { IW.emit('kill', v, k); all.push(f.firstChild.textContent, document.getElementById('subTx').textContent); }; for (const by of [{ isPlayer: true }, { tag: 'wing', name: 'Hale' }, null]) for (const team of ['red', 'blue']) { names.forEach(kind => kill({ kind, team, isPlane: true, name: 'Heron One' }, by)); ships.forEach(kind => kill({ kind, team, isShip: true }, by)); ground.forEach(kind => kill({ kind, team, isGround: true }, by)); }
      names.forEach(kind => [{ tag: 'wing', name: 'Hale' }, {}].forEach(by => { IW.emit('lame', { kind }, by); all.push(f.firstChild.textContent); })); IW.emit('kill', { kind: 'fighter', team: 'blue', tag: 'wing', name: 'Hale', isPlane: true }); all.push(f.firstChild.textContent, document.getElementById('subTx').textContent); all.forEach(t => CV.add(t)); }); await look('kills');
    // every line of the prompts, the panels, the landing aid and the warnings, with keys and by touch
    await say('__IW__.start("dawnstrike")'); await p.waitForFunction(() => IW.state() === 'play');
    for (const touch of [false, true]) for (const st of ['deck', 'rearm', 'autoland', 'wires', 'roll', 'gear', 'high', 'low', 'slope', 'trouble']) { await p.evaluate(([touch, st]) => { IW.touchUI.enable(touch); const P = IW.player, M = IW.mission, d = IW.units.decks()[0], dn = d.toWorld(0, d.y + 2 + 1200 * Math.tan(3.5 * IW.deg) + (st === 'high' ? 80 : st === 'low' ? -40 : 0), d.touchdown().z - 1200);
      P.state = st === 'rearm' || st === 'autoland' ? st : 'fly'; P.grounded = ['deck', 'wires', 'roll'].includes(st); P.throttle = 0.4; P.speed = st === 'wires' ? 40 : st === 'roll' ? 30 : st === 'deck' ? 0 : 60; P.landed = st === 'wires'; P.arrest = null; P.deck = d; P.hp = 20; P.gear = P.gearWant = st === 'trouble' ? 0 : st === 'high' ? 0.7 : 1; P.stalled = st === 'trouble'; P.vel.copy(d.dir).multiplyScalar(60); if (st === 'trouble') P.vel.y = -80; if (!P.grounded) P.pos.copy(dn); if (st === 'gear') { P.pos.y = 900; P.pos.x += 9000; }
      if (st === 'gear') M.objs = []; else M.objs = [{ id: 'land', text: 'Land on the Resolute', state: 'active', optional: true, count: () => '2 landed, 1 flying' }, { id: 'x', text: 'Sink the Hadrun', state: 'active', count: () => '40% afloat' }, { id: 'y', text: 'Stop attack 2 of 3', state: 'active', count: () => '3 bombers' }, { id: 'z', text: 'Get the Herons to Tern Rock', state: 'active', count: () => '3/4 flying' }, { id: 'w', text: 'Clear the fighters over the Hadrun', state: 'active', count: () => '3 left' }];
      M.wards = [{ alive: true, hp: 1, maxHp: 1, name: 'Heron Six' }, { arrived: true, alive: true, hp: 1, maxHp: 1, name: 'Ferry Two' }, { alive: false, name: 'Heron 7' }]; M.wardTitle = st === 'deck' ? null : 'Ferry flight'; M.alert = 'RADAR CEILING: GET DOWN'; IW.hud.killMark(); IW.time = 0.4; IW.hud.objectives(); IW.hud.frame(0.4); IW.hud.frame(0.4); }, [touch, st]); await look('HUD ' + st + (touch ? ', touch' : '')); }
    ok(!wrong.length && looks > 300, 'every word shown on ' + looks + ' screens and moments is Spanish', wrong.length ? [...new Set(wrong)].slice(0, 60) : undefined);
    ok(!cut.length, 'in both languages, at five sizes, nothing on a menu is cut off or off the side', cut.length ? [...new Set(cut)].slice(0, 40) : undefined);
    // and back: the switch in Settings turns a page over without a reload, exactly, and nothing translated is saved
    const back = await p.evaluate(async () => { const o = {}, wait = () => new Promise(r => setTimeout(r, 80)); IW.app.toMenu(); IW.save.cp = null; IW.save.missions = {}; IW.menus.show('settings'); await wait(); const B = document.querySelector('#settings [data-lang-toggle]'); o.at = B && B.offsetWidth > 0; const txt = id => document.getElementById(id).textContent.replace(/\s+/g, ' ').trim();
      B.querySelector('[data-l=en]').click(); await wait(); o.en = txt('settings').slice(0, 40); IW.menus.show('title'); await wait(); o.title = txt('title'); IW.menus.show('settings'); B.querySelector('[data-l=es]').click(); await wait(); IW.menus.show('title'); await wait(); o.es = txt('title'); o.t = [IW.t('Sink the Hadrun')]; IW.menus.show('settings'); B.querySelector('[data-l=en]').click(); await wait(); IW.menus.show('title'); await wait(); o.again = txt('title') === o.title; o.t.push(IW.t('Sink the Hadrun'), IW.t('Mission {n}', { n: 3 })); o.save = JSON.stringify(IW.save); return o; });
    ok(back.at && /^Settings/.test(back.en) && /Deploy/.test(back.title) && /Despegar/.test(back.es) && back.again && back.t.join() === 'Hunde el Hadrun,Sink the Hadrun,Mission 3', 'EN | ES in Settings turns the page over and back', back.t);
    // changed from the pause screen: the radio line that is up and the objectives change with it
    await start(p, 'dawnstrike'); const air = await p.evaluate(async () => { const wait = () => new Promise(r => setTimeout(r, 80)), txt = id => document.getElementById(id).textContent, o = [], line = 'On target. Bring her home, gear and hook down. Hold L if you want the landing officer to bring you in.'; IW.touchUI.enable(false); IW.hud.say('Instructor', line); IW.app.pause(); IW.menus.show('settings'); const B = document.querySelector('#settings [data-lang-toggle]'); for (const l of ['es', 'en']) { B.querySelector('[data-l=' + l + ']').click(); await wait(); o.push(txt('subTx') === (l === 'es' ? IW.t(line) : line) && (l === 'en' || IW.t(line) !== line), txt('objList').slice(0, 7)); } return o; });
    ok(air[0] && air[1] === 'Despega' && air[2] && air[3] === 'Take of', 'and so do the radio line and the objectives, in the middle of a flight', air);
    ok(!/[áéíóúñ¡¿]/.test(back.save), 'nothing translated is saved'); ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  /* playing by touch, nobody is told to press a key: every line in the scripts that names one has its touch wording (IW.byTouch) or is
     only shown with keys, and on a phone, in both languages, every menu, order, radio line, message and prompt is read for one */
  async touch(b) {
    const fs = require('fs'), dir = __dirname + '/../', read = f => fs.readFileSync(dir + f, 'utf8'), files = ['core', 'audio', 'flight', 'combat', 'units', 'mission', 'debrief', 'story', 'cine', 'films', 'hud', 'touch', 'menus', 'main', 'locker'].map(f => 'js/' + f + '.js').concat(fs.readdirSync(dir + 'js/missions').map(f => 'js/missions/' + f));
    const KEY = /\([A-Z]\)|\((?:Esc|Space|Tab)|\b(?:[Hh]old|[Pp]ress|[Tt]ap|with|or|[Mm]antén|[Pp]ulsa|con) (?:[B-Z]|Space|Esc|Espacio)(?![\w'áéíóú])|\b(?:[Rr]ight )?[Cc]lick|[Cc]lic\b|\b[Mm]ouse\b|\b[Rr]atón\b|[Aa]rrow keys|\b[Ff]lechas\b|[Kk]eyboard|[Tt]eclado|\bEsc\b/;
    const lines = files.flatMap(f => read(f).split('\n').map((l, i) => [f + ':' + (i + 1), l.replace(/\/\/ .*|\/\*.*?\*\//g, '')])), missed = [], touch = []; let named = 0;
    for (const [at, l] of lines) { const by = [...l.matchAll(/IW\.byTouch\('((?:[^'\\]|\\.)*)'/g)].map(m => m[1]); for (const m of l.matchAll(/'((?:[^'\\]|\\.)*)'/g)) if (/[a-z] [a-z]|\([A-Z]\)/.test(m[1]) && KEY.test(m[1]) && !/[<>{}]|createElement/.test(m[1])) { named++; if (!by.includes(m[1]) && !/[tT]ouch \?/.test(l)) missed.push(at + ' ' + m[1]); } }
    ok(!missed.length && named >= 6, 'every line that names a key has its touch wording', missed.length ? missed : named);
    const p = await open(b, { touch: true, vp: { width: 844, height: 390 } }), say = (f, a) => p.evaluate(f, a); await start(p, 'dawnstrike');
    const says = files.flatMap(f => [...read(f).matchAll(/(?:M\.say\('(?:[^'\\]|\\.)*', |IW\.byTouch\()'((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, '\'')));
    await say(() => { window.CV = new Set(); const o = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t) { CV.add(String(t)); return o.apply(this, arguments); };
      window.LOOK = () => { const out = [...CV], w = document.createTreeWalker(document.getElementById('app'), 4); CV.clear(); for (let n; (n = w.nextNode());) if (/\S/.test(n.data) && n.parentElement.checkVisibility({ checkVisibilityCSS: true })) out.push((n.parentElement.closest('kbd') ? 'a key: ' : '') + n.data.replace(/\s+/g, ' ').trim()); return out; }; });
    const wrong = []; let n = 0; const look = async at => { await p.waitForTimeout(20); for (const t of await say(() => LOOK())) { n++; if (KEY.test(t) || /^a key: /.test(t)) wrong.push(at + ': ' + t.slice(0, 90)); } };
    for (const l of ['en', 'es']) {
      await say(l => window.BackRoomLang && BackRoomLang.set(l), l); await say(() => { IW.touchUI.enable(true); IW.app.toMenu(); });
      for (const s of ['title', 'campaign', 'story', 'settings', 'controls', 'pause']) { await say(s => IW.menus.show(s), s); await look(l + ' ' + s); if (s === 'controls') { const b = await say(() => [...document.querySelectorAll('#controls .ot b')].map(e => e.textContent).concat(' ', [...document.querySelectorAll('#touch .b, #tThr span')].map(e => e.textContent.trim())).join('|')); const [has, all] = b.split('| |'); ok(all && all.split('|').every(t => !t || has.split('|').includes(t)), l + ': Controls lists every button on the screen by its name', b); } }
      for (const id of await say(() => Object.keys(IW.missions.byId))) { await say(id => IW.menus.briefing(IW.missions.byId[id]), id); await look(l + ' orders ' + id); }
      await start(p, 'dawnstrike'); for (const t of says) { await say(t => IW.hud.say('Deck', t), t); await look(l + ' radio'); }
      for (const t of ['Ready to launch: full throttle (W)', 'You have control']) { await say(t => IW.hud.toast(t), t); await look(l + ' message'); }
      for (const st of ['deck', 'rearm', 'autoland', 'wires', 'roll', 'gear', 'land']) { await say(st => { const P = IW.player, M = IW.mission, d = IW.units.decks()[0]; P.state = st === 'rearm' || st === 'autoland' ? st : 'fly'; P.grounded = ['deck', 'wires', 'roll'].includes(st); P.throttle = 0.4; P.speed = st === 'wires' ? 40 : st === 'roll' ? 30 : st === 'deck' ? 0 : 60; P.landed = st === 'wires'; P.arrest = null; P.deck = d; P.gear = P.gearWant = 1; P.vel.copy(d.dir).multiplyScalar(60); if (!P.grounded) P.pos.copy(d.toWorld(0, d.y + 70, d.touchdown().z - 1200)); if (st === 'gear') { P.pos.y = 900; P.pos.x += 9000; }
        M.objs = st === 'gear' ? [] : [{ id: 'land', text: 'Land on the Resolute', state: 'active' }]; const pl = IW.units.planes; IW.units.planes = pl.filter(e => e.team === 'blue'); IW.hud.frame(0.01); IW.units.planes = pl; }, st); await look(l + ' prompt ' + st); }
      // the school's orders name buttons that are there, under the names they have
      const names = await say(l => { const T = IW.t, B = ['Fire', 'Bomb', 'Gear', 'Land'].map(t => T(t)); return ['Fire. ', 'Tap Bomb ', 'tap Gear', 'hold Land'].map((t, i) => IW.missions.byId.school.briefing.map(x => T(IW.words(x))).join(' ').includes(l === 'es' ? B[i] : t.trim())); }, l);
      ok(names.every(Boolean), l + ': Flight School\'s orders name Fire, Bomb, Gear and Land', names);
    }
    ok(!wrong.length && n > 1500, 'no key is named on a phone', wrong.length ? [...new Set(wrong)].slice(0, 30) : n);
    await say(() => { BackRoomLang.set('en'); IW.touchUI.enable(false); IW.menus.briefing(IW.missions.byId.school); }); const keys = await say(() => document.getElementById('bText').innerText); await say(() => IW.menus.show('controls'));
    ok(/hold L and/.test(keys) && await say(() => document.querySelectorAll('#controls kbd').length === [...document.querySelectorAll('#controls kbd')].filter(e => e.checkVisibility()).length && !document.querySelector('#controls .ot').checkVisibility()), 'with keys and a mouse the keys are named as before'); ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  /* what stands on the ground is there to be seen from the height you attack from: past 700 m each thing is drawn from one simple copy,
     which must be as big as the thing itself, and from 1,000 m each kind changes the picture; the guns also stand on trodden ground */
  async ground(b) {
    const p = await open(b); await start(p, 'reefraid');
    const size = await p.evaluate(() => { const o = {}, all = IW.units.structures; for (const t of all) for (const part of ['live', 'dead']) { const g = t.art.far && t.art.far[part].geometry; if (!g) continue; g.computeBoundingBox(); const q = g.boundingBox.getSize(new THREE.Vector3()); o[t.kind + ' ' + part] = +(Math.min(q.x / t.hx, q.z / t.hz) / 2).toFixed(2); } return o; });
    ok(Object.keys(size).length >= 16 && Object.values(size).every(v => v > 0.6 && v < 4), 'the far copy of everything on the ground is as big as the thing', size);
    const seen = await p.evaluate(async () => { const W = IW.world, cam = W.camera, v = document.getElementById('view'), c = document.createElement('canvas'), out = {}; AutoRes.off(); c.width = v.width; c.height = v.height; const g = c.getContext('2d', { willReadFrequently: true }); if (IW.player.model) IW.player.model.visible = false;
      const grab = () => { W.frame(0, cam.position); W.draw(0); g.drawImage(v, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; }, diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) n++; return n; };
      for (const kind of ['fuel', 'radar', 'flak', 'hangar', 'aa', 'tower', 'barracks', 'bunker', 'depot']) { const t = IW.units.structures.find(s => s.kind === kind && s.team === 'red'); if (!t) continue; let best = 0, worn = 0;
        for (const be of [0.3, 3.44]) { cam.up.set(0, 1, 0); cam.position.set(t.pos.x - Math.sin(be) * 950, t.pos.y + 300, t.pos.z - Math.cos(be) * 950); cam.lookAt(t.pos.x, t.pos.y, t.pos.z); cam.fov = 26; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); IW.art.structLod(t.art, t.pos.distanceTo(cam.position), true);
          const a = grab(); t.model.visible = false; const e = grab(); t.model.visible = true; best = Math.max(best, diff(a, e)); const I = W.islands.find(i => i.U && i.U.uWornP && i.U.uWornP.value.z > 0); if (I && /aa|flak/.test(kind)) { const q = I.U.uWornP.value.clone(); I.U.uWornP.value.set(0, 0, 0, 0); worn = Math.max(worn, diff(a, grab())); I.U.uWornP.value.copy(q); } await new Promise(r => setTimeout(r, 30)); }
        out[kind] = best; if (/aa|flak/.test(kind)) out[kind + ' ground'] = worn; } return out; });
    ok(Object.keys(seen).length >= 9 && Object.values(seen).every(v => v >= 3), 'from 1,000 m each of them is in the picture (dots that change when it goes)', seen); ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  /* the trips home to rearm on the strike missions: the way back out is cut, and only to a fair place; Fire on Kalder Reef keeps
     every fuel tank, and a checkpoint saved before it did still opens where it was */
  async trips(b) {
    const p = await open(b, { touch: true, vp: { width: 480, height: 300 } });
    // land by auto-land from 4 km behind the ship and carry on until you are flying again (or stand on the deck, ready to launch)
    const trip = o => p.evaluate(async o => { __IW__.god(true); const P = IW.player, U = IW.units, M = IW.mission, d = U.decks()[0], T0 = M.time;
      if (P.grounded) { __IW__.teleport(P.pos.x, 600, P.pos.z, d.dir.x, 0, d.dir.z, 130); __IW__.step(90); }
      const one = async () => { for (const e of U.planes) if (e.team === 'red' && e.pos.distanceTo(P.pos) < 9000 && e.pos.distanceTo(d.toWorld(0, 0, 0)) < 5000) e.gone = true; const w = d.toWorld(0, 500, -4000); __IW__.teleport(w.x, w.y, w.z, d.dir.x, 0, d.dir.z, 120); P.ammo = P.bombs = P.rockets = 0; P.hp = 40; __IW__.step(3); const a = M.time; IW.input.sim('land', true); for (let i = 0; i < 90 && P.state !== 'autoland'; i++) __IW__.step(1); IW.input.sim('land', false); for (let i = 0; i < 4000 && P.state !== 'rearm'; i++) __IW__.step(1); return +(M.time - a).toFixed(1); };
      const first = await one(); if (o.twice) { for (let i = 0; i < 600 && P.state !== 'fly'; i++) __IW__.step(1); }
      const second = o.twice ? await one() : 0, tm = M.time, tgt = () => { const q = M.objs.find(o => o.state === 'active' && !o.optional && o.marker), m = q && [].concat(q.marker()); return m && m.length ? Math.round(Math.min(...m.map(e => Math.hypot((e.pos || e).x - P.pos.x, (e.pos || e).z - P.pos.z)))) : null; };
      if (o.ring) { const m = [].concat(M.objs.find(o => o.state === 'active' && !o.optional && o.marker).marker())[0].pos; for (let i = 0; i < 12; i++) for (const r of [4500, 5900]) { const a = i / 12 * Math.PI * 2; const e = U.spawnPlane({ kind: 'raider', role: 'drone', team: 'red', tag: 'ring', pos: new THREE.Vector3(m.x + Math.sin(a) * r, 800, m.z + Math.cos(a) * r), dir: new THREE.Vector3(0, 0, 1) }); e.role = 'fighter'; e.think = () => [e.dir, 60]; } }
      for (let i = 0; i < 600 && P.state !== 'fly'; i++) __IW__.step(1);
      const near = L => Math.round(Math.min(99999, ...L.map(e => e.pos.distanceTo(P.pos)))), r = { first, second, deck: +(M.time - tm).toFixed(1), air: !P.grounded, tgt: tgt(), foe: near(U.planes.filter(e => e.alive && e.team === 'red' && !e.isPlayer && !e.lame)), guns: near(U.ships.concat(U.structures).filter(e => e.alive && e.team === 'red' && (e.isShip || e.kind === 'flak'))), wing: near(U.byTag('wing').filter(w => w.alive)), full: P.hp > 99 && P.ammo > 1000 && P.bombs === P.loadout.bombs && P.rockets === P.loadout.rockets, h: Math.round(P.pos.y), thr: P.throttle, bar: IW.input.throttle, fade: +document.getElementById('fade').style.opacity };
      if (r.air) { __IW__.step(60); r.after = Math.round(P.speed); let i = 0; for (; i < 60 && tgt() > 2800; i++) { const m = [].concat(M.objs.find(o => o.state === 'active' && !o.optional && o.marker).marker()).map(e => e.pos || e).sort((a, b) => a.distanceTo(P.pos) - b.distanceTo(P.pos))[0]; IW.input.stick.active = true; IW.input.throttle = 1; const l = m.clone().setY(P.pos.y).sub(P.pos).normalize().applyQuaternion(P.q.clone().invert()); IW.input.stick.x = Math.max(-1, Math.min(1, (-l.x * 3 - P.bank()) * 1.4)); IW.input.stick.y = Math.max(-0.5, Math.min(0.8, l.y * 4)); __IW__.step(60); } IW.input.stick.x = IW.input.stick.y = 0; IW.input.stick.active = false; r.secs = i + 1; }
      return r; }, o || {});
    for (const id of ['dawnstrike', 'reefraid', 'blackwater', 'lastlight']) { await start(p, id, 1);
      let r = await trip({ twice: true }); ok(r.air && r.full && r.fade === 0 && r.tgt >= 4000 && r.tgt < 6500 && r.foe > 2300 && r.guns > 4100 && r.wing < 200 && r.h > 300 && r.h < 600 && r.thr > 0.5 && Math.abs(r.bar - r.thr) < 0.1 && r.after > 90, id + ': rearmed, you are back in the air short of the target, your wingmen with you, nothing on you', r);
      ok(r.first > r.second + 4 && r.deck <= 5 && r.secs <= 30, id + ': the second landing is shorter, and the fight is less than 40 s from the wires', r);
    }
    await start(p, 'dawnstrike', 1); let r = await trip({ ring: true }); ok(!r.air && r.full, 'with fighters all round the target you launch from the deck instead', r);
    await start(p, 'fleetshield', 1); r = await trip(); ok(!r.air && r.full, 'where you defend the ship you launch from it as ever', r);
    // Kalder Reef, a tank at a time
    const at = () => p.evaluate(() => ({ cp: IW.mission.cp, objs: IW.mission.objs.map(o => o.id + ':' + o.state).join(' '), left: ['fuel', 'radar', 'flak'].map(t => IW.units.byTag(t).filter(e => e.alive).length).join(), air: !IW.player.grounded, menu: (IW.menus.show('title'), document.getElementById('tNowL').textContent) }));
    const burn = tag => p.evaluate(tag => { const e = IW.units.byTag(tag).find(e => e.alive); e.damage(1e6, IW.player, 'bomb', e.pos); __IW__.step(4); return IW.save.cp && JSON.parse(JSON.stringify(IW.save.cp)); }, tag);
    await start(p, 'reefraid', 1); await p.evaluate(() => { __IW__.god(true); const w = IW.player.pos; __IW__.teleport(w.x, 700, w.z, 0, 0, 1, 130); __IW__.step(10); }); const saves = []; for (const t of ['fuel', 'fuel', 'radar', 'flak', 'flak', 'flak']) { const c = await burn(t); saves.push(c && c.idx); if (saves.length === 1) saves.first = c; if (saves.length === 3) saves.radar = c; }
    ok(saves.join() === '0.6,1,1.5,1.5,1.5,2', 'Kalder Reef: every tank is kept, then the radar or the flak, then all', saves);
    const back = async (cp, want) => { await p.evaluate(cp => { IW.app.toMenu(); IW.save.cp = cp; IW.menus.show('title'); }, cp); await p.evaluate(() => IW.app.continueGame()); await p.waitForFunction(() => IW.state() === 'play'); await p.evaluate(() => __IW__.step(5)); const g = await at(); ok(g.cp === cp.idx && g.left === want.left && want.objs.test(g.objs) && g.air && g.menu === want.menu, want.what, g); };
    await back(saves.first, { left: '1,1,3', objs: /fuel:active radar:active flak:active/, menu: 'Checkpoint 1 is saved.', what: 'Continue after one tank: one is left' }); await back(saves.radar, { left: '0,0,3', objs: /fuel:done radar:done flak:active/, menu: 'Checkpoint 2 is saved.', what: 'Continue with the radar down: the flak is left' });
    const old = (idx, dead) => ({ mission: 'reefraid', diff: 1, idx, data: { flags: { second: 1 }, time: 700, stats: { time: 0, kills: 2, killsBy: {}, shots: 300, hits: 40, damage: 80, bombs: 4, bombHits: 0, rockets: 6, rocketHits: 2, landedByHand: 0, autolands: 2, wingLost: 0, sunk: 0, destroyed: 3 }, dead } });      // as the game wrote them before
    await back(old(1, ['f1', 'f2', 'f3', 'k2']), { left: '0,1,2', objs: /fuel:done radar:active flak:active/, menu: 'Checkpoint 1 is saved.', what: 'an older checkpoint 1 opens where it was: the fuel gone, the radar and two guns left' });
    await back(old(0.3, ['f3']), { left: '2,1,3', objs: /fuel:active radar:active flak:active/, menu: 'Checkpoint 1 is saved.', what: 'one kept when there were three tanks, with the third burnt: both are still to do' });
    await back(old(2, ['f1', 'f2', 'f3', 'r1', 'k1', 'k2', 'k3']), { left: '0,0,0', objs: /land:active/, menu: 'Checkpoint 2 is saved.', what: 'an older checkpoint 2: only the way home is left' });
    // the time medals: the words and the clock agree, the shortened missions ask for the shorter time, and a medal once won is kept
    const m = await p.evaluate(() => { const o = { bad: [], min: {} }; for (const d of IW.missions.list) for (const g of d.medals) { const t = (g.text.match(/under (\d+) minutes/) || [])[1]; if (!t) continue; o.min[d.id] = +t; if (!g.ok({ time: t * 60 - 1 }) || g.ok({ time: t * 60 })) o.bad.push(d.id); }
      IW.save.missions.dawnstrike = { done: true, medal: 'gold', best: 800, diff: 1 }; return o; });
    await start(p, 'dawnstrike'); m.kept = await p.evaluate(() => { IW.mission.time = 5000; IW.mission.complete(); return IW.save.missions.dawnstrike; });
    ok(!m.bad.length && m.min.dawnstrike === 11 && m.min.blackwater === 9 && m.min.lastlight === 9 && m.min.reefraid === 12 && m.kept.medal === 'gold' && m.kept.best === 800, 'the time medals ask for what they say; gold won under the older times is kept', m);
    ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async low(b) {
    const beside = p => p.evaluate(() => { const c = IW.units.byTag('carrier')[0], a = c.toWorld(230, 55, -190), f = c.toWorld(150, 40, 200).sub(a).normalize(); __IW__.god(true); __IW__.teleport(a.x, a.y, a.z, f.x, f.y, f.z, 110); __IW__.step(3); for (let i = 0; i < 3; i++) __IW__.render();
      const hull = () => { let n = 0; c.art.root.getObjectByName('carrier_hull').traverse(o => { if (o.isMesh && o.visible) n += o.geometry.index.count / 3; }); return n; }, at = hull(), tris = __IW__.info().tris;
      IW.art.shipLod(c.art, 130); const near = hull(); IW.art.shipLod(c.art, 900); return { tris, near, at, far: hull(), wide: c.art.lod.far }; });
    const p = await open(b), c = await b.newContext({ viewport: { width: 480, height: 300 } }); await c.addInitScript(() => { localStorage.setItem('ironwing:preview', '1'); localStorage.setItem('ironwing:terms', '1'); });
    await p.waitForFunction(() => IW.art.all); const l = await p.evaluate(() => IW.art.lite); ok(l.pieces > 100 && l.used === l.pieces && !l.stale.length, 'every light copy fits its model (if not: tools/vehicles/lite.mjs)', l);
    await start(p, 'dawnstrike'); const r = await beside(p); ok(r.tris < 80000, 'beside the carrier: under 80,000 triangles', r); ok(r.near > r.at && r.at > r.far && !r.wide, 'the nearer she is, the finer', r); ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
    // the file missing, and the ground's models held back
    const q = await c.newPage(), maps = []; q.setDefaultTimeout(240000); q.on('request', r => { const m = /(\w+-maps)\.bin/.exec(r.url()); if (m) maps.push(m[1]); }); const errs = []; let go; const held = new Promise(res => { go = res; }); q.on('pageerror', e => errs.push(String(e)));
    await q.route('**/assets/lite.gz', x => x.fulfill({ status: 404, body: '' })); await q.route('**/assets/ground.glb', async x => { await held; x.continue(); });
    await q.goto(BASE + '/e63334287a3deaa3/ironwing/?q=0&noclouds&test&unlock'); await q.waitForFunction(() => window.IW && IW.state && IW.state() === 'menu'); ok(await q.evaluate(() => !IW.art.all && !IW.art.T.fuel), 'the menu is up before the ground models are in');
    await q.evaluate(() => { __IW__.pauseLoop(true); __IW__.start('dawnstrike', 0); }); await q.waitForTimeout(1500); ok(await q.evaluate(() => IW.state()) === 'loading', 'a mission waits for them'); go(); await q.waitForFunction(() => IW.state() === 'play');
    const f = await beside(q); ok(await q.evaluate(() => !!IW.art.T.fuel) && f.tris > 100000 && f.near === f.far, 'without the file: the full models', f); // the normal and ORM pictures: a file of their own, fetched by Medium and High only
    const got = () => q.evaluate(async () => { await IW.art.loadRest(); const o = { n: 0, bare: [] }; for (const k in IW.art.T) IW.art.T[k].traverse(e => { const m = e.material; if (!m || !/^tex_/.test(m.name)) return; o.n++; if (!m.map || !m.normalMap || !m.roughnessMap || !m.metalnessMap || !m.aoMap) o.bare.push(m.name); }); return o; });
    const L = await got(), none = maps.length; ok(!none && L.n > 20 && L.bare.length === L.n, 'Low never fetches the pictures it does not draw', maps); await q.unroute('**/assets/ground.glb');
    await q.goto(BASE + '/e63334287a3deaa3/ironwing/?q=1&noclouds&test&unlock'); await q.waitForFunction(() => window.IW && IW.state && IW.state() === 'menu'); const M = await got(); ok(maps.sort().join() === 'aircraft-maps,campaign-maps,ground-maps,ships-maps' && M.n === L.n && !M.bare.length, 'Medium has every one of them', [maps, M]);
    ok(!errs.length, 'no errors', errs); await c.close();
  },
  async music(b) {
    const p = await open(b, { q: '&test&unlock&cine' }), now = async (ms = 700) => { const n = await p.evaluate(() => IW.music.booked); await p.waitForTimeout(ms); return p.evaluate(n => [IW.music.scene, IW.music.booked > n], n); }, seen = {};
    seen.before = [...await now(1500), await p.evaluate(() => !!IW.audio.ctx)]; ok(seen.before.join() === ',false,false', 'nothing before the first tap', seen.before);
    await p.mouse.click(470, 6); await p.waitForFunction(() => IW.audio.ctx && IW.audio.ctx.state === 'running'); seen.menu = await now();
    await p.evaluate(() => IW.menus.show('settings')); const set = (id, v) => p.evaluate(([id, v]) => { const e = document.getElementById(id); if (e.type === 'checkbox') { e.checked = v; e.onchange({ target: e }); } else { e.value = v; e.oninput({ target: e }); } }, [id, v]);
    for (const [id, off, on] of [['sMusic', 0, 0.5], ['sVol', 0, 0.8], ['sMute', true, false]]) { await set(id, off); await p.waitForTimeout(150); const a = await now(); await set(id, on); const c = await now(); ok(a.join() === ',false' && c.join() === 'menu,true', id + ' at nothing: no music is played, nor worked out; back on, it plays', [a, c]); }
    await p.evaluate(() => { __IW__.god(true); IW.app.start('school', 0); }); await p.waitForFunction(() => IW.state() === 'film'); seen.film = await now(); await p.keyboard.press('Space'); await p.keyboard.press('Space'); await p.waitForFunction(() => IW.state() === 'play'); await p.waitForTimeout(150);
    seen.fight = await now(); await p.evaluate(() => IW.mission.obj('land', 'Land on the Resolute', { marker: null })); seen.home = await now(); await p.evaluate(() => IW.app.pause()); await p.waitForTimeout(150); seen.paused = await now(); await p.evaluate(() => IW.app.resume()); seen.resumed = await now();
    await p.evaluate(() => IW.mission.fail('Test.')); await p.waitForFunction(() => IW.state() === 'results'); seen.lost = await now(); ok(JSON.stringify([seen.menu, seen.film, seen.fight, seen.home, seen.paused, seen.resumed, seen.lost]) === JSON.stringify([['menu', true], ['film', true], [null, false], ['home', true], [null, false], ['home', true], ['lost', true]]), 'menus, films and the way home; never the fight, never paused', seen);
    await p.evaluate(() => __IW__.pauseLoop(true)); const loud = await p.evaluate(async () => { const M = IW.music, o = {}; for (const k in M.SCENES) { const S = M.SCENES[k], c = new OfflineAudioContext(1, 24000 * 24, 24000), v = c.createGain(); v.gain.value = M.vol() * IW.S.vol; v.connect(c.destination); const B = M.Band(c, v); B.lay.forEach((g, i) => { g.gain.value = S.mix[i]; }); for (let n = 0; n * M.EIGHTH < 23; n++) B.step(S.song, n + (S.bar + 4) * 8, n * M.EIGHTH, S.mix);
      const d = (await c.startRendering()).getChannelData(0); let e = 0, pk = 0; for (let i = 48000; i < 24000 * 22; i++) { e += d[i] * d[i]; pk = Math.max(pk, Math.abs(d[i])); } o[k] = [+(10 * Math.log10(e / 480000)).toFixed(1), +pk.toFixed(3)]; } return o; });
    ok(Object.values(loud).every(([db, pk]) => db > -40 && db < -26 && pk < 0.2), 'quiet: between -40 and -26 dB on average, no peak over 0.2', loud); ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async laptop(b) {
    const p = await open(b, { vp: { width: 1366, height: 768 } }); await start(p, 'dawnstrike');
    // out at sea, with everything on the screen that can be: what is written, how large, and where
    const far = d => p.evaluate(d => { const c = IW.units.decks()[0].toWorld(0, 0, 0); __IW__.god(true); __IW__.teleport(c.x, 1240, c.z - d, 0, 0, -1, 160); __IW__.step(70); return IW.mission.far; }, d);
    const read = () => p.evaluate(() => { const g = document.getElementById('hudc').getContext('2d'), P = IW.player, U = IW.units, M = IW.mission, f = g.fillText, T = [], keep = [U.planes, U.ships, M.objs]; P.throttle = 1; P.gear = P.flaps = 1; M.wards = [0, 1, 2, 3].map(i => ({ alive: i !== 1, arrived: i === 2, hp: 1, maxHp: 1, name: ['Whistler 1', 'Heron Seven', 'Heron Four', 'Ferry One'][i] })); M.wardTitle = 'Ferry flight'; U.planes = []; U.ships = []; M.objs = [];
      g.fillText = function (t, x, y) { const m = g.measureText(t); T.push([t, parseFloat(g.font.split(' ')[1]), x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent, x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent]); return f.apply(g, arguments); }; IW.hud.frame(0.001); delete g.fillText; [U.planes, U.ships, M.objs] = keep; M.wards = [];
      const over = []; T.forEach((a, i) => T.slice(i + 1).forEach(c => { if (Math.min(a[4], c[4]) - Math.max(a[2], c[2]) > -2 && Math.min(a[5], c[5]) - Math.max(a[3], c[3]) > 1) over.push(a[0] + ' / ' + c[0]); })); return { least: Math.min(...T.map(t => t[1])), n: T.length, over, turn: T.some(t => /^(RETURN TO THE FIGHT|VUELVE AL COMBATE)$/.test(t[0])) }; });
    const at = [await far(4000), await far(20000), await far(60000)], r = await read(); ok(at.join() === 'false,false,true' && r.turn, 'far out to sea: return to the fight', [at, r.turn]);
    for (const [width, height] of [[1366, 768], [1366, 640]]) for (const l of ['en', 'es']) { await p.setViewportSize({ width, height }); await p.evaluate(l => BackRoomLang.set(l), l); await p.waitForTimeout(120); const r = await read(); ok(r.least >= 13 && r.n > 30 && r.turn && !r.over.length, width + 'x' + height + ' ' + l + ': every letter on the flying screen is 13 px or more, and clear of the others', r); }
    const back = await far(8000); ok(!back && !(await read()).turn, 'and back again: the line goes', back);
    await p.evaluate(() => { BackRoomLang.set('en'); IW.save.diff = 0; return __IW__.start('lastlight', 0); }); await p.waitForFunction(() => IW.state() === 'play'); const names = await p.evaluate(async () => { __IW__.god(true); for (const h of IW.units.byTag('heron')) h.payload = 0; for (let i = 0; i < 60 && !IW.units.byTag('heron2').length; i++) { __IW__.step(60); await new Promise(r => setTimeout(r)); } return ['heron', 'heron2'].map(t => IW.units.byTag(t).map(h => h.name)); });
    ok(names[1].length === 4 && names[0].concat(names[1]).every(n => /^Heron [A-Z][a-z]+$/.test(n)), 'the second wave of Herons is named like the first', names); ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
  },
  async menus(b) {
    const low = (p, sel) => p.evaluate(sel => { const e = [...document.querySelectorAll(sel)].filter(e => e.checkVisibility()); return [e.length, Math.round(Math.max(...e.map(e => e.getBoundingClientRect().bottom))) - innerHeight]; }, sel);
    let p = await open(b, { vp: { width: 1366, height: 768 } });
    for (const [width, height] of [[1366, 768], [1366, 640], [1280, 600], [900, 506]]) { await p.setViewportSize({ width, height }); const r = []; for (const l of ['en', 'es']) { await p.evaluate(l => { BackRoomLang.set(l); IW.menus.show('title'); }, l); await p.waitForTimeout(250); r.push(await low(p, '#title button, #title a, #title .foot')); }
      r.push(await p.evaluate(() => { const g = document.querySelector('#title .logo').getBoundingClientRect(), t = document.querySelector('#title .tag').getBoundingClientRect(); return Math.round(t.top - g.bottom); })); ok(r[0][0] >= 6 && r[0][1] <= 0 && r[1][1] <= 0 && r[2] >= 14, width + 'x' + height + ': the whole title menu is on the screen, clear of the name', r); }
    // the language, from the title itself
    let sw = []; await p.evaluate(() => { BackRoomLang.set('en'); IW.menus.show('title'); }); for (const l of ['es', 'en']) { await p.click('#title [data-l="' + l + '"]', { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(200); sw.push(await p.evaluate(() => [document.getElementById('mContinueLb').textContent, document.getElementById('tNowK').textContent.split(' ')[0], document.querySelectorAll('#title .lng [aria-checked="true"]').length].join())); }
    ok(sw.join(' ') === 'Despegar,Misión,1 Deploy,Mission,1' || sw[0] !== sw[1] && /^[^,]+,Misi|Entren/.test(sw[0]), 'the title can be switched to Spanish and back', sw);
    // each difficulty says what it changes, and says it truly
    sw = await p.evaluate(() => { const out = []; for (const l of ['en', 'es']) { BackRoomLang.set(l); IW.menus.show('campaign'); for (const b of document.querySelectorAll('#campaign [data-diff]')) { const e = b.querySelector('small'); out.push(e && e.checkVisibility() && e.scrollWidth <= e.clientWidth + 1 ? e.textContent : ''); } } BackRoomLang.set('en'); return { out, on: IW.TUNING.diff.map(d => d.onYou), dmg: IW.TUNING.diff.map(d => d.dmgTaken) }; });
    ok(sw.out.every(x => x) && new Set(sw.out).size === 6 && sw.out.slice(0, 3).every((x, i) => ['One', 'Two', 'Three'][sw.on[i] - 1] === x.split(' ')[0]), 'every difficulty has a line on what it changes, and the number of fighters in it is the real one', sw);
    await p.evaluate(() => { BackRoomLang.set('en'); IW.menus.show('settings'); }); const note = () => p.evaluate(() => { const n = document.getElementById('sQNote'); return !!n && n.checkVisibility() && /next time you open/.test(n.textContent); }), n0 = await note(); await p.selectOption('#sQ', '1'); const n1 = await note(); await p.selectOption('#sQ', '0');
    ok(!n0 && n1 && !await note(), 'Graphics says what waits for the next visit, only when something does', [n0, n1]);
    // P, as a key
    await start(p, 'school'); await p.evaluate(() => { __IW__.pauseLoop(false); if (document.activeElement) document.activeElement.blur(); }); const st = [], key = async k => { await p.keyboard.press(k, { delay: 120 }); await p.waitForTimeout(500); st.push(await p.evaluate(() => IW.state())); };
    for (const k of ['p', 'p', 'p', 'Escape']) await key(k); ok(st.join() === 'paused,play,paused,play', 'P pauses, P resumes; Esc still does', st); await p.keyboard.down('p'); await p.waitForTimeout(300); for (let i = 0; i < 5; i++) { await p.keyboard.down('p'); await p.waitForTimeout(60); } await p.keyboard.up('p'); ok(await p.evaluate(() => IW.state()) === 'paused', 'P held down only pauses');
    // the graphics card is reset in the middle of a mission
    const look = () => p.evaluate(async () => { const f = IW.world.islands[0], s = document.getElementById('view'), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 64; c.height = 36; __IW__.god(true); __IW__.teleport(f.x - 1500, 420, f.z - 900, 0.85, -0.12, 0.5, 90); for (let i = 0; i < 4; i++) { __IW__.render(); await new Promise(r => setTimeout(r, 30)); } __IW__.render(); g.drawImage(s, 0, 0, 64, 36); return [...g.getImageData(0, 0, 64, 36).data]; });
    await p.evaluate(() => __IW__.pauseLoop(true)); await start(p, 'reefraid'); const A = await look(), lost = await p.evaluate(async () => { const x = IW.world.renderer.getContext().getExtension('WEBGL_lose_context'), w = ms => new Promise(r => setTimeout(r, ms)); x.loseContext(); await w(300); const s = IW.state(); x.restoreContext(); await w(1500); if (IW.state() === 'paused') IW.app.resume(); return s; }), B = await look();
    const d = A.reduce((t, v, i) => t + Math.abs(v - B[i]), 0) / A.length; ok(lost === 'paused' && d < 8, 'the graphics card is reset: the game waits, and the same picture comes back', [lost, +d.toFixed(2)]); ok(!p.errs.length, 'no errors', p.errs); await p.context().close();
    // a phone held sideways
    p = await open(b, { touch: true, vp: { width: 844, height: 390 } }); for (const [width, height] of [[844, 390], [667, 375]]) { await p.setViewportSize({ width, height }); const r = []; for (const s of ['settings', 'controls']) { await p.evaluate(s => { BackRoomLang.set('es'); IW.menus.show(s); }, s); r.push(await low(p, '#' + s + ' .btn.cta')); } ok(r.every(x => x[0] === 1 && x[1] <= 0), width + 'x' + height + ': Done is on the screen in Settings and Controls', r); } await p.context().close();
    // saves
    const save = (settings, more) => ({ 'ironwing:save': JSON.stringify(Object.assign({ v: 2, diff: 1, missions: { school: { done: true, medal: 'gold', best: 300, diff: 1 } }, settings, cp: null, seen: {}, last: null }, more)) });
    p = await open(b, { q: '&test', ls: save({ quality: 'high', control: 7, sens: null, assist: '0.5', bright: 9, vol: 'loud', music: -1, motion: 'no', mute: 0 }) }); await p.mouse.click(4, 4); let r = await p.evaluate(() => { IW.menus.show('settings'); return { s: Object.assign({}, IW.S), gold: IW.save.missions.school.medal, diff: IW.save.diff }; });
    ok(JSON.stringify(r.s) === JSON.stringify({ quality: 0, control: 'aim', sens: 1, invert: false, assist: 0.5, bright: 1, vol: 0.8, music: 0.5, motion: false, mute: false }) && r.gold === 'gold' && r.diff === 1 && !p.errs.length, 'settings of the wrong kind go back to where they start; the rest of the save stays', [r, p.errs]); await p.context().close();
    p = await open(b, { q: '&test', ls: save({ quality: 0, sens: 2, vol: 0.3, invert: true, mute: true }) }); r = await p.evaluate(() => [IW.S.sens, IW.S.vol, IW.S.invert, IW.S.mute]); ok(r.join() === '2,0.3,true,true', 'good settings are kept', r);
    const cp = { mission: 'lastlight', diff: 1, idx: 1, data: { flags: {}, time: 10, stats: {} } }; r = await p.evaluate(async cp => { IW.save.cp = cp; IW.menus.show('title'); const o = [document.getElementById('mContinueLb').textContent, IW.unlocked('lastlight')]; IW.app.continueGame(); await new Promise(r => setTimeout(r, 300)); return o.concat(IW.menus.cur, IW.menus.brief && IW.menus.brief.id, !!IW.save.cp); }, cp);
    ok(r.join() === 'Deploy,false,briefing,dawnstrike,true', 'a checkpoint in a locked mission: the title offers the next mission instead', r); await p.context().close();
  },
  async open(b) {
    const seen = p => p.evaluate(() => ['brlb-open', 'brlb-pin'].map(id => document.getElementById(id)).filter(e => e && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })).map(e => { const r = e.getBoundingClientRect(); return e.id + '@' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(); }));
    for (const o of [{ vp: { width: 844, height: 390 }, touch: true }, { vp: { width: 1366, height: 640 } }]) {
      const at = o.vp.width + 'x' + o.vp.height, c = await b.newContext(Object.assign({ viewport: o.vp }, o.touch ? { hasTouch: true, isMobile: true } : {})); await c.route(/firebase|gstatic|googleapis/, r => r.abort());
      await c.addInitScript(() => { Object.defineProperty(window, 'IW_PREVIEW', { get: () => false, set() {} }); localStorage.setItem('ironwing:terms', '1'); });
      const p = await c.newPage(); p.setDefaultTimeout(240000); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.goto(BASE + '/e63334287a3deaa3/ironwing/?q=0&noclouds'); await p.waitForFunction(() => window.IW && IW.state && IW.state() === 'menu');
      await p.waitForFunction(() => document.getElementById('brlb-open')); await p.waitForTimeout(1200); const t = await p.evaluate(() => ({ in: !!document.querySelector('#title .col #brlb-open'), n: document.querySelectorAll('#brlb-open').length })); ok(t.in && t.n === 1, at + ': the button is in the title menu', t);
      const end = await p.evaluate(() => Math.max(...[...document.querySelectorAll('#title button, #title a')].filter(e => e.checkVisibility()).map(e => e.getBoundingClientRect().bottom)) - innerHeight); ok(end <= 0, at + ': the whole title menu is on the screen', Math.round(end));
      const over = await p.evaluate(() => { const q = document.getElementById('brlb-pin'); if (!q || !q.checkVisibility()) return []; const w = q.parentNode.getBoundingClientRect(); return [...document.querySelectorAll('#title button:not(#brlb-open)')].filter(e => { const r = e.getBoundingClientRect(); return !e.closest('.brlb') && r.width && !e.id.startsWith('brlb') && r.left < w.right && r.right > w.left && r.top < w.bottom && r.bottom > w.top; }).map(e => e.id || e.textContent); }); ok(!over.length, at + ': and covers no other button there', over);
      await p.evaluate(() => IW.app.start('school', 0)); await p.waitForFunction(() => IW.state() === 'film'); await p.waitForTimeout(9500); let s = await seen(p); ok(!s.length, at + ': nothing over a film after 9 s', s);
      await p.keyboard.press('Space'); await p.keyboard.press('Space'); await p.waitForFunction(() => IW.state() === 'play'); await p.evaluate(() => { if (document.exitPointerLock) document.exitPointerLock(); }); await p.waitForTimeout(9500); s = await seen(p); ok(!s.length, at + ': nothing in flight after 9 s untouched', s);
      await p.evaluate(() => IW.app.pause()); await p.waitForTimeout(9000); s = await seen(p); ok(!s.length && await p.evaluate(() => IW.state() === 'paused'), at + ': nothing over the pause menu', s);
      ok(!p.errs.length, at + ': no errors', p.errs); await c.close();
    }
  }
};
(async () => { const b = await chromium.launch(); for (const k of Object.keys(PARTS)) { if (want && want !== k) continue; console.log(k); try { await PARTS[k](b); } catch (e) { ok(false, k + ' stopped: ' + e.message.split('\n')[0]); } } await b.close(); console.log(bad ? bad + ' of ' + n + ' failed' : 'all ' + n + ' passed'); process.exit(bad ? 1 : 0); })();
