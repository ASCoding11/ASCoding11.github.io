/*
 * Sitting down in a room (RP.Sit): a pew, a chair by the band, a seat in the theatre.
 *   RP.Sit.down(at, yaw, back, look)   the player sits: `at` {x, y, z} is where the feet are, facing yaw, the seat behind them (js/motion.js, 'sit'); `back`: where they
 *                                stand when they get up (where they stood, if left out: between two rows there is no room to stand); `look`: how far round the camera stands (left out: behind them; 2.4: it sees their face)
 *   RP.Sit.on                    { at, yaw, back } while they sit.   RP.Sit.up() gets them up; so do moving, jumping, fighting, a hit and being put somewhere else
 */
(function () {
  'use strict';
  var S = RP.Sit = { on: null }, UP = ['jump', 'fire', 'aim', 'melee', 'stealth', 'cover', 'throw', 'enter'];
  S.down = function (at, yaw, back, look) {
    var p = RP.G.player; if (!p || p.vehicle || !p.actor || !p.actor.act) return false;
    if (p.cur && p.cur !== 'fists' && RP.Player.equip) RP.Player.equip(p, 'fists', true); p.stealth = false;
    S.on = { at: { x: at.x, y: at.y, z: at.z }, yaw: yaw, back: back || { x: p.pos.x, y: p.pos.y, z: p.pos.z }, hp: p.hp, t: 0 }; hold(p); p.actor.act('sit', { fade: 0 }); RP.Cam.yaw = yaw + (look || 0); return true;
  };
  S.up = function () { var o = S.on, p = RP.G.player; if (!o) return; S.on = null; if (p.actor && p.actor.act) p.actor.act(null, { fade: 0 }); p.pos.set(o.back.x, o.back.y, o.back.z); if (p.vel) p.vel.set(0, 0, 0); };
  function hold(p) { var o = S.on; p.pos.set(o.at.x, o.at.y, o.at.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = o.yaw; }
  RP.sys.add('sit', { order: 72, step: function (dt) {
    var o = S.on, p = RP.G.player, I = RP.In; if (!o) return; o.t += dt || 0.033;
    if (p.vehicle || Math.hypot(p.pos.x - o.at.x, p.pos.z - o.at.z) > 2 || Math.abs(p.pos.y - o.at.y) > 2) { S.on = null; if (p.actor && p.actor.act) p.actor.act(null, { fade: 0 }); return; }   // (somebody put them somewhere else)
    if (p.hp < o.hp - 0.5 || o.t > 0.4 && (Math.hypot(I.move.x, I.move.y) > 0.3 || UP.some(function (a) { return I.pressed(a); }))) { S.up(); return; }
    o.hp = p.hp; hold(p);
  } });
})();
