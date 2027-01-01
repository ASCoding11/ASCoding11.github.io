#!/usr/bin/env node
/* WWII: Frontline: the checks that stand in for a person playing. Run from the repo root with the site served:

     python3 -m http.server 8765 &
     node e63334287a3deaa3/ironveil/tests/play.js                 every mission, both checks
     node e63334287a3deaa3/ironveil/tests/play.js nightdrop       one mission
     node e63334287a3deaa3/ironveil/tests/play.js --skill human   the weaker player (slow to react, wobbly aim, sees less far)
     node e63334287a3deaa3/ironveil/tests/play.js --diff veteran  on that difficulty (recruit, regular or veteran; regular if not given)
     node e63334287a3deaa3/ironveil/tests/play.js --numbers       only the shooting numbers
     node e63334287a3deaa3/ironveil/tests/play.js --menus         only the menus and retries
     node e63334287a3deaa3/ironveil/tests/play.js --sight         only what you can see on Low: a man 30 m off at night, and through the blood on the lens
     node e63334287a3deaa3/ironveil/tests/play.js --films         only the film that opens each mission (not in the full run)
     node e63334287a3deaa3/ironveil/tests/play.js --sound         only the sound mix (about three minutes; not in the full run)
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
      It sees a man who is firing at 60 m, whoever he is firing at, and others only as far as its skill says; behind a
      scope its hand shakes as many times less as the scope magnifies. (Before 22 December 2026 neither was so, and the
      weaker player lost Marcel in The Clocktower every time, because it could not see the men shooting at him.)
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
   And the gap in the crosshair against where the rounds go, standing, crouched, walking and in the air (within 2 px).
   Once, when no mission is named: what you can see on Low, which is what phones and school laptops get. In the darkest
   mission (The Battery) men stand 30 m away along the route and each view is drawn with and without the man: the pixels
   he covers must differ from what is behind him by 40 (of 255) in the middle case and 28 in the worst (18 and 12 until
   22 December 2026, when players were shot by men they could not find). And at 30 health, three hits on, the blood on the
   lens must leave the middle of the picture clear (an ellipse six tenths of its width and height) and cover no more than a
   fifth of all of it, on a laptop and on a phone held upright (it was up to two thirds, and a fifth of the middle).
   Once, when no mission is named: the menus and retries. A checkpoint must survive the page being opened again (Continue
   on the title), a save from before that must still load, Restart must ask first, and only a death says killed in action. The game letting the mouse go must not pause it when the
   browser reports that late, and the player letting it go (Esc) must; a double-click on Deploy or on Retry starts the
   mission once; Retry and then Quit ends at the title; and four retries leave the same number of textures and
   geometries on the graphics card as two. (The warm-up at each deploy puts everything on the card, so the count is
   steady; until December 2026 a shape that first came into view between the second and fourth retry could fail it.)

   Only with --sound: the mix. The scripted player plays mission 1 for 60 s while the game's sound is rendered offline
   (an OfflineAudioContext stands in for its AudioContext, and the game is stepped 50 ms at a time between the render's
   suspend points), at full volume with the Music slider where it starts, and the result is measured the way ITU-R
   BS.1770 does: loudness (K-weighted and gated), loudness range (EBU 3342) and true peak (4x oversampled). It fails if
   the true peak at full volume is over -1 dBTP, if the loudness at the default volume (0.8) is outside -18 ± 2 LUFS
   (the usual aim for laptop and phone speakers), or if the loudness range is under 4.5 LU (a mix squashed flat: this
   minute of fighting measured about 2.7 LU until December 2026, and about 5.7 after). It also prints the loudness of each layer where the layers meet (the guns with every
   other sound, the rain bed, the music), which is where to look first when the balance changes.

   ROUTES are waypoints through each map: [x, z] walk there; ['use', id] go to that target and hold E; ['wait', x, z, s]
   go there and wait (a fuse); ['hold', x, z] go there and stay (a mission that ends by itself); ['exit'] walk to the
   way out; ['straight', x, z] walk straight there, off the path grid (a stair, the belfry floor); ['until', phase] stay
   put, fighting, until the mission's phase is that (a roof to hold); ['ready', id] stay put, fighting, until that target
   can take a charge (a tank that has stopped); ['snipe', phases, ring,
   arches] while the mission's phase is one of those, stand at whichever arch (points on the ring, walked round in order)
   sees the most soldiers, the ones hunting someone first, else the one that sees the man they are after; ['ring', ring,
   k] walk round the ring to point k; ['phase', name] marks where to carry on after coming back in at a checkpoint in that
   phase of the mission (otherwise it carries on from the nearest earlier [x, z]). When a map changes, change its route. The software renderer draws about a frame a second, so the game is
   advanced with __mo.step(n) and nothing here measures speed. Exit code 1 if anything fails. */
const { chromium } = require('playwright');
const BELFRY = [[-3.3, -11.8], [-2.4, -9.4], [0.2, -8.5], [2.4, -9.4], [3.3, -11.8]];      // mission 5: the west arch, the south-west corner, the south arch, the south-east corner, the east arch
const ROUTES = {
  nightdrop: [[-22.5, 51], [-22.5, 41.5], [-31.5, 40.5], [-31.5, 33.6], [-30, 31], [-25.5, 30.6], [-20.5, 30.3], [-18, 28.6], [-18, 25], ['use', 'A'], ['wait', -10, 26, 7.5], [-7.5, 20.5], [0, 18.5], [8, 16.5], [14.5, 16.5], [14.5, 11.5], [23.5, 11.5], ['use', 'B'], ['wait', 19, 11.5, 7.5],
    [14.5, 11.5], [14.5, 16.5], [8, 16.5], [0, 14], [0, 2], [-3, -8.3], [-20, -8.6], [-24.4, -14], [-24.3, -21], [-20.5, -22.8], [-20.5, -27], [-18, -31.6], [-14.5, -36.5], ['use', 'C'], ['wait', -9, -36, 7.5], [-7, -42.7], [-2.5, -43], [-2, -60], ['hold', -1.9, -68]],
  radiomast: [[-40, 40], [-36, 14], [-34, -12], [-28, -12], [-20, -10.5], [-10, -9], [-6.5, -9.5], [-6.5, -25.5], [-9.5, -27], [-13, -27], ['use', 'R'], ['wait', -12, -24, 7.5], [-6.5, -27], [0, -22], ['use', 'M'], ['wait', -2, -26, 7.5],
    [-6.5, -26], [-6.5, -9.5], [-20, -10.5], [-28, -12], [-34, -12], [-40, -30], [-46, -50], ['exit']],
  bridge: [[45, 45], [28, 34], [22, 22], [16, 8], [12.5, 1.5], [6, 0.3], ['use', 'A'], [-6, 0], ['use', 'B'], [-4, 0], ['hold', 11.6, 1.2]],
  railyard: [[-35, 50], [-35, 33], [-31, 27], [-31, 21.5], ['use', 'A'], ['use', 'B'], ['use', 'C'], [50.3, -43.3], ['straight', 50.3, -43.3], ['straight', 58.4, -43.3], ['straight', 58.2, -40.4], ['until', 'out'], ['phase', 'out'], ['straight', 58.4, -43.3], ['straight', 50.3, -43.3], [50.3, -43.3], ['exit']],
  // up the tower's stair a flight at a time (round the walls: south, east, north, west), the watch from the arches, down
  // again before the belfry is hit, and out through the bakery
  clocktower: [[-40, -47], [-40, -31], [-2, -30], [0, -23], [0, -16.6], ['straight', 0, -14.7], ['straight', -2.6, -14.4], ['phase', 'climb'],
    ['straight', -2.6, -9.2], ['straight', 2.6, -9.2], ['straight', 2.6, -14.4], ['straight', -2.6, -14.4], ['straight', -2.6, -12.6],
    ['phase', 'watch'], ['snipe', ['climb', 'watch'], BELFRY, [0, 2, 4]], ['phase', 'shelled'], ['ring', BELFRY, 0],
    ['straight', -2.6, -12.6], ['straight', -2.6, -14.4], ['straight', 2.6, -14.4], ['straight', 2.6, -9.2], ['straight', -2.6, -9.2], ['straight', -2.6, -14.4],
    ['phase', 'escape'], [0, -17], [0, -27], [22, -33], [19, -45], [19, -52], ['exit']],
  // through the hedge gap and down the sap, west along the trench line to the command post, the four guns from the
  // gallery, out of its east end to the post on the point, up its stair, the flare, the roof until the hold is over,
  // and down to the boat
  battery: [[-56, -36], [-56, -29], [-47, -21], [-42.5, -17], [-42.5, -10], ['phase', 'trench'], [-42.5, -2], [-42.5, 1.5], [-50.5, 1.5], [-50.5, 5.5], [-66.5, 5.5], [-66.5, 9.5], [-66, 12.5], [-63, 16],
    ['phase', 'gal'], [-58, 18.5], ['use', 'G1'], ['phase', 'guns'], ['wait', -48, 18.5, 14.5], ['use', 'G2'], ['wait', -16, 18.5, 14.5], ['use', 'G3'], ['wait', 16, 18.5, 14.5], ['use', 'G4'], ['wait', 48, 18.5, 14.5],
    ['phase', 'point'], [57.5, 16], [58, 8], [62, 4.5], [70, 10], [75.5, 18], [75.5, 21.2], ['straight', 74.2, 21.2], ['straight', 67, 21.2], ['straight', 67.2, 23.2], ['straight', 70.2, 23.8], ['use', 'F'],
    ['phase', 'hold'], ['until', 'boat'], ['phase', 'boat'], ['straight', 67.2, 23.2], ['straight', 67, 21.2], ['straight', 74.4, 21.2], ['straight', 75.6, 21.2], [76, 32], ['exit']],
  crossroads: [[0, 6], [-1.8, 9.8], ['phase', 'w1'], ['until', 'w2'], ['phase', 'w2'], ['wait', -4.6, 9.4, 1.5], [-1.8, 9.8], ['until', 'tank1'],
    ['phase', 'tank1'], ['wait', -4.6, 9.4, 1], [-8, 3], [-26.5, 3], [-26.5, 16], [-30, 30], [-27, 41.5], ['ready', 'T1'], [-15, 40.5], ['use', 'T1'], ['wait', -16, 41, 7],
    ['phase', 'fall'], [-27, 41.5], [-30, 30], [-26.5, 16], [-26.5, 3], [-26.5, -17], [-23, -18], [-23, -23],
    ['phase', 'hold'], ['wait', -20.4, -38.4, 0.5], ['wait', -24, -31, 1], ['until', 'tank2'],
    ['phase', 'tank2'], ['wait', -20.4, -38.4, 0.5], [-28, -34], [-28, -40], [-26, -46], [-12, -48], ['ready', 'T2'], [0, -48], [0, -34], ['use', 'T2'], ['wait', 1, -42, 7],
    ['phase', 'relief'], ['exit']],
  // through the breach, across the lawn and in by the kitchen door (its ammunition); along the corridor to the operations
  // room (the maps on its table) and the study; the safe, and back into the operations room for the blast; the plans; out
  // by the study's door, across the terrace (ammunition) and the stable yard into the signals office; the radio; then
  // through the arch to the car at the back gate
  chateau: [[-34, -66], [-33, -58], [-22, -44], [-17, -33], [-17, -27.5], ['phase', 'house'], ['wait', -15.5, -28.4, 0.5], [-12, -28], [-4, -28], [0, -27.5], [8, -28], [8.5, -24.5], ['use', 'O'],
    [10.5, -17.5], [14.5, -19.5], ['use', 'S'], ['wait', 10.5, -17.5, 7],
    ['phase', 'alarm'], ['use', 'P'],
    ['phase', 'yard'], [18, -20], [22, -21], ['wait', 21.5, -27.6, 0.5], [24, -20], [28.5, -20], [34, -18.5], [37, -15], [37, -11.5], ['use', 'R'], ['wait', 33, -19, 7],
    ['phase', 'out'], ['exit']]
};
const SKILLS = { ace: { see: 60, seeHot: 60, react: 0.35, turn: 4.2, wob: 0.011, tol: 0.035, retreat: 0 }, human: { see: 30, seeHot: 60, react: 0.6, turn: 2.6, wob: 0.03, tol: 0.05, retreat: 35 } };
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : d; };
const BASE = process.env.BASE || 'http://localhost:8765', skill = opt('skill', 'ace'), only = argv.find((a) => ROUTES[a]), numbersOnly = argv.includes('--numbers'), menusOnly = argv.includes('--menus'), soundOnly = argv.includes('--sound'), filmsOnly = argv.includes('--films'), sightOnly = argv.includes('--sight');
let failed = 0; const fail = (m) => { failed++; console.log('  FAIL ' + m); }, pass = (m) => console.log('  ok   ' + m);

