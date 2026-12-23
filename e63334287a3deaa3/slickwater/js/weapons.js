/*
 * Weapons (RP.Weapons): the numbers of every weapon and its place on the wheel. All names are invented. No gun is best at everything:
 * damage, rate, accuracy, reach and handling trade off, and heavy ones slow you down. The models are in gunmodels.js.
 *
 * dmg a bullet (or pellet; 100 is a person, the head counts three times, limbs half), rpm rounds a minute, spread degrees (hip, aimed),
 * recoil degrees a round (up, sideways), path the way it wanders sideways (PATHS), range m (full damage to the first, minFrac of it at
 * the second), reload s, aimTime s, weight (times your speed), mag and reserve rounds, shell what falls out (0 short brass, 1 long, 2 red hull).
 */
(function () {
  'use strict';
  var T = THREE;
  var W = RP.Weapons = {};
  W.CATS = ['melee', 'pistol', 'smg', 'rifle', 'shotgun', 'sniper', 'tool', 'throw'];
  W.CAT_NAMES = { melee: 'Melee', pistol: 'Pistols', smg: 'SMG', rifle: 'Rifles', shotgun: 'Shotguns', sniper: 'Sniper', tool: 'Tools', throw: 'Throwables' };

  W.DEFS = {
    // ---------------------------------------------------------------- melee (speed = swing time scale; reach m)
    fists:    { name: 'Fists', cat: 'melee', melee: true, dmg: 14, reach: 1.05, speed: 1, move: 'jab', recovery: 0.12, weight: 1, unarmed: true },
    knife:    { name: 'Folding Knife', cat: 'melee', melee: true, dmg: 34, reach: 1.15, speed: 1.25, move: 'stab', recovery: 0.1, weight: 1, quiet: true },
    bat:      { name: 'Slugger Bat', cat: 'melee', melee: true, dmg: 42, reach: 1.6, speed: 0.85, move: 'bigSwing', recovery: 0.35, weight: 0.97, knock: 1.6 },
    crowbar:  { name: 'Pry Bar', cat: 'melee', melee: true, dmg: 36, reach: 1.4, speed: 0.95, move: 'swing', recovery: 0.25, weight: 0.98, knock: 1.1 },
    hammer:   { name: 'Claw Hammer', cat: 'melee', melee: true, dmg: 40, reach: 1.15, speed: 1.0, move: 'chop', recovery: 0.28, weight: 0.99, knock: 0.9 },
    club:     { name: 'Nine Iron', cat: 'melee', melee: true, dmg: 30, reach: 1.75, speed: 0.95, move: 'bigSwing', recovery: 0.3, weight: 0.99, knock: 1.3 },
    machete:  { name: 'Cane Knife', cat: 'melee', melee: true, dmg: 48, reach: 1.35, speed: 0.9, move: 'chop', recovery: 0.32, weight: 0.98 },
    // ---------------------------------------------------------------- firearms
    corsa:    { name: 'Corsa 9', cat: 'pistol', dmg: 26, rpm: 400, mag: 15, reserve: 90, reload: 1.5, rtype: 'mag', spread: [2.4, 0.6], recoil: [1.7, 0.45], path: 0, range: [22, 55], minFrac: 0.55, aimTime: 0.16, weight: 1, oneHand: true, auto: false, snd: 'pistol', vel: 360 },
    hush:     { name: 'Hush 22', cat: 'pistol', dmg: 21, rpm: 330, mag: 10, reserve: 60, reload: 1.6, rtype: 'mag', spread: [2, 0.4], recoil: [0.8, 0.25], path: 0, range: [16, 40], minFrac: 0.5, aimTime: 0.19, weight: 1, oneHand: true, auto: false, snd: 'pistol', vel: 300, suppressed: true },
    bastion:  { name: 'Marrow .44', cat: 'pistol', dmg: 62, rpm: 120, mag: 6, reserve: 36, reload: 2.7, rtype: 'revolver', spread: [3.2, 0.45], recoil: [5.6, 1.1], path: 0, range: [28, 70], minFrac: 0.6, aimTime: 0.23, weight: 0.99, oneHand: true, auto: false, snd: 'revolver', vel: 420 },
    wren:     { name: 'Wren', cat: 'smg', dmg: 15, rpm: 1000, mag: 24, reserve: 168, reload: 1.6, rtype: 'mag', spread: [4.8, 2.5], recoil: [1.0, 0.95], path: 1, range: [10, 32], minFrac: 0.4, aimTime: 0.16, weight: 1, oneHand: true, auto: true, snd: 'smg', vel: 350 },
    vespa:    { name: 'Vespa SMG', cat: 'smg', dmg: 19, rpm: 760, mag: 32, reserve: 192, reload: 2.0, rtype: 'mag', spread: [4, 1.3], recoil: [0.8, 0.55], path: 2, range: [18, 48], minFrac: 0.45, aimTime: 0.21, weight: 0.98, auto: true, snd: 'smg', vel: 380 },
    tern:     { name: 'Tern Carbine', cat: 'rifle', dmg: 27, rpm: 680, mag: 30, reserve: 180, reload: 2.3, rtype: 'mag', spread: [3.8, 0.5], recoil: [1.05, 0.5], path: 3, range: [40, 120], minFrac: 0.6, aimTime: 0.27, weight: 0.95, auto: true, snd: 'rifle', vel: 880, shell: 1 },
    gale:     { name: 'Gale AR', cat: 'rifle', dmg: 36, rpm: 520, mag: 20, reserve: 120, reload: 2.5, rtype: 'mag', spread: [4.6, 0.35], recoil: [1.75, 0.75], path: 2, range: [55, 150], minFrac: 0.65, aimTime: 0.33, weight: 0.93, auto: true, snd: 'rifle2', vel: 900, zoom: 0.72, shell: 1 },
    breaker:  { name: 'Breaker Pump', cat: 'shotgun', dmg: 13, pellets: 9, rpm: 75, mag: 6, reserve: 42, reload: 0.5, rtype: 'shell', spread: [5, 2.9], recoil: [6.2, 1.3], path: 0, range: [8, 26], minFrac: 0.15, aimTime: 0.29, weight: 0.95, auto: false, pump: 0.6, snd: 'shotgun', vel: 380, shell: 2 },
    twinbore: { name: 'Twinbore Short', cat: 'shotgun', dmg: 15, pellets: 11, rpm: 320, mag: 2, reserve: 30, reload: 2.1, rtype: 'break', spread: [8.5, 7], recoil: [8.5, 2.2], path: 0, range: [4, 14], minFrac: 0.1, aimTime: 0.2, weight: 0.99, auto: false, snd: 'shotgun2', vel: 340, shell: 2 },
    longreach:{ name: 'Longreach', cat: 'sniper', dmg: 110, rpm: 50, mag: 5, reserve: 30, reload: 3.0, rtype: 'mag', spread: [9, 0.05], recoil: [6, 1], path: 0, range: [200, 400], minFrac: 0.8, aimTime: 0.48, weight: 0.9, auto: false, scope: true, bolt: 1.0, snd: 'sniper', vel: 900, shell: 1 },
    // the stun gun: one cartridge, two darts, eight metres. Whoever it hits is on the ground for some seconds, and nobody dies of it
    volt:     { name: 'Volt Stun Gun', cat: 'tool', taser: 5, dmg: 4, rpm: 60, mag: 1, reserve: 5, reload: 1.3, rtype: 'mag', spread: [1.4, 0.3], recoil: [0.6, 0.2], path: 0, range: [8, 8.1], reach: 8.5, minFrac: 1, aimTime: 0.15, weight: 1, oneHand: true, auto: false, snd: 'taser', vel: 60 },
    // ---------------------------------------------------------------- throwables (G to throw; dmg at the centre)
    frag:     { name: 'Frag Grenade', cat: 'throw', throw: 'frag', dmg: 130, radius: 6, fuse: 3.0, mag: 1, reserve: 4, weight: 1 },
    sticky:   { name: 'Door Charge', cat: 'throw', throw: 'sticky', dmg: 160, radius: 5, fuse: 0, mag: 1, reserve: 3, weight: 1 },
    smoke:    { name: 'Smoke Canister', cat: 'throw', throw: 'smoke', dmg: 0, radius: 7, fuse: 1.2, mag: 1, reserve: 3, weight: 1 },
    flash:    { name: 'Flash Can', cat: 'throw', throw: 'flash', dmg: 0, radius: 11, fuse: 1.5, mag: 1, reserve: 3, weight: 1 },
    brick:    { name: 'Brick', cat: 'throw', throw: 'brick', dmg: 38, radius: 0, fuse: 0, mag: 1, reserve: 3, weight: 1 },
    coin:     { name: 'Coin', cat: 'throw', throw: 'coin', dmg: 0, radius: 0, fuse: 0, mag: 1, reserve: 6, weight: 1 }
  };
  Object.keys(W.DEFS).forEach(function (k) { W.DEFS[k].id = k; });
  // where each round of a burst goes sideways (times recoil[1]): straight up, then a way you can learn; the round after the last goes on from half way
  W.PATHS = [[0, 0.3, -0.2, 0.35, -0.3], [0, 0.4, 0.8, 1, 0.8, 0.2, -0.5, -1, -1.1, -0.7, 0, 0.7, 1.1, 0.9], [0, 0.15, 0.45, 0.7, 0.6, 0.25, -0.2, -0.6, -0.8, -0.55, -0.1, 0.4, 0.75, 0.6], [0, -0.1, -0.35, -0.55, -0.4, 0, 0.45, 0.75, 0.85, 0.6, 0.1, -0.4, -0.7, -0.6]];
  W.path = function (d, n) { var p = W.PATHS[d.path || 0], L = p.length; return n < L ? p[n] : p[(L >> 1) + (n - L) % (L - (L >> 1))]; };
  W.byCat = function (cat) { return Object.keys(W.DEFS).filter(function (k) { return W.DEFS[k].cat === cat; }); };

  // ------------------------------------------------------------------ mods (found as pickups; fitted to the gun in hand)
  W.MODS = {
    suppressor: { name: 'Suppressor', cats: ['pistol', 'smg', 'rifle', 'sniper'], not: ['bastion', 'hush'] },
    extmag:     { name: 'Extended magazine', cats: ['pistol', 'smg', 'rifle'], not: ['bastion'] },
    scope:      { name: 'Marksman scope', cats: ['smg', 'rifle'], not: ['wren', 'gale'] },
    grip:       { name: 'Foregrip', cats: ['smg', 'rifle', 'shotgun'], not: ['twinbore', 'wren', 'breaker'] }
  };
  W.canFit = function (id, mod) { var d = W.DEFS[id], m = W.MODS[mod]; return !!(d && m && m.cats.indexOf(d.cat) >= 0 && m.not.indexOf(id) < 0); };
  // the weapon's numbers with its mods on (cached per combination). Each mod trades something:
  //   suppressor: quiet (guards hear it from 18 m, not 80), a little less damage and reach; one round in the head, or an
  //               unarmoured chest, kills somebody who has noticed nothing (ai.js, damage)
  //   extended magazine: half as many rounds again, a slower reload
  //   scope: tighter aimed fire and a closer view when aimed, slower to bring up
  //   foregrip: less climb and a steadier hip, a touch slower to aim
  var _eff = {};
  W.eff = function (id, mods) {
    var base = W.DEFS[id]; if (!mods) return base;
    var key = id + ':' + Object.keys(mods).filter(function (k) { return mods[k]; }).sort().join('+');
    if (_eff[key]) return _eff[key];
    var d = Object.create(base); d.mods = mods;
    if (mods.suppressor) { d.suppressed = true; d.dmg = Math.round(base.dmg * 0.92); d.range = [base.range[0] * 0.9, base.range[1] * 0.9]; }
    if (mods.extmag) { d.mag = Math.round(base.mag * 1.5); d.reload = base.reload * 1.12; }
    if (mods.scope) { d.spread = [base.spread[0], base.spread[1] * 0.55]; d.zoom = 0.62; d.aimTime = base.aimTime * 1.2; }
    if (mods.grip) { d.recoil = [base.recoil[0] * 0.72, base.recoil[1] * 0.8]; d.spread = [(d.spread || base.spread)[0] * 0.85, (d.spread || base.spread)[1]]; d.aimTime = (d.aimTime || base.aimTime) * 1.05; }
    return (_eff[key] = d);
  };
  // the models, and the parts fitted to them, are made in gunmodels.js
  W.model = function (id) { return RP.GunModels.build(id); };
  W.dress = function (g, mods) { return g && mods ? RP.GunModels.dress(g, mods) : g; };
})();
