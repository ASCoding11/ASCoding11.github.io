/*
 * Weapons (RP.Weapons): the stats of every weapon, its wheel category, and the parts that can be fitted to it. (Models: gunmodels.js.)
 * All names are invented. Balance rule: no weapon is best at everything (see README: damage x rate x accuracy x
 * range x handling trade off against each other, and heavier weapons slow you down).
 *
 * Stat units: dmg per bullet (or per pellet), rpm rounds a minute, spread degrees (hip / aimed), recoil degrees per
 * shot (up, side random), recover degrees a second, range m (full damage up to r0, falls to minFrac at r1),
 * reload s, aimTime s (handling), weight (speed multiplier), mag/reserve rounds.
 */
(function () {
  'use strict';
  var W = RP.Weapons = {};
  W.CATS = ['melee', 'pistol', 'smg', 'rifle', 'shotgun', 'sniper', 'heavy', 'throw'];
  W.CAT_NAMES = { melee: 'Melee', pistol: 'Pistols', smg: 'SMG', rifle: 'Rifles', shotgun: 'Shotguns', sniper: 'Sniper', heavy: 'Heavy', throw: 'Throwables' };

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
    corsa:    { name: 'Corsa 9', cat: 'pistol', dmg: 24, rpm: 360, mag: 15, reserve: 90, reload: 1.5, rtype: 'mag', spread: [2.6, 0.7], recoil: [1.5, 0.6], recover: 22, range: [22, 55], minFrac: 0.55, aimTime: 0.16, weight: 1, oneHand: true, auto: false, snd: 'pistol', vel: 360 },
    bastion:  { name: 'Bastion .44', cat: 'pistol', dmg: 58, rpm: 110, mag: 6, reserve: 36, reload: 2.6, rtype: 'revolver', spread: [3.2, 0.5], recoil: [5.2, 1.2], recover: 14, range: [28, 70], minFrac: 0.6, aimTime: 0.22, weight: 0.99, oneHand: true, auto: false, snd: 'revolver', vel: 420 },
    vespa:    { name: 'Cicada SMG', cat: 'smg', dmg: 17, rpm: 820, mag: 32, reserve: 192, reload: 1.9, rtype: 'mag', spread: [4.2, 1.6], recoil: [0.85, 0.65], recover: 18, range: [16, 45], minFrac: 0.45, aimTime: 0.2, weight: 0.98, auto: true, snd: 'smg', vel: 380 },
    tern:     { name: 'Tern Carbine', cat: 'rifle', dmg: 27, rpm: 640, mag: 30, reserve: 180, reload: 2.3, rtype: 'mag', spread: [3.8, 0.55], recoil: [1.1, 0.55], recover: 15, range: [40, 120], minFrac: 0.6, aimTime: 0.27, weight: 0.95, auto: true, snd: 'rifle', vel: 880 },
    gale:     { name: 'Gale AR', cat: 'rifle', dmg: 33, rpm: 560, mag: 25, reserve: 150, reload: 2.5, rtype: 'mag', spread: [4.6, 0.45], recoil: [1.6, 0.8], recover: 13, range: [55, 150], minFrac: 0.62, aimTime: 0.32, weight: 0.93, auto: true, snd: 'rifle2', vel: 900 },
    breaker:  { name: 'Breaker Pump', cat: 'shotgun', dmg: 13, pellets: 9, rpm: 70, mag: 6, reserve: 42, reload: 0.5, rtype: 'shell', spread: [6.5, 4.6], recoil: [6.5, 1.6], recover: 12, range: [7, 24], minFrac: 0.15, aimTime: 0.3, weight: 0.95, auto: false, pump: 0.55, snd: 'shotgun', vel: 380 },
    twinbore: { name: 'Twinbore', cat: 'shotgun', dmg: 15, pellets: 10, rpm: 300, mag: 2, reserve: 30, reload: 2.2, rtype: 'break', spread: [7.5, 5.5], recoil: [8, 2], recover: 10, range: [6, 20], minFrac: 0.12, aimTime: 0.28, weight: 0.96, auto: false, snd: 'shotgun2', vel: 360 },
    longreach:{ name: 'Longreach', cat: 'sniper', dmg: 110, rpm: 48, mag: 5, reserve: 30, reload: 3.0, rtype: 'mag', spread: [9, 0.05], recoil: [6, 1], recover: 6, range: [200, 400], minFrac: 0.8, aimTime: 0.5, weight: 0.9, auto: false, scope: true, bolt: 1.0, snd: 'sniper', vel: 900 },
    mauler:   { name: 'Mauler LMG', cat: 'heavy', dmg: 29, rpm: 700, mag: 100, reserve: 300, reload: 5.2, rtype: 'belt', spread: [6.5, 1.5], recoil: [1.0, 1.0], recover: 9, range: [50, 130], minFrac: 0.6, aimTime: 0.55, weight: 0.82, auto: true, snd: 'mg', vel: 850 },
    thumper:  { name: 'Thumper GL', cat: 'heavy', proj: 'grenade', dmg: 120, radius: 5.5, rpm: 60, mag: 1, reserve: 10, reload: 1.6, rtype: 'single', spread: [2, 0.8], recoil: [4, 1], recover: 8, range: [0, 0], aimTime: 0.4, weight: 0.88, auto: false, snd: 'gl', vel: 34 },
    hornet:   { name: 'Hornet RL', cat: 'heavy', proj: 'rocket', dmg: 220, radius: 6.5, rpm: 30, mag: 1, reserve: 5, reload: 2.8, rtype: 'single', spread: [3, 0.3], recoil: [6, 1], recover: 6, range: [0, 0], aimTime: 0.6, weight: 0.85, auto: false, snd: 'rl', vel: 55 },
    // ---------------------------------------------------------------- throwables (G to throw; dmg at the centre)
    frag:     { name: 'Frag Grenade', cat: 'throw', throw: 'frag', dmg: 130, radius: 6, fuse: 3.0, mag: 1, reserve: 4, weight: 1 },
    sticky:   { name: 'Sticky Charge', cat: 'throw', throw: 'sticky', dmg: 160, radius: 5, fuse: 0, mag: 1, reserve: 3, weight: 1 },
    smoke:    { name: 'Smoke Canister', cat: 'throw', throw: 'smoke', dmg: 0, radius: 7, fuse: 1.2, mag: 1, reserve: 3, weight: 1 }
  };
  Object.keys(W.DEFS).forEach(function (k) { W.DEFS[k].id = k; });
  W.byCat = function (cat) { return Object.keys(W.DEFS).filter(function (k) { return W.DEFS[k].cat === cat; }); };

  // ------------------------------------------------------------------ mods (found as pickups; fitted to the gun in hand)
  W.MODS = {
    suppressor: { name: 'Suppressor', cats: ['pistol', 'smg', 'rifle', 'sniper'], not: ['bastion'] },
    extmag:     { name: 'Extended magazine', cats: ['pistol', 'smg', 'rifle'], not: ['bastion'] },
    scope:      { name: 'Marksman scope', cats: ['smg', 'rifle'], not: [] },
    grip:       { name: 'Foregrip', cats: ['smg', 'rifle', 'shotgun', 'heavy'], not: ['twinbore', 'hornet', 'thumper'] }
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
  // the models themselves are in gunmodels.js; dress puts the mods on one
  W.model = function (id) { return RP.GunModels.build(id); };
  W.dress = function (g, mods) { return g && mods ? RP.GunModels.fit(g, mods) : g; };
})();