/* runs in the page: takes over the input each frame and plays */
function installBot([route, SK]) {
  const P = MO.player, I = MO.input, W = MO.weapon, B = window.__bot = { route: route, i: 0, deaths: 0, at: [], path: null, pi: 0, repath: 0, seenT: 0, tgt: null, waitT: 0, spot: null, hurtT: 0, rs: -1, ri: 0, rk: -1, rT: 0 };
  { const EN = MO.enemies; let n = EN.gaveUp || 0; B.gave = []; Object.defineProperty(EN, 'gaveUp', { configurable: true, get: () => n, set: (v) => { if (v > n && B.gave.length < 12) for (const e of EN.list) if (e.alive && e.stAt === MO.time && e.noPathT > MO.time) B.gave.push(e.kind + ' at (' + e.x.toFixed(1) + ', ' + e.z.toFixed(1) + ') after (' + (e.seen && e.seen.x !== undefined ? e.seen.x.toFixed(1) + ', ' + e.seen.z.toFixed(1) : '-') + ') at ' + (MO.mission.time | 0) + ' s' + (() => { let o = '', bd = 1.5; for (const q of EN.list.concat(MO.squad.list)) if (q !== e && q.alive) { const d = Math.hypot(q.x - e.x, q.z - e.z); if (d < bd) { bd = d; o = ', ' + d.toFixed(1) + ' m from another' + (q.cover ? ' in cover' : ''); } } const c = e.cover; return (c ? ', ' + Math.hypot(c.x - e.x, c.z - e.z).toFixed(1) + ' m from his cover' : '') + o; })()); n = v; } }); }      // where soldiers gave up walking, for the report
  const goTo = (x, z, dt) => { B.repath -= dt; if (!B.path || B.repath <= 0) { B.repath = 1; B.path = MO.phys.path(P.pos.x, P.pos.z, x, z); B.pi = 0; }
    let q = B.path && B.path[B.pi]; if (!q) { B.path = null; q = { x: x, z: z }; } else if (Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < 0.5) { B.pi++; return; }
    P.yaw += MO.clamp(MO.angDiff(P.yaw, Math.atan2(-(q.x - P.pos.x), -(q.z - P.pos.z))), -5 * dt, 5 * dt); P.pitch *= 0.9; I.my = 1; };
  const straight = (x, z, dt) => { const e = MO.angDiff(P.yaw, Math.atan2(-(x - P.pos.x), -(z - P.pos.z))); P.yaw += MO.clamp(e, -5 * dt, 5 * dt); P.pitch *= 0.9; I.my = Math.abs(e) < 0.5 ? 1 : 0; };      // (turns on the spot first: a stair has rails)
  const ringAt = (R) => { if (B.rs === B.i) return; B.rs = B.i; B.rk = -1; B.rT = 0; let bd = 1e9; R.forEach((q, j) => { const d = Math.hypot(q[0] - P.pos.x, q[1] - P.pos.z); if (d < bd) { bd = d; B.ri = j; } }); };
  const ringTo = (R, k, dt) => { const q = R[B.ri]; if (Math.hypot(q[0] - P.pos.x, q[1] - P.pos.z) > 0.3) { straight(q[0], q[1], dt); return false; }      // round the ring a point at a time
    if (B.ri === k) return true; B.ri += k > B.ri ? 1 : -1; return false; };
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
    for (const e of MO.enemies.list) { if (!e.alive) continue; const d = Math.hypot(e.x - ex, e.z - ez); if (d > ((e.state === 'combat' || (e.focus && e.focus.live)) && e.aim > 0.5 ? SK.seeHot : SK.see)) continue;      // (a man firing, at you or at someone else, shows further off)
      const dp = d - (e.focus && e.focus.live ? 40 : 0);      // (a man hunting someone else first: he is about to kill him)
      if (dp < bd && MO.phys.los(ex, ey, ez, e.x, e.y + (e.duck > 0.5 ? 0.75 : 1.25), e.z)) { bd = dp; tgt = e; } }
    // the gun is empty and nothing is left for it: the other gun, as a person would; both empty, on with the route, which passes the ammunition
    if (W.ammo === 0 && W.reserve === 0 && !W.busy && !W.reloading) { B.dryT = (B.dryT || 0) - dt; if (B.dryT <= 0 && W.other) { B.dryT = 4; B.dryN = (B.dryN || 0) + 1; I.swapP = true; } if (B.dryN > 1) tgt = null; } else if (W.ammo > 0) { B.dryN = 0; B.dryT = 0; }
    if (B.goT > 0) { B.goT -= dt; tgt = null; } else if (tgt && tgt === B.tgt && B.seenT > 14) { B.goT = 5; tgt = null; }      // fourteen seconds at the same man and he is still up: leave him and get on with the mission for five, as a person would
    if (tgt !== B.tgt) { B.tgt = tgt; B.seenT = 0; }
    if (tgt) { B.seenT += dt; const dx = tgt.x - ex, dy = tgt.y + (tgt.duck > 0.5 ? 0.7 : 1.2) - ey, dz = tgt.z - ez, hd = Math.hypot(dx, dz), wy = Math.atan2(-dx, -dz), wp = Math.atan2(dy, hd), turn = SK.turn * dt;
      if (P.hp < SK.retreat) B.hurtT = 3.5;      // badly hurt: back away until the health returns (a person would get behind something)
      if (B.hurtT > 0 && P.hp < 80) { B.hurtT -= dt; I.crouch = false; I.my = -1; P.yaw += MO.clamp(MO.angDiff(P.yaw, wy), -turn, turn); return; }
      const hand = W.scope && W.scopeK > 0.85 ? 1 / W.scope : 1;      // behind the scope the same shake of the hand turns the view W.scope times less, and what counts as on the target is as much smaller
      if (B.seenT > SK.react) { P.yaw += MO.clamp(MO.angDiff(P.yaw, wy), -turn, turn) + (Math.random() - 0.5) * SK.wob * hand; P.pitch += MO.clamp(wp - P.pitch, -turn, turn) + (Math.random() - 0.5) * SK.wob * hand;
        I.aim = hd > 14; I.crouch = P.pos.y < 9;      // (not up a tower: kneeling behind a sill hides what is below)
        if (W.scope && W.scopeK > 0.85 && hd > 25) I.sprint = true;      // behind the scope at range: hold the breath
        if (!W.busy && !W.reloading && W.other) { if (W.scope ? hd < 10 || (W.ammo === 0 && W.reserve === 0) : (W.other.indexOf('SNIPER') >= 0 && hd > 25 && P.pos.y > 9)) I.swapP = true; }      // the scoped rifle is for distance
        if (Math.abs(MO.angDiff(P.yaw, wy)) < SK.tol * hand && Math.abs(wp - P.pitch) < SK.tol * hand) I.fire = (MO.time % 0.9) < 0.6; }
      return; }
    I.crouch = false; if (!w) return; const k = w[0];
    if (k === 'use') { const t = MO.level.targets.find((q) => q.id === w[1]); if (!t || t.planted) { B.i++; B.spot = null; B.path = null; return; }
      if ((t.y0 || 0) > 1) { P.yaw += MO.clamp(MO.angDiff(P.yaw, Math.atan2(-(t.x - P.pos.x), -(t.z - P.pos.z))), -6 * dt, 6 * dt); P.pitch += (-0.5 - P.pitch) * 0.2; I.use = true; return; }      // up on a roof, where 'straight' points brought it
      if (!B.spot) { B.spotT = (B.spotT || 0) - dt; if (B.spotT > 0) return; B.spotT = 1; B.spot = spotFor(t); if (!B.spot) return; }      // (looked for once a second: it is many path searches)
      { const sd = Math.hypot(B.spot[0] - P.pos.x, B.spot[1] - P.pos.z); if (sd > 0.45 || (sd > 0.12 && Math.hypot(t.x - P.pos.x, t.z - P.pos.z) > (t.reach || 2.6) - 0.05)) { goTo(B.spot[0], B.spot[1], dt); return; } }      // (near the spot but a hair too far to reach the thing: the last half-step too; it once stood 2.3005 m from plans you take from 2.3 m)
      P.yaw += MO.clamp(MO.angDiff(P.yaw, Math.atan2(-(t.x - P.pos.x), -(t.z - P.pos.z))), -6 * dt, 6 * dt); P.pitch += (-0.25 - P.pitch) * 0.2; I.use = true; return; }
    if (k === 'wait') { if (Math.hypot(w[1] - P.pos.x, w[2] - P.pos.z) < 1.2) { B.waitT += dt; if (B.waitT > w[3]) { B.waitT = 0; B.i++; B.path = null; } return; } goTo(w[1], w[2], dt); return; }
    if (k === 'hold') { if (Math.hypot(w[1] - P.pos.x, w[2] - P.pos.z) > 1.5) goTo(w[1], w[2], dt); return; }
    if (k === 'exit') { goTo(MO.level.exit.x, MO.level.exit.z, dt); return; }
    if (k === 'phase') { B.i++; return; }
    if (k === 'until') { if (MO.mission.state_().phase === w[1]) B.i++; return; }
    if (k === 'ready') { const t = MO.level.targets.find((q) => q.id === w[1]); if (!t || t.planted || !t.locked || !t.locked(MO.mission)) B.i++; return; }
    if (k === 'straight') { if (Math.hypot(w[1] - P.pos.x, w[2] - P.pos.z) < 0.4) { B.i++; return; } straight(w[1], w[2], dt); return; }
    if (k === 'ring') { ringAt(w[1]); if (ringTo(w[1], w[2], dt)) B.i++; return; }
    if (k === 'snipe') { const ph = MO.mission.state_().phase, R = w[2], C = MO.missions.current.courier; if (w[1].indexOf(ph) < 0) { B.i++; return; } ringAt(R);
      B.rT -= dt; if (B.rT <= 0) { B.rT = 1; const ey = P.pos.y + 1.66;      // once a second: which arch sees most of them
        const sc = w[3].map((a) => { const q = R[a]; let s = a === B.rk ? 0.25 : 0;
          for (const e of MO.enemies.list) if (e.alive && Math.hypot(e.x - q[0], e.z - q[1]) < SK.see && MO.phys.los(q[0], ey, q[1], e.x, e.y + 1.25, e.z)) s += e.focus && e.focus.live ? 10 : 1;
          if (s < 1 && C && C.live && MO.phys.los(q[0], ey, q[1], C.x, C.ay, C.z)) s += 0.5;
          return s; });
        B.rk = w[3][sc.indexOf(Math.max.apply(null, sc))]; }
      if (ringTo(R, B.rk, dt) && C && C.live) P.yaw += MO.clamp(MO.angDiff(P.yaw, Math.atan2(-(C.x - P.pos.x), -(C.z - P.pos.z))), -3 * dt, 3 * dt);      // there: watch him
      return; }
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
/* runs in the page: men 30 m from points on the route, and how far each differs from what is behind him. The window is the
   middle of a 1366 x 768 one (same size of pixel), so it draws fast */
function sight(pts) {
  const P = MO.player, eye = 1.66, all = [], gl = MO.R.renderer.domElement, c = document.createElement('canvas'), W = c.width = gl.width, H = c.height = gl.height, g = c.getContext('2d', { willReadFrequently: true });
  const grab = () => { MO.R.render(MO.time, 0); g.drawImage(gl, 0, 0); return g.getImageData(0, 0, W, H).data; }, lum = (D, k) => 0.2126 * D[k] + 0.7152 * D[k + 1] + 0.0722 * D[k + 2];
  P.god = true; __mo.step(20); MO.enemies.clear(); MO.squad.clear(); MO.R.hideWeapon = true; MO.settings.fov = 2 * Math.atan(Math.tan(37 * Math.PI / 180) / 2) * 180 / Math.PI;
  pts.forEach((q, i) => { const own = []; for (let a = 0; a < 20; a++) { const an = a * 0.314 + i, x = q[0] + Math.cos(an) * 30, z = q[1] + Math.sin(an) * 30; if (MO.phys.walkable(x, z) && MO.phys.los(q[0], eye, q[1], x, 1.45, z) && MO.phys.los(q[0], eye, q[1], x, 0.7, z)) own.push([x, z]); } if (own.length) all.push([q, own[(i * 3) % own.length]]); });
  const out = [], step = Math.max(1, all.length / 6);
  for (let i = 0; i < all.length && out.length < 6; i += step) { const q = all[Math.floor(i)][0], p = all[Math.floor(i)][1], e = MO.enemies.spawn('r', p[0], p[1], { face: Math.atan2(q[0] - p[0], q[1] - p[1]) }); e.think = 1e9;
    const put = () => { P.pos.set(q[0], P.pos.y > 1 ? 0 : P.pos.y, q[1]); P.vel.set(0, 0, 0); P.yaw = Math.atan2(q[0] - p[0], q[1] - p[1]); P.pitch = -0.02; P.hp = 100; }; put(); __mo.step(4); put(); __mo.step(1); grab();
    e.group.visible = true; const A = grab(); e.group.visible = false; const B = grab(); let n = 0, s = 0; for (let k = 0; k < A.length; k += 4) if (Math.abs(A[k] - B[k]) + Math.abs(A[k + 1] - B[k + 1]) + Math.abs(A[k + 2] - B[k + 2]) > 12) { n++; s += Math.abs(lum(A, k) - lum(B, k)); }
    MO.enemies.clear(); out.push(n > 8 ? Math.round(s / n) : 0); }
  return out;
}
/* runs in the page: hurt down to `hp` by three hits from anywhere, one of them hard, how much of the picture the lens covers, all
   of it and the middle (per cent): `runs` times with other splashes, the worst of each. The first drawing is thrown away: it
   still has the gun's last shadow in it, which would count as a difference */
function lensCover([hp, runs]) {
  const P = MO.player, u = MO.R.mFinal.uniforms, gl = MO.R.renderer.domElement, c = document.createElement('canvas'), W = c.width = gl.width >> 1, H = c.height = gl.height >> 1, g = c.getContext('2d', { willReadFrequently: true });
  const grab = () => { MO.R.render(MO.time, 0); g.drawImage(gl, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; }; MO.enemies.clear(); MO.squad.clear(); MO.R.hideWeapon = false;
  const worst = { all: 0, mid: 0 };
  for (let r = 0; r < runs; r++) { P.reset({ x: P.pos.x, z: P.pos.z, yaw: P.yaw }); P.god = false; __mo.step(2);
    const cut = [0.15, 0.2, 0.65].sort(() => Math.random() - 0.5); let h = 100;
    for (const f of cut) { const a = Math.random() * 6.283, n = (100 - hp) * f; h -= n; P.hp = 100; P.damage(n, P.pos.x + Math.sin(a) * 6, P.pos.z + Math.cos(a) * 6); P.hp = h; __mo.step(12); P.hp = h; } __mo.step(4); P.god = true;
    grab(); const A = grab(), k0 = u.uBl.value.x, sp = u.uSp.value.map((q) => q.w); u.uBl.value.x = 0; u.uSp.value.forEach((q) => { q.w = 0; }); const B = grab(); u.uBl.value.x = k0; u.uSp.value.forEach((q, i) => { q.w = sp[i]; });
    let n = 0, mid = 0, M = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4, on = Math.abs(A[k] - B[k]) + Math.abs(A[k + 1] - B[k + 1]) + Math.abs(A[k + 2] - B[k + 2]) > 14, dx = (x / W - 0.5) / 0.3, dy = (y / H - 0.5) / 0.3; if (on) n++; if (dx * dx + dy * dy < 1) { M++; if (on) mid++; } }
    worst.all = Math.max(worst.all, Math.round(n / (W * H) * 100)); worst.mid = Math.max(worst.mid, +(mid / M * 100).toFixed(1)); }
  return worst;
}
/* runs in the page: the shooting numbers */
function numbers() {
  const out = { ttk: [], rate: [], ads: [] }, T = MO.TUNE, P = MO.player, I = MO.input, W = MO.weapon, S = MO.settings; P.god = true; MO.enemies.clear();
  for (const g of T.guns) for (const k of ['r', 's', 'mg']) { const n = Math.ceil(T.enemy.hp[k] / g.dmg); out.ttk.push({ gun: g.name, target: k, hp: T.enemy.hp[k], shots: n, s: +((n - 1) / (g.rpm / 60)).toFixed(3), auto: g.auto }); }
  const g0 = T.guns[0], mag = g0.mag; g0.mag = 1e6;
  for (const fps of [20, 30, 60, 144]) { W.reset(); P.shots = 0; I.fire = true; I.aim = false; I.sprint = false; const dt = 1 / fps; for (let t = 0; t < 10 - 1e-9; t += dt) W.update(dt); I.fire = false; W.update(dt); out.rate.push({ fps: fps, rounds: P.shots, want: g0.rpm / 6 }); }
  /* the crosshair against where the rounds go: 380 or so held down, in each stance. Its gap, as it is on the glass, must be the widest round's distance from the middle */
  const cam = MO.R.camera, ray = MO.phys.ray, q = new THREE.Quaternion(), v = new THREE.Vector3(), leg = document.querySelector('#cross .d'); let shot = null; out.cross = []; P.aimK = 0; P.sprintK = 0;
  for (const [how, crouch, air, sp] of [['still', 0, 0, 0], ['crouched', 1, 0, 0], ['walking', 0, 0, 3], ['in the air', 0, 1, 3]]) { W.reset(); let far = 0, gap = 0, n = 0; cam.updateMatrixWorld(); cam.getWorldQuaternion(q).invert(); MO.phys.ray = function (x, y, z, dx, dy, dz) { if (!shot) shot = [dx, dy, dz]; return ray.apply(this, arguments); };
    for (let i = 0; i < 2000; i++) { P.aimK = 0; P.crouchK = crouch; P.grounded = !air; P.speed = sp; P.sprintK = 0; I.fire = true; shot = null; W.update(1 / 60); if (i > 60 && shot) { v.set(...shot).applyQuaternion(q); far = Math.max(far, Math.hypot(v.x, v.y) / -v.z / Math.tan(cam.fov * Math.PI / 360) * innerHeight / 2); gap += leg.getBoundingClientRect().top - innerHeight / 2; n++; } MO.hud.update(1 / 60); }
    out.cross.push({ how: how, gap: +(gap / n).toFixed(1), far: +far.toFixed(1), rounds: n }); }
  MO.phys.ray = ray; I.fire = false; P.crouchK = 0; P.grounded = true; P.speed = 0;
  g0.mag = mag; W.reset();
  const turn = (aim) => { P.aimK = aim; I.aim = !!aim; I.lx = 100; I.ly = 0; const y0 = P.yaw; P.update(1 / 60); I.lx = 0; return Math.abs(P.yaw - y0); }, f0 = S.fov;
  for (const fov of [60, 74, 95]) { S.fov = fov; const a = turn(0), b = turn(1), ads = fov - (fov - 50) * 0.72; out.ads.push({ fov: fov, ratio: +(b / a).toFixed(3), want: +(0.8 * Math.tan(ads * Math.PI / 360) / Math.tan(fov * Math.PI / 360)).toFixed(3) }); }
  S.fov = f0; P.aimK = 0; I.aim = false; return out;
}

/* --sound: before the page's scripts run, the game's AudioContext becomes an OfflineAudioContext of 8 channels: the
   game's output in the first two, and taps for the three layers (connected once the game has made them) in the rest */
function offlineAudio(DUR) {
  const SR = 48000, O = window.OfflineAudioContext;
  window.AudioContext = window.webkitAudioContext = function () {
    const oc = new O(8, Math.ceil(SR * DUR), SR), res = O.prototype.resume, sus = O.prototype.suspend, merger = oc.createChannelMerger(8);
    merger.connect(oc.destination);
    const tap = (k) => { const g = new GainNode(oc, { channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers' }), sp = oc.createChannelSplitter(2);
      g.connect(sp); sp.connect(merger, 0, 2 * k); sp.connect(merger, 1, 2 * k + 1); return g; };
    const out = tap(0); Object.defineProperty(oc, 'destination', { get: () => out });
    oc.resume = () => (window.__rendering ? res.call(oc) : Promise.resolve()); oc.suspend = (t) => (typeof t === 'number' ? sus.call(oc, t) : Promise.resolve());
    oc.__res = res; oc.__tap = tap; window.__oac = oc; return oc; };
}
/* runs in the page once the game is in play: renders DUR seconds while the game is stepped, then measures */
async function soundRun(DUR) {
  const oc = window.__oac, B = MO.audio._buses(), DT = 0.05, SR = oc.sampleRate;
  B.sfx.connect(oc.__tap(1)); B.bed.connect(oc.__tap(2)); B.music.connect(oc.__tap(3));
  for (let k = 1; k < Math.floor(DUR / DT); k++) oc.suspend(k * DT).then(() => { if (MO.mission.state !== 'done') __mo.step(3); oc.__res.call(oc); });
  window.__rendering = true; const buf = await oc.startRendering(); window.__rendering = false;
  const n = buf.length, lk = (z) => -0.691 + 10 * Math.log10(z + 1e-12), hop = SR / 10, win = SR * 0.4;
  const kw = (x) => { const y = new Float32Array(x.length); let a1 = 0, a2 = 0, b1 = 0, b2 = 0, c1 = 0, c2 = 0, e1 = 0, e2 = 0;      // K-weighting at 48 kHz: the head's shelf, then the high-pass
    for (let i = 0; i < x.length; i++) { const s = x[i], t = 1.53512485958697 * s - 2.69169618940638 * a1 + 1.19839281085285 * a2 + 1.69065929318241 * b1 - 0.73248077421585 * b2; a2 = a1; a1 = s; b2 = b1; b1 = t;
      const u = t - 2 * c1 + c2 + 1.99004745483398 * e1 - 0.99007225036621 * e2; c2 = c1; c1 = t; e2 = e1; e1 = u; y[i] = u; } return y; };
  const meter = (c) => {
    const kL = kw(buf.getChannelData(c)), kR = kw(buf.getChannelData(c + 1)), bl = [];      // 400 ms blocks every 100 ms
    for (let s = 0; s + win <= n; s += hop) { let z = 0; for (let i = s; i < s + win; i++) z += kL[i] * kL[i] + kR[i] * kR[i]; bl.push(z / win); }
    const g1 = bl.filter((z) => lk(z) > -70), g2 = g1.filter((z) => lk(z) > lk(g1.reduce((a, b) => a + b, 0) / Math.max(1, g1.length)) - 10);
    const st = []; for (let i = 0; i + 30 <= bl.length; i += 10) { let z = 0; for (let j = i; j < i + 30; j++) z += bl[j]; st.push(lk(z / 30)); }      // 3 s short-term, every second
    const s1 = st.filter((l) => l > -70), gm = lk(s1.reduce((a, l) => a + Math.pow(10, (l + 0.691) / 10), 0) / Math.max(1, s1.length)), s2 = s1.filter((l) => l > gm - 20).sort((a, b) => a - b);
    return { I: lk(g2.reduce((a, b) => a + b, 0) / Math.max(1, g2.length)), LRA: s2.length ? s2[Math.floor(s2.length * 0.95)] - s2[Math.floor(s2.length * 0.1)] : 0 }; };
  const H = []; for (let k = 0; k < 48; k++) { const x = (k - 23.5) / 4; H.push((x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)) * (0.5 - 0.5 * Math.cos(2 * Math.PI * (k + 0.5) / 48))); }
  let tp = 0; for (const c of [0, 1]) { const x = buf.getChannelData(c); for (let i = 11; i < n; i++) for (let ph = 0; ph < 4; ph++) { let z = 0; for (let j = 0; j < 12; j++) z += H[ph + 4 * j] * x[i - j]; if (z > tp) tp = z; else if (-z > tp) tp = -z; } }
  const out = meter(0);
  return { I: out.I, LRA: out.LRA, tp: 20 * Math.log10(tp + 1e-12), guns: meter(2).I, bed: meter(4).I, music: meter(6).I, kills: MO.enemies.kills, state: MO.mission.state };
}

(async () => {
  const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chromium' }), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });      // (the whole browser, not Playwright's small "headless shell": that one copies every picture through memory, falls behind, grew to 8 GB on the walks and was killed)
  // a figure made after the loading screen stops the picture (Marcel did, for a tenth of a second: figures, main.js)
  const figures = async (page) => { const n = await page.evaluate(() => MO.enemies.figures().filter((k) => !window.__made.includes(k))); (n.length ? fail : pass)('every figure is made behind the loading screen' + (n.length ? ', but not ' + n.join(', ') : '')); };
  const loaded = async (page) => { await page.waitForFunction('window.__ready === true', null, { timeout: 180000 }); await page.evaluate(() => { window.__made = MO.enemies.figures(); }); };
  const open = async (mission) => { const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
    await ctx.addInitScript(() => { try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); } catch (e) {} });
    const page = await ctx.newPage(), errs = []; page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock=1&nocine=1&m=' + mission, { waitUntil: 'load' }); await loaded(page);
    await page.evaluate(() => window.__mo.deploy(false)); await page.waitForFunction(inPlay, null, { timeout: 120000 }); await page.evaluate(() => window.__mo.step(150));
    return { page, ctx, errs }; };
  const guard = async (fn) => { try { await fn(); } catch (e) { fail('the check stopped: ' + String((e && e.message) || e).split('\n')[0]); } };      // (a browser that dies or a wait that runs out is a failure, not the end of the run)

  if (soundOnly) await guard(async () => { const DUR = 60; console.log('the sound mix (mission 1, ' + DUR + ' s at full volume)');
    const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } }), errs = [];
    await ctx.addInitScript(() => { try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); } catch (e) {} });
    await ctx.addInitScript(offlineAudio, DUR + 1);
    const page = await ctx.newPage(); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock=1&nocine=1&m=nightdrop', { waitUntil: 'load' }); await page.waitForFunction('window.__ready === true', null, { timeout: 180000 });
    await page.evaluate(() => { MO.settings.vol = 1; MO.settings.music = 0.8; window.__mo.deploy(false); }); await page.waitForFunction(inPlay, null, { timeout: 120000 });
    await page.evaluate(() => { MO.audio._drain(); MO.player.god = true; });      // (every sound built now, and the scripted player cannot die: this is about the sound)
    await page.evaluate(installBot, [ROUTES.nightdrop, SKILLS.ace]);
    const r = await page.evaluate(soundRun, DUR), dflt = r.I + 40 * Math.log10(0.8), f1 = (x) => x.toFixed(1);
    (r.tp <= -1 ? pass : fail)('true peak at full volume ' + f1(r.tp) + ' dBTP (at most -1)');
    (Math.abs(dflt + 18) <= 2 ? pass : fail)('loudness at the default volume ' + f1(dflt) + ' LUFS (wanted -18 ± 2; ' + f1(r.I) + ' at full volume)');
    (r.LRA >= 4.5 ? pass : fail)('loudness range ' + f1(r.LRA) + ' LU (at least 4.5)');
    console.log('       where the layers meet: the guns and every other sound ' + f1(r.guns) + ' LUFS, the rain bed ' + f1(r.bed) + ', the music ' + f1(r.music) + ' (' + r.kills + ' kills, mission ' + r.state + ')');
    const moErrs = await page.evaluate(() => MO.errors || []); if (errs.length || moErrs.length) fail('errors: ' + errs.concat(moErrs).slice(0, 3).join(' | ')); await ctx.close(); });

  if (!menusOnly && !soundOnly && !filmsOnly && !sightOnly) await guard(async () => { console.log('shooting numbers'); const { page, ctx, errs } = await open('nightdrop'); const n = await page.evaluate(numbers);
    for (const r of n.ttk) { const line = r.gun + ' on ' + r.target + ' (' + r.hp + '): ' + r.shots + ' rounds, ' + r.s + ' s'; if (r.auto && (r.s < 0.2 || r.s > 0.5)) fail(line + ', outside 0.2 to 0.5 s'); else pass(line); }
    for (const r of n.rate) (Math.abs(r.rounds - r.want) <= 1 ? pass : fail)('full auto at ' + r.fps + ' frames a second: ' + r.rounds + ' rounds in 10 s (the gun fires ' + r.want.toFixed(1) + ')');
    for (const r of n.ads) (Math.abs(r.ratio - r.want) < 0.01 ? pass : fail)('aim turn ratio at field of view ' + r.fov + ': ' + r.ratio + ' (wanted ' + r.want + ')');
    for (const r of n.cross) (Math.abs(r.gap - r.far) <= 2 ? pass : fail)('the crosshair, ' + r.how + ': its gap ' + r.gap + ' px, the widest of ' + r.rounds + ' rounds ' + r.far + ' px');
    if (errs.length) fail('console errors: ' + errs.slice(0, 3).join(' | ')); await ctx.close(); });

  /* a man outside your view warns you: his first shot goes past you and is marked at the edge of the picture, the next ones hit half as often until you have him in view */
  if (!menusOnly && !soundOnly && !filmsOnly && !sightOnly) await guard(async () => { console.log('shots from somebody you cannot see'); const { page, ctx, errs } = await open('nightdrop');
    const n = await page.evaluate(() => { const P = MO.player, EN = MO.enemies, out = {}; EN.clear(); let c = 0, w = 0; P.damage = () => { c++; }; MO.on('warn', () => { w++; });
      let at = null; for (let a = 0; a < 6.28 && !at; a += 0.2) { const x = P.pos.x + Math.sin(a) * 14, z = P.pos.z + Math.cos(a) * 14; if (MO.phys.walkable(x, z) && MO.phys.los(P.pos.x, 1.5, P.pos.z, x, 1.42, z) && MO.phys.los(P.pos.x, 1.0, P.pos.z, x, 1.42, z)) at = [x, z, a]; }
      const s = EN.spawn('r', at[0], at[1], {}); s.update(1 / 60); s.h = at[2] + Math.PI; const front = Math.atan2(P.pos.x - s.x, P.pos.z - s.z), was = MO.settings.diff;
      const fire = (N, yaw, fresh, burst) => { c = w = 0; s.warnT = -99; s.warnB = false; P.yaw = yaw; for (let i = 0; i < N; i++) { MO.time += fresh ? 20 : burst ? 0.1 : 1; s.first = false; s.burst = burst ? burst - i : 1; s.shoot(14); } return [c / N, w]; };
      for (const d of ['regular', 'veteran']) { MO.settings.diff = d; MO.applyDiff(); out[d] = { front: fire(900, front), side: fire(900, front + 0.4), first: fire(300, front + Math.PI, true), burst: fire(9, front + Math.PI, false, 9), then: fire(900, front + Math.PI) }; }
      MO.settings.diff = was; MO.applyDiff(); return out; });
    const r = n.regular, v = n.veteran; (r.front[0] > 0.25 && Math.abs(r.side[0] - r.front[0]) < 0.08 && !r.front[1] ? pass : fail)('in view he hits ' + (r.front[0] * 100).toFixed(0) + '% at 14 m, near the edge of the view ' + (r.side[0] * 100).toFixed(0) + '%');
    (r.first[0] === 0 && r.first[1] === 300 && r.burst[0] === 0 && r.burst[1] === 1 ? pass : fail)('from behind you his first shot, or all of his first burst, goes past you and is marked: ' + JSON.stringify([r.first, r.burst]));
    (Math.abs(r.then[0] / r.front[0] - 0.5) < 0.12 && r.then[1] === 1 ? pass : fail)('and the next ones hit half as often: ' + (r.then[0] * 100).toFixed(0) + '%, one mark');
    (Math.abs(v.then[0] / v.front[0] - 0.8) < 0.12 && v.then[1] === 0 ? pass : fail)('on Veteran there is no warning, and they hit four times in five of what they would: ' + (v.then[0] * 100).toFixed(0) + '% against ' + (v.front[0] * 100).toFixed(0) + '%');
    if (errs.length) fail('console errors: ' + errs.slice(0, 3).join(' | ')); await ctx.close(); });

  if (!menusOnly && !soundOnly && !filmsOnly && !sightOnly) await guard(async () => { console.log('how soldiers fall'); const { page, ctx, errs } = await open('nightdrop'); const f = await page.evaluate(falls);
    if (f.err) fail('falls: ' + f.err);
    else { for (const c of f.cases) { const line = c.name + ': struck ' + c.part + ', at rest after ' + c.t + ' s, lowest point ' + c.low + ' m, highest ' + c.high + ' m';
        (c.part === c.want && c.rest && !c.nan && c.low > -0.01 && c.high < 1.0 ? pass : fail)(line); }
      const by = (nm) => f.cases.find((c) => c.name === nm), up = (nm) => by(nm).fy > 0;
      const way = (c) => { const a = Math.atan2(c.head[0], c.head[1]) * 180 / Math.PI; return (Math.abs(a) < 45 ? 'head forward' : Math.abs(a) > 135 ? 'head back' : a > 0 ? 'head left' : 'head right') + (c.fy > 0 ? ', face up' : ', face down'); };
      const fb = [['head front', true], ['chest front', true], ['head behind', false], ['chest behind', false]], right = fb.filter(([n, u]) => up(n) === u).length;      // (a body now and then rolls over as it lands: three of four will do)
      (right >= 3 ? pass : fail)('shot from the front he ends on his back, from behind on his face: ' + right + ' of 4 (' + fb.map(([n]) => n + ' ' + (up(n) ? 'up' : 'down')).join(', ') + ')');
      const ways = new Set(f.cases.map(way)); console.log('       the eight ended in ' + ways.size + ' different ways: ' + Array.from(ways).join('; ')); }
    const moErrs = await page.evaluate(() => MO.errors || []); if (errs.length || moErrs.length) fail('errors: ' + errs.concat(moErrs).slice(0, 3).join(' | ')); await ctx.close(); });

  if (sightOnly || (!only && !numbersOnly && !menusOnly && !soundOnly && !filmsOnly)) await guard(async () => { console.log('what you can see on Low'); const { page, ctx, errs } = await open('battery');
    for (const [name, w, h] of [['a laptop', 960, 540], ['a phone held upright', 390, 844], ['a phone held sideways', 844, 390]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500); const l = await page.evaluate(lensCover, [30, 10]);
      (l.mid <= 1 && l.all <= 20 ? pass : fail)('at 30 health the blood on the lens covers, at worst of ten, ' + l.all + '% of the picture and ' + l.mid + '% of its middle, on ' + name + ' (at most 20 and 1)'); }
    await page.setViewportSize({ width: 360, height: 384 }); await page.waitForTimeout(500);
    const d = await page.evaluate(sight, ROUTES.battery.filter((w) => typeof w[0] === 'number')), s = d.slice().sort((a, b) => a - b);
    (d.length >= 4 && s[(s.length - 1) >> 1] >= 40 && s[0] >= 28 ? pass : fail)('a man 30 m away in the dark differs from what is behind him by ' + d.join(', ') + ' of 255 (the middle one at least 40, none under 28)');
    const moErrs = await page.evaluate(() => MO.errors || []); if (errs.length || moErrs.length) fail('errors: ' + errs.concat(moErrs).slice(0, 3).join(' | ')); await ctx.close(); });

  if (menusOnly || (!only && !numbersOnly && !soundOnly && !filmsOnly && !sightOnly)) await guard(async () => { console.log('menus and retries'); const { page, ctx, errs } = await open('nightdrop');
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
    // Restart asks first, once there is something to lose; and the heading over a mission that failed without your death
    await toPlay(); const ask = await ev(async () => { MO.mission.time = Math.max(MO.mission.time, 60); __mo.pause(true); window.__begins = 0; const b = document.getElementById('b-restart'); b.click(); await new Promise((r) => setTimeout(r, 900)); const n = [window.__begins, MO.mission.state, b.textContent]; b.click(); return n; });      // (both presses in one go: on a slow machine the 4 s it waits for the second would run out between two calls)
    (ask[0] === 0 && ask[1] === 'pause' && ask[2] === 'Press again to start over' ? pass : fail)('one press on Restart mission only asks: "' + ask[2] + '" (began ' + ask[0] + ' times, state ' + ask[1] + ')');
    await back(); await wait(800); { const n = await ev(() => window.__begins); (n === 1 ? pass : fail)('the second press starts over (began ' + n + ' times)'); }
    await toPlay(); await ev(() => MO.mission.fail('The charge went off.')); await wait(1700); const h1 = await ev(() => document.getElementById('d-head').textContent); await ev(() => __mo.deploy(true)); await back(); await toPlay(); await die(); const h2 = await ev(() => document.getElementById('d-head').textContent);
    (h1 === 'Mission failed' && h2 === 'Killed in action' ? pass : fail)('the clock run out says "' + h1 + '", a death says "' + h2 + '"');
    // a checkpoint is still there when the page is opened again; so is a save from before there was one
    { const r = await ev(() => { const E = MO.enemies, Q = MO.squad, P = MO.player; Q.add('Test', P.pos.x + 2, P.pos.z); const f = Q.list[Q.list.length - 1], s = E.list[0], blue = f.bands.every((m) => m.visible && m.material.color.b > 2 * m.material.color.r), at = (d) => { f.x = MO.R.camera.position.x; f.z = MO.R.camera.position.z - d; E.bandSize(f); return f.bands[0].userData.grow.y; }; const k = [at(5), at(40)]; Q.clear(); return [f.bands.length, blue, s ? !s.bands : 'nobody', k[0], +k[1].toFixed(1)]; });
      (r.join() === '2,true,true,1,2.2' ? pass : fail)('your own men wear a blue band on each arm, larger far off, and theirs wear none: ' + r.join()); }
    // the last screen's numbers cover the whole mission, not the last life; and an enemy is solid
    { const r = await ev(() => { const E = MO.enemies, P = MO.player, M = MO.mission; M.begin(false); E.kills = 5; P.shots = 100; P.hits = 30; M.checkpoint({ x: P.pos.x, z: P.pos.z, yaw: 0 }); M.begin(true); E.kills = 2; P.shots = 10; P.hits = 10; const a = Object.values(M.tally()).join(); M.resume(); M.begin(true); const b = Object.values(M.tally()).join(); M.begin(false); return [a, b, Object.values(M.tally()).join()]; });
      (r.join('|') === '7,110,40|5,100,30|0,0,0' ? pass : fail)('men down, rounds and hits add up over retries, come back with Continue and start again at nought: ' + r.join(' | '));
      const d = await ev(() => { const E = MO.enemies, P = MO.player, I = MO.input, poll = I.poll, raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; E.list.slice().forEach((s) => s.remove()); E.list.length = 0; P.god = true; __mo.step(130); E.spawn('r', P.pos.x, P.pos.z - 4); const s = E.list[0], x = s.x, z = s.z; P.pos.x = x; P.yaw = 0; let m = 9; I.poll = (dt) => { poll(dt); I.my = 1; };
        for (let i = 0; i < 90; i++) { s.x = x; s.z = z; __mo.step(1); m = Math.min(m, Math.hypot(x - P.pos.x, z - P.pos.z)); } I.poll = poll; P.god = false; const past = P.pos.z < z - 0.5 && Math.abs(P.pos.x - x) < 0.5; window.requestAnimationFrame = raf; raf(() => {}); return [+m.toFixed(2), past]; });
      (d[0] > 0.55 && !d[1] ? pass : fail)('you cannot walk through a living enemy (nearest ' + d[0] + ' m)'); }
    { const r = await ev(() => { const E = MO.enemies, P = MO.player, M = MO.mission; M.begin(false); E.kills = 5; M.checkpoint({ x: P.pos.x, z: P.pos.z, yaw: 0 }); const o = []; for (let i = 0; i < 3; i++) { E.kills += 4; M.begin(true); o.push(M.tally().k); } M.begin(false); return o; });
      (r.join() === '5,5,5' ? pass : fail)('men who stand up again when you fall are not counted twice: ' + r.join());
      const q = await ev(() => { const E = MO.enemies, M = MO.mission; M.begin(false); const p = MO.level.posts[0], far = E.list.find((s) => s.post && Math.hypot(s.post.x - p.x, s.post.z - p.z) > 40); M.checkpoint({ x: p.x + 3, z: p.z, yaw: 0 }); const n = M.tally().k; for (const s of E.list.slice()) if (s === far || s.post && s.post.x === p.x && s.post.z === p.z) s.hit(999, false, 0, -1, false, { x: 0, y: 0, z: 0, kind: 'blast' }); const k = M.tally().k - n; M.begin(true); const a = M.tally().k - n; M.begin(true); const b = M.tally().k - n; M.begin(false); return [k, a, b]; });
      (q.join() === '2,1,1' ? pass : fail)('but one beside the checkpoint, whose post stays empty, still counts: ' + q.join()); }
    // every way to die says what it was; Recruit is offered at the second fall in one place, and its button does it
    { const r = await ev(() => { const P = MO.player, M = MO.mission, o = {}; P.god = false; for (const k of ['tank', 'tankmg', 'crush', 'mortar', 'shell', 'nade', undefined]) { M.begin(false); __mo.step(1); M.state = 'play'; P.damage(999, P.pos.x + 9, P.pos.z, k); o[k] = document.getElementById('d-line').textContent.split('. ')[0]; } M.begin(false); return o; });
      const own = Object.keys(r).filter((k) => k !== 'undefined'), bare = own.filter((k) => !r[k] || r[k] === r.undefined || /[{}]/.test(r[k]));
      (!bare.length && new Set(own.map((k) => r[k])).size === own.length ? pass : fail)('the death screen names what killed you: ' + own.map((k) => r[k]).join(', ')); }
    // a bullet's line also says from which side, as you were facing
    { const r = await ev(() => { const P = MO.player, M = MO.mission, o = []; P.god = false; for (const [ahead, right] of [[20, 0], [0, 20], [-20, 0], [0, -20]]) { M.begin(false); __mo.step(1); M.state = 'play'; P.yaw = 0.7; const s = Math.sin(P.yaw), c = Math.cos(P.yaw);
        P.damage(999, P.pos.x - s * ahead + c * right, P.pos.z - c * ahead - s * right, 'r'); o.push(document.getElementById('d-line').textContent.split('. ')[0]); } M.begin(false); return o; });
      (r.join('|') === ['in front of you', 'on your right', 'behind you', 'on your left'].map((w) => 'A rifleman shot you from 20 m away, ' + w).join('|') ? pass : fail)('and from which side: ' + r.join(' | ')); }
    { const up = () => ev(() => [document.getElementById('b-easy'), document.getElementById('d-easy')].map((e) => !!e.offsetParent || !e.hidden).join()), o = [];
      const fall = async () => { await toPlay(); await ev(() => { const P = MO.player; P.god = false; P.damage(999, 0, 0); }); await page.waitForFunction(() => MO.mission.state === 'dead', null, { timeout: 30000 }); await wait(1700); o.push(await up()); };
      await ev(() => { MO.settings.diff = 'regular'; MO.applyDiff(); __mo.deploy(false); }); await back(); await toPlay(); await ev(() => { const P = MO.player; MO.mission.checkpoint({ x: P.pos.x, z: P.pos.z, yaw: P.yaw }); });
      await fall(); await ev(() => __mo.deploy(true)); await back(); await fall(); await click('b-easy'); await wait(900); await back(); const d = await ev(() => MO.settings.diff + ' ' + document.getElementById('s-diff').value); await fall();
      (o.join('|') === 'false,false|true,true|false,false' && d === 'recruit recruit' ? pass : fail)('the second fall in one place offers Recruit, and one press takes it (' + o.join(' | ') + ', ' + d + ')');
      await ev(() => { MO.settings.diff = document.getElementById('s-diff').value = 'regular'; MO.applyDiff(); MO.store(); __mo.deploy(false); }); await back(); await toPlay(); }
    { const r = await ev(() => { const P = MO.player, g = P.god, T = MO.TUNE.player; P.god = false; __mo.step(120); P.damage(30, P.pos.x + 5, P.pos.z); P.god = true; __mo.step(Math.ceil((T.regenWait + 2) * 60)); const w = Math.round(P.cap); P.hp = 50; MO.mission.checkpoint({ x: P.pos.x, z: P.pos.z, yaw: P.yaw }); const a = [P.hp, P.cap]; P.god = g; return [w, a[0], a[1]]; });
      (r[0] < 100 && r[1] === 100 && r[2] === 100 ? pass : fail)('a wound wears the most you can heal to down (to ' + r[0] + '), and the next checkpoint gives it all back: ' + r[1] + ' of ' + r[2]); }
    { const r = await ev(() => [MO.settings.blood, document.getElementById('s-blood').checked, document.getElementById('n-blood').checked, /unless you turn it on/.test(document.getElementById('n-say').textContent)]);
      (r.join() === 'false,false,false,true' ? pass : fail)('blood is off for a new player, in Settings and on the content note, and the note says so: ' + r.join()); }
    const reopen = async () => { await page.reload({ waitUntil: 'load' }); await page.waitForFunction('window.__ready === true', null, { timeout: 180000 }); await wait(200); };
    const cp = await ev(() => { MO.mission.time = 100; const t = MO.level.targets[0]; t.planted = true; t.destroyed = true; MO.mission.checkpoint({ x: 0, z: 14, yaw: 1 }); return MO.save.cp; }); await reopen();
    const shown = await ev(() => !document.getElementById('b-cont').hidden); if (shown) { await click('b-cont'); await back(); }
    { const n = await ev(() => { const P = MO.player, M = MO.mission; return { st: M.state, d: +Math.hypot(P.pos.x, P.pos.z - 14).toFixed(2), done: M.done, t: Math.round(M.time), r: M.retries, cp: M.hasCp() }; });
      (shown && n.st === 'play' && n.d < 1 && n.done === 1 && n.t >= 100 && n.t < 130 && n.r === cp.retries && n.cp ? pass : fail)('opened again, Continue comes back in at the checkpoint: ' + JSON.stringify(n)); }
    // a death counts whether Retry is pressed or not: Quit from the death screen and then Continue, or the page closed on it and opened again
    { const fallen = async () => { await toPlay(); await ev(() => { const P = MO.player; P.god = false; MO.enemies.kills += 4; P.shots += 10; P.hits += 3; MO.mission.time += 50; P.damage(999, 0, 0); }); await page.waitForFunction(() => MO.mission.state === 'dead', null, { timeout: 30000 }); await wait(1700); };
      const now = () => ev(() => { const M = MO.mission, t = M.tally(); return [M.retries, t.k, t.s, t.h, Math.floor(M.time)]; }), was = await now(), o = [];
      const step = async (how) => { const a = await now(); await fallen(); const t = await ev(() => MO.mission.time); await how(); await back(); const b = await now(); o.push([b[0] - a[0], b[1] - a[1], b[2] - a[2], b[3] - a[3], b[4] >= Math.floor(t)].join()); };
      await step(async () => { await click('b-dquit'); await wait(300); await click('b-cont'); });
      await step(async () => { await reopen(); await click('b-cont'); });
      await step(async () => { await click('b-retry'); });
      await step(async () => { await click('b-retry'); await wait(150); await click('b-dquit'); await wait(300); await click('b-cont'); });
      await click('b-quit'); await wait(300); await click('b-cont'); await back(); const end = await now();
      (o.join('|') === Array(4).fill('1,0,10,3,true').join('|') && end[0] === was[0] + 4 ? pass : fail)('a death counts once, with its time and rounds: Quit then Continue, the page opened again, Retry, Retry then Quit: ' + o.join(' | ') + '; ' + (end[0] - was[0]) + ' of 4 retries after one more Quit and Continue'); }
    // killed by your own charge: the target it takes with it makes a checkpoint in the same moment, which must not take the death back
    { await toPlay(); const b = await ev(() => { const M = MO.mission, P = MO.player, I = MO.input, t = MO.level.targets.find((q) => !q.planted && !q.instant && !(q.locked && q.locked(M)) && !((q.y0 || 0) > 0.3)), poll = I.poll, was = M.retries; if (!t) return null;
        P.god = true; I.poll = () => {}; const fuse = t.fuse; t.fuse = 0.4;
        for (const [dx, dz] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) { if (t.planted) break; for (let i = 0; i < 400 && !t.planted; i++) { P.pos.set(t.x + dx, 0, t.z + dz); P.vel.set(0, 0, 0); P.yaw = Math.atan2(dx, dz); P.pitch = -0.25; I.use = true; __mo.step(1); } }
        I.use = false; P.god = false; P.hp = 5; for (let i = 0; i < 120 && P.alive; i++) __mo.step(1); t.fuse = fuse; I.poll = poll;
        return { planted: !!t.planted, blown: !!t.destroyed, state: M.state, was: was, saved: MO.save.cp.retries, ids: MO.save.cp.ids.indexOf(t.id) >= 0 }; });
      await wait(1700); await click('b-dquit'); await wait(300); await click('b-cont'); await back(); const n = await ev(() => MO.mission.retries);
      (b && b.planted && b.blown && b.state === 'dead' && b.ids && b.saved === b.was + 1 && n === b.was + 1 ? pass : fail)('killed by your own charge: the target is done and the death still counts after Quit and Continue: ' + JSON.stringify(b) + ', then ' + n); }
    // two tabs: falling in the one left behind leaves the checkpoint the other has made since alone, and one it has cleared by finishing stays cleared
    { const o = []; for (const other of ['further', 'finished']) { await toPlay(); await ev(() => { const P = MO.player; MO.mission.checkpoint({ x: P.pos.x, z: P.pos.z, yaw: P.yaw }); });
        o.push(await ev((other) => { const K = 'ironveil:save', j = JSON.parse(localStorage.getItem(K)); if (other === 'further') { j.cp.time += 100; j.cp.retries = 7; } else delete j.cp; localStorage.setItem(K, JSON.stringify(j)); const want = JSON.stringify(j.cp);
          MO.player.god = false; MO.player.damage(999, 0, 0); return MO.mission.state === 'dead' && JSON.stringify(JSON.parse(localStorage.getItem(K)).cp) === want; }, other));
        await wait(1700); await click('b-retry'); await back(); await wait(1100); o.push(await ev(() => !!JSON.parse(localStorage.getItem('ironveil:save')).cp)); }
      (o.join() === 'true,true,true,true' ? pass : fail)('falling in a tab left behind does not undo what another tab has done since, and Retry there still goes on: ' + o.join()); }
    // a man killed right beside a checkpoint does not stand up again, so he counts after the page is closed and Continue pressed; one far from it stands up again and does not
    { await ev(() => { __mo.deploy(false); }); await back(); await toPlay();
      const r = await ev(() => { const M = MO.mission, L = MO.enemies.list.filter((s) => s.alive && s.post), a = L[0], b = L.find((s) => Math.hypot(s.post.x - a.post.x, s.post.z - a.post.z) > 30); MO.player.god = true; M.checkpoint({ x: a.post.x + 3, z: a.post.z, yaw: 0 });
        const k = M.tally().k; for (const s of [a, b]) s.hit(999, false, 1, 0); return { k: k, a: [a.post.x, a.post.z], b: [b.post.x, b.post.z] }; }), o = [];
      for (let i = 0; i < 2; i++) { await reopen(); await click('b-cont'); await back(); await toPlay(); o.push(await ev((r) => { const up = (q) => MO.enemies.list.some((s) => s.alive && s.post && s.post.x === q[0] && s.post.z === q[1]); return [MO.mission.tally().k - r.k, up(r.a), up(r.b)].join(); }, r)); }
      (o.join('|') === '1,false,true|1,false,true' ? pass : fail)('a man killed right beside a checkpoint still counts after the page is opened again, once: ' + o.join(' | ')); }
    await ev(() => localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { fov: 80 }, missions: { nightdrop: { done: true, best: 3, time: 300 } }, hintsSeen: {}, seen: {}, last: 'nightdrop' }))); await reopen();
    { const n = await ev(() => [MO.settings.fov, (MO.save.missions.nightdrop || {}).best, document.getElementById('b-cont').hidden]); (n[0] === 80 && n[1] === 3 && n[2] ? pass : fail)('a save from before checkpoints were kept still loads, without Continue: ' + JSON.stringify(n)); }
    const moErrs = await ev(() => MO.errors || []); if (errs.length || moErrs.length) fail('errors: ' + errs.concat(moErrs).slice(0, 3).join(' | ')); await ctx.close(); });

  /* the menu comes first and the mission is built behind it (main.js, boot): the title must be up before the world is, Deploy pressed at once must bring the
     loading screen back and go on into the mission by itself, and a page with no graphics must say so on top of that menu, with a Reload button (Warzone's too) */
  if (menusOnly) for (const broken of [false, 'ironveil', 'warzone']) await guard(async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), errs = [];
    await ctx.addInitScript((broken) => { try { sessionStorage.setItem('ironveil:preview', '1'); sessionStorage.setItem('warzone:preview', '1'); localStorage.setItem('ironveil:terms', '1'); } catch (e) {} const $ = (id) => document.getElementById(id), got = window.__first = {};
      if (broken) { const f = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) ? null : f.apply(this, arguments); }; }
      const t = setInterval(() => { if (!$('title') || !$('title').classList.contains('on')) return; clearInterval(t); got.ready = !!window.__ready; got.bar = getComputedStyle(document.querySelector('.t-load')).display; if (broken) return; $('b-deploy').click(); got.boot = $('boot').className; got.left = document.querySelectorAll('.screen.on').length; }, 1); }, broken);
    const page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE + '/e63334287a3deaa3/' + (broken || 'ironveil') + '/?q=low&unlock=1&nocine=1&m=nightdrop', { waitUntil: 'load' });
    if (broken) { await page.waitForFunction(() => document.querySelector('#boot-sub .btn, #autores-no3d .btn'), null, { timeout: 60000 }); const r = await page.evaluate(() => { const b = document.getElementById('boot'), q = document.querySelector('#boot-sub .btn, #autores-no3d .btn').getBoundingClientRect(); return [b.className, document.querySelectorAll('.screen.on').length, q.width > 0 && document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2).className]; });
      (r[0] === '' && r[1] === 0 && r[2] === 'btn go' ? pass : fail)('with no graphics the ' + broken + ' page says so, with a Reload button on top: ' + JSON.stringify(r)); await ctx.close(); return; }
    await page.waitForFunction(() => /intro|play/.test(MO.mission.state), null, { timeout: 180000 }); await page.waitForFunction(() => getComputedStyle(document.getElementById('boot')).display === 'none', null, { timeout: 60000 }).catch(() => 0);
    const f = await page.evaluate(() => Object.assign({ gone: getComputedStyle(document.getElementById('boot')).display === 'none', now: [...document.querySelectorAll('.screen.on')].filter((q) => q.id !== 'intro').map((q) => q.id).join(), load: document.getElementById('title').classList.contains('loading') }, window.__first));
    (f.ready === false && f.bar === 'block' && f.boot === '' && f.left === 0 && f.gone && !f.now && !f.load && !errs.length ? pass : fail)('the menu is up before the mission is built, and Deploy pressed then loads and goes in by itself: ' + JSON.stringify(f) + errs.slice(0, 2)); await ctx.close(); });

  /* the film that opens each mission (cine.js, story.js): played through from the first frame, it must end by itself with
     the mission begun, the gun back in your hands, nothing of the film left in the world and no errors; then, started
     again, one press of Space must go to its slide (a title and at most three lines, the film's things gone from the world, all of it
     on the screen, Spanish for every word) and wait there, the key held down must not run on through it, and Space again must
     start the mission the same way. The page is opened with ?nocine so nothing else here meets a film. */
  if (filmsOnly) for (const mission of (only ? [only] : Object.keys(ROUTES))) await guard(async () => { console.log('the opening film, ' + mission);
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } }), errs = [];
    await ctx.addInitScript(() => { try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); } catch (e) {} });
    const page = await ctx.newPage(); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock=1&nocine=1&m=' + mission, { waitUntil: 'load' }); await loaded(page);
    await page.evaluate(() => __mo.deploy(false, true)); await page.waitForFunction(() => MO.mission.state !== 'title' && MO.mission.state !== 'boot', null, { timeout: 60000 });
    const r = await page.evaluate(() => { window.requestAnimationFrame = () => 0; const was = MO.mission.state, D = MO.missions.current, far = D.far === undefined ? MO.mood.far || 0 : D.far; let n = 0, band = 0, white = 0, caps = new Set(), last = null;
      while (MO.mission.state === 'cine' && n < 3000) { __mo.step(1); n++; const S = MO.cine.stage(), cm = MO.R.camera, look = Math.tan(cm.fov * Math.PI / 360) / 0.7536; white = Math.max(white, MO.cine.on ? MO.shared.uFar.value : 0);
        // (a man who looks nearer than 15 m wears his arm band at its own size, 1)
        if (S && MO.cine.on) for (const f of S.actors.concat(MO.squad.list)) if (f.bands && f.group && f.group.visible && Math.hypot(f.x - cm.position.x, f.z - cm.position.z) * look < 13) band = Math.max(band, f.bands[0].userData.grow.y);
        const t = document.getElementById('c-txt').textContent; if (t && t !== last) { caps.add(t); last = t; } }
      const S = MO.cine.stage(); return { was: was, t: +(n * 0.033).toFixed(1), state: MO.mission.state, on: MO.cine.on, caps: caps.size, band: +band.toFixed(2), white: white, far: far, farNow: MO.shared.uFar.value, left: S ? S.actors.length + S.things.length : 0, gun: !MO.R.hideWeapon, box: document.getElementById('cine').classList.contains('on'),
        at: Math.hypot(MO.player.pos.x - MO.level.spawn.x, MO.player.pos.z - MO.level.spawn.z), squad: MO.squad.list.every((f) => !f.group || f.group.visible), seen: !!(MO.save.seen && MO.save.seen[MO.missions.current.id]) }; });
    (r.was === 'cine' ? pass : fail)('the film starts (state ' + r.was + ')');
    (r.state === 'intro' || r.state === 'play' ? pass : fail)('it ends by itself after ' + r.t + ' s with the mission begun (state ' + r.state + ', ' + r.caps + ' captions)');
    (r.t >= 15 && r.t <= 30 ? pass : fail)('it runs ' + r.t + ' s (15 to 30)');
    (!r.on && !r.box && r.left === 0 && r.gun && r.squad && r.at < 0.5 ? pass : fail)('nothing of it is left: overlay ' + (r.box ? 'up' : 'gone') + ', ' + r.left + ' film things in the world, gun ' + (r.gun ? 'shown' : 'hidden') + ', you ' + r.at.toFixed(2) + ' m from the start');
    (r.band <= 1.1 && r.white <= 2.5 && r.farNow === r.far ? pass : fail)('the men in it look like men: arm bands ' + r.band + ' times their size at most, far men picked out by ' + r.white + ' (' + r.farNow + ' again in the mission)');
    (r.seen ? pass : fail)('the mission is marked as seen, so it does not play by itself again');
    await figures(page);
    await page.evaluate(() => __mo.deploy(false, true)); await page.waitForFunction(() => MO.mission.state === 'cine', null, { timeout: 60000 }).catch(() => 0);
    await page.evaluate(() => __mo.step(90)); await page.keyboard.down('Space'); await page.evaluate(() => __mo.step(30)); await page.keyboard.down('Space'); await page.evaluate(() => __mo.step(300));      // (the second down is the browser's repeat of a held key)
    const k = await page.evaluate(() => { const S = MO.cine.stage(), b = document.getElementById('c-brief'), t = [document.getElementById('c-bt')].concat([...document.querySelectorAll('#c-bl p')]), H = innerHeight, bar = document.querySelector('#cine .bar.b').getBoundingClientRect().top;
      return { state: MO.mission.state, up: b.classList.contains('on'), left: S ? S.actors.length + S.things.length : 0, text: t.map((q) => q.textContent), fits: t.every((q) => { const r = q.getBoundingClientRect(); return r.top >= 0 && r.bottom <= bar && r.left >= 0 && r.right <= innerWidth && r.width > 0; }), skip: document.querySelector('#c-skip span').textContent }; });
    (k.state === 'cine' && k.up && !k.left && k.text.length >= 3 && k.text.length <= 4 && k.text.every((q) => q.length > 3 && q.length < 110) && k.fits ? pass : fail)('one press of Space goes to the slide, and it waits: ' + k.text.join(' / ') + (k.fits ? '' : ' (does not fit)'));
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/slide-' + mission + '.png' });
    const es = await page.evaluate(async () => { const w = [], f = MO.cine.films[MO.missions.current.id](MO.level), b = MO.story.briefs[MO.missions.current.id]; for (const s of f.shots) { for (const c of (typeof s.cap === 'string' ? [[0, s.cap]] : s.cap || [])) w.push(c[1]); if (s.slug) w.push(s.slug); if (s.map) w.push(s.map.title, s.map.kicker); } w.push(b.title, ...b.lines);
      const d = {}; new Function('window', 'BackRoomLang', await (await fetch('es.js')).text())({ BackRoomLang: 1 }, { add: (o) => Object.assign(d, o) }); return w.filter((q) => q && !d[q]); });
    (!es.length ? pass : fail)('every line of it has its Spanish' + (es.length ? ', but not: ' + es.join(' | ') : ''));
    await page.keyboard.up('Space'); await page.keyboard.press('Space'); const g = await page.evaluate(() => { __mo.step(5); return { state: MO.mission.state, on: MO.cine.on, box: document.getElementById('cine').classList.contains('on'), gun: !MO.R.hideWeapon, vy: MO.player.pos.y - (MO.level.spawn.y || 0), at: Math.hypot(MO.player.pos.x - MO.level.spawn.x, MO.player.pos.z - MO.level.spawn.z) }; });
    ((g.state === 'intro' || g.state === 'play') && !g.on && !g.box && g.gun && g.vy < 0.1 && g.at < 0.5 ? pass : fail)('Space again starts the mission (state ' + g.state + ', ' + g.at.toFixed(2) + ' m from the start)');
    const moErrs = await page.evaluate(() => MO.errors || []); if (errs.length || moErrs.length) fail('errors: ' + errs.concat(moErrs).slice(0, 3).join(' | ')); await ctx.close(); });

  for (const mission of numbersOnly || menusOnly || soundOnly || filmsOnly || sightOnly ? [] : (only ? [only] : Object.keys(ROUTES))) await guard(async () => {
    console.log(mission + ' (' + skill + ')'); const { page, ctx, errs } = await open(mission);
    const bad = await page.evaluate(() => window.__mo.reach()); (bad.length ? fail : pass)('reach: ' + (bad.length ? bad.join(', ') : 'everything can be walked to'));
    const nav = await page.evaluate(navCheck); (nav.bad ? fail : pass)('paths: ' + (nav.bad ? nav.bad + ' ways the path grid believes in that a soldier cannot walk, such as ' + nav.first.join('; ') : 'the path grid agrees with the collision (' + nav.links + ' links walked)'));
    { const w = { nightdrop: 17, bridge: 11, railyard: 24, clocktower: 11, battery: 11, crossroads: 0, chateau: 22, radiomast: 16 }[mission], n = await page.evaluate(() => { MO.mission.begin(false); const L = MO.level.posts, on = L.filter((p) => MO.enemies.list.some((s) => s.alive && s.post && s.post.x === p.x && s.post.z === p.z)).length; __mo.deploy(false); return on; });      // (The Clock Tower's six on the way in were missing until 25 December 2026, and nobody noticed: each mission's number, from the top)
      (n === w ? pass : fail)('the men it begins with are at their posts: ' + n + ' of ' + w); await page.waitForTimeout(1200); await page.waitForFunction(inPlay, null, { timeout: 120000 }); await page.evaluate(() => __mo.step(150)); }
    if (mission === 'clocktower') {      // off a sill of the belfry while the tower is being shelled: it counts as getting out, on every side (it used to leave you with no way to finish)
      const j = await page.evaluate(() => { const out = [], P = MO.player, M = MO.mission, I = MO.input, poll = I.poll; let go = false, n = 0; I.poll = (dt) => { poll(dt); if (go) { I.my = 1; I.sprint = true; if (++n % 24 === 0) I.jumpP = true; } }; P.god = true;
        for (const [side, yaw, x, z] of [['north', 0, 0, -14.2], ['south', Math.PI, 0, -9.6], ['east', -Math.PI / 2, 2, -11.8], ['west', Math.PI / 2, -2, -11.8]]) { M.begin(false); const st = M.state_(); MO.enemies.clear(); st.phase = 'shelled'; st.shT = 0; st.nextSh = 99; st.roof = st.direct = true; P.pos.set(x, 13, z); P.vel.set(0, 0, 0); n = 0; go = true;
          let k = 0; for (; k < 60 && st.phase !== 'escape'; k++) { P.yaw = yaw; __mo.step(9); } go = false; out.push([side, +P.pos.y.toFixed(1), M.state_().phase, M.exitOpen(), +(k * 0.3).toFixed(1) + ' s']); }      // (east and west he comes down on the roofs next door and runs on over them)
        I.poll = poll; return out; });
      (j.every((q) => q[1] < 1 && q[2] === 'escape' && q[3]) ? pass : fail)('running off any side of the belfry under the shelling is a way out: ' + j.map((q) => q.join(' ')).join(', '));
      await page.evaluate(() => { MO.player.god = false; __mo.deploy(false); }); await page.waitForTimeout(1200); await page.waitForFunction(inPlay, null, { timeout: 120000 }); await page.evaluate(() => __mo.step(150)); }
    if (mission === 'radiomast') {      // the clock runs out while the mast's charge burns: the checkpoint that charge makes must be one you can come back in to
      const n = await page.evaluate(() => { const M = MO.mission, P = MO.player, E = MO.enemies, st = M.state_(), L = MO.level, Ms = L.targets[1], o = [], poll = MO.input.poll; MO.input.poll = () => {}; P.god = true;
        E.alerted = true; __mo.step(5); st.clock = 0.2; __mo.step(30); const shelled = st.barrage > 0; P.pos.set(Ms.x + 1.8, 0, Ms.z); const plant = (t) => { const inst = t.instant, by = t.fuse; t.fuse = 0.4; for (const [dx, dz] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) { if (t.planted) break; P.pos.set(t.x + dx, 0, t.z + dz); P.yaw = Math.atan2(dx, dz); MO.input.use = true; __mo.step(120); } MO.input.use = false; t.fuse = by; void inst; }; plant(Ms); __mo.step(30); const cp = JSON.stringify(MO.save.cp), kept = MO.save.cp.st;
        for (const old of [0, 1]) { MO.save.cp = JSON.parse(cp); if (old) { MO.save.cp.st.barrage = 1; MO.save.cp.st.clockOn = false; } M.resume(); M.begin(true); M.state = 'play'; let t = 0; for (; t < 45 && M.state === 'play'; t++) { E.clear(); P.hp = 100; __mo.step(30); } o.push(M.state, t, Math.round(M.state_().clock)); }
        // and the clock waits for a charge that is burning on the transmitter
        M.state_().clock = 1; L.targets[0].planted = true; L.targets[0].fuse = 5; __mo.step(120); const wait = M.state; MO.input.poll = poll; P.god = false; return { shelled: shelled, mast: !!Ms.destroyed, kept: kept.barrage, o: o, wait: wait }; });
      (n.shelled && n.mast && n.o[0] === 'play' && n.o[3] === 'play' && n.wait === 'play' ? pass : fail)('the mast blown under the barrage: you come back in and play on, from an old save too, and a burning charge stops the clock: ' + JSON.stringify(n));
      await page.evaluate(() => { __mo.deploy(false); }); await page.waitForTimeout(1200); await page.waitForFunction(inPlay, null, { timeout: 120000 }); await page.evaluate(() => __mo.step(150)); }
    if (mission === 'chateau') {      // the woods you start in: nobody sees you there while you listen, but the lawn is watched
      const n = await page.evaluate(() => { const P = MO.player, M = MO.mission, E = MO.enemies, seen = [0, 0]; P.god = true;
        for (const [k, s] of [[0, 1500], [1, 600]]) for (let r = 0; r < 3; r++) { M.begin(false); if (k) { M.state = 'play'; P.pos.set(-36, 0, -55); } for (let i = 0; i < s; i += 10) { __mo.step(10); if (E.onYou > 0) { seen[k]++; break; } } } return seen; });
      (n[0] === 0 && n[1] > 0 ? pass : fail)('stand 25 s where you start: seen ' + n[0] + ' times of 3 (none); out on the lawn: ' + n[1] + ' of 3 (some)');
      // a call or a shot on the lawn by the house brings the lawn's men, not the house's; one in a room brings that room; the safe's alarm brings them all
      const j = await page.evaluate(() => { const M = MO.mission, E = MO.enemies, P = MO.player, out = {}, up = () => { const o = { lawn: 0, house: 0, front: 0 }; for (const s of E.list) if (s.alive && s.state === 'combat' && s.post.part in o) o[s.post.part]++; return o; };
        const run = (name, phase, f) => { M.begin(false); M.state = 'play'; M.state_().phase = phase; P.pos.set(-34, 0, -75); f(); out[name] = up(); };
        run('call', 'park', () => E.shout(-20, -35, 26, -34, -75)); run('shot', 'park', () => MO.emit('shot', -20, -35)); run('room', 'house', () => E.shout(-14, -25, 26, -17, -28)); run('alarm', 'alarm', () => M.alarm(MO.level.targets.find((t) => t.id === 'S'))); return out; });
      (j.call.lawn > 1 && !j.call.house && !j.call.front && j.shot.lawn > 1 && !j.shot.house && !j.shot.front && j.room.house > 1 && j.room.house < 9 && !j.room.front && j.alarm.house > 12 && j.alarm.front === 3 ? pass : fail)('the house keeps to its posts until the safe goes up: who joins in on a call and a shot on the lawn, a call in a room, the alarm: ' + JSON.stringify(j));
      await page.evaluate(() => { MO.player.god = false; __mo.deploy(false); }); await page.waitForTimeout(1200); await page.waitForFunction(inPlay, null, { timeout: 120000 }); await page.evaluate(() => __mo.step(150)); }
    if (opt('diff')) await page.evaluate((d) => { MO.settings.diff = d; MO.applyDiff(); }, opt('diff')); await page.evaluate(installBot, [ROUTES[mission], SKILLS[skill]]);
    let last = '', stuck = 0, r = null, deaths = 0, end = 'ran out of time', why = null; const where = [];
    for (let k = 0; k < 900; k++) {
      r = await page.evaluate(() => { __mo.step(150); const B = window.__bot, P = MO.player, M = MO.mission; return { st: M.state, i: B.i, x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1), t: M.time | 0, kills: MO.enemies.kills, ph: M.state_ && M.state_() && M.state_().phase, hold: B.route[B.i] && (B.route[B.i][0] === 'hold' || B.route[B.i][0] === 'snipe') }; });
      if (r.st === 'dead') { deaths++; where.push((r.ph ? r.ph + ' ' : '') + 'step ' + r.i + ' (' + r.x + ', ' + r.z + ')'); if (deaths > 40) { end = 'died 40 times'; break; } await page.waitForTimeout(1700); await page.evaluate(() => __mo.deploy(true)); await page.waitForFunction(inPlay, null, { timeout: 120000 });      // (wait for the game, not for a fixed time: a loaded machine is slow to come back in)
        await page.evaluate(() => { const B = window.__bot, P = MO.player; B.path = null; B.spot = null; B.waitT = 0; B.rs = -1; let best = B.i, bd = 1e9, j0 = 0, j1 = B.route.length;      // carry on from the step nearest where it came back in
          const ph = MO.mission.state_().phase, m = ph === undefined ? -1 : B.route.findIndex((w) => w[0] === 'phase' && w[1] === ph);      // (within the part of the route for the phase it came back in to, if marked)
          if (m >= 0) { best = j0 = m + 1; const n = B.route.findIndex((w, j) => j > m && w[0] === 'phase'); if (n > 0) j1 = n; if (P.pos.y > 1) j1 = j0; }      // (up on something: the part's own steps from the first, which know the way down)
          B.route.forEach((w, j) => { if (j < j0 || j >= j1 || (j > B.i && m < 0) || typeof w[0] !== 'number') return; const d = Math.hypot(w[0] - P.pos.x, w[1] - P.pos.z); if (d < bd) { bd = d; best = j; } }); B.i = best; }); continue; }
      if (r.st === 'done') { end = 'done'; break; }
      if (r.st === 'pause') { end = 'the game paused itself at step ' + r.i + ' (' + r.x + ', ' + r.z + ')'; why = await page.evaluate(stall); break; }
      const key = r.i + '|' + r.x + '|' + r.z + '|' + r.kills; stuck = key === last ? stuck + 1 : 0; last = key;
      if (stuck > (r.hold ? 60 : 24)) { end = 'stuck at step ' + r.i + ' (' + r.x + ', ' + r.z + ')'; why = await page.evaluate(stall); break; }
    }
    (end === 'done' ? pass : fail)('walk: ' + end + ' after ' + (r ? r.t : 0) + ' s of play, ' + deaths + ' deaths'); if (where.length) console.log('       died at: ' + where.join('; ')); if (why) console.log('       what it saw: ' + JSON.stringify(why));
    await figures(page);
    const [gave, gaveAt] = await page.evaluate(() => [MO.enemies.gaveUp || 0, (window.__bot.gave || []).join('; ')]); if (gave > 3) fail('soldiers gave up trying to walk somewhere ' + gave + ' times: something is in their way that the path grid does not know about: ' + gaveAt); else if (gave) console.log('       soldiers gave up walking ' + gave + ' time(s): ' + gaveAt);
    const moErrs = await page.evaluate(() => MO.errors || []); if (errs.length || moErrs.length) fail('errors: ' + errs.concat(moErrs).slice(0, 3).join(' | '));
    await ctx.close();
  });
  await browser.close().catch(() => {}); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})();
