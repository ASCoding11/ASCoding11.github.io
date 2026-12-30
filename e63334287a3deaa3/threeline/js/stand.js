/*
 * How a body stands about (TL.Stand): on top of the captured standing move, which keeps the hands and feet honest, it breathes, puts its weight on one leg
 * and then the other, and looks about, each hero in their own way.
 *   s = TL.Stand(actor, way)   the actor then calls s.frame(dt, at ease 0..1, looking 0..1), s.top(turn) for the chest, arms and head, and s.hips(turn, out) once the feet are measured
 * Nothing repeats and nothing swings to and fro on a clock: a breath goes in quicker than it comes out and rests before the next, weight is moved and then
 * kept there, eyes go somewhere, stay, and come back. Every length and size is a new one each time.
 *   way.stand = { pose: the hero's own stance (js/poses.js), full: how much of it, base: the captured move under it, habits: [clips, in turn], wait: [first after, then every] seconds, air: [seconds a breath, how deep],
 *                 side: how far the hips go (m), keep: [least, most] seconds on a leg, go: seconds to get there, bob: how deep the knees give on the way,
 *                 tilt: how far the hips tip, look: [aside, up] how far, every: [least, most] seconds between looks, held: [least, most], quick: seconds a look takes }
 *   way.stand.guard = { pose, full, fist: how far the hands close, air, side, keep, go, bob: as above, walk: how much of the arms' guard
 *     they give up on the move (.35 if left out) }: how they square up to an enemy. The gangs' men use it too (js/foes.js, WAY).
 *   s.mine, -1 to 1: how this one's shoulders and arms are set, for people who share a stance (0 for the heroes)
 */
(function () {
  'use strict';
  var M = TL.M;
  function between(a) { return a[0] + (a[1] - a[0]) * Math.random(); }
  function breath(u) { return u < .36 ? M.smooth(u / .36) : u < .86 ? 1 - M.smooth((u - .36) / .5) : 0; }

  TL.Stand = function (actor, way) {
    var W = way.stand, E = W.guard, K = W, S = { mine: 0, w: 0, s: 0, g: 0, x: 0, dip: 0, tilt: 0, air: 0, yaw: 0, up: 0, way: W };
    var hands = actor.fists = { l: 0, r: 0 };   // how far he closes his hands facing somebody (js/chars.js)
    var bu = Math.random(), bl = W.air[0], bd = W.air[1], bd0 = bd;
    var leg = Math.random() < .5 ? -1 : 1, from = 0, to = 0, mt = 9, md = 1, stay = .3, bob = 0;
    var y0 = 0, y1 = 0, p0 = 0, p1 = 0, lt = 9, ld = 1, next = between([.6, 1.6]), away = false, lookW = 0, chest = 0, hang = 0, hv = 0, turn = 0, tv = 0;
    actor._idleN = W.base; // (first of the layers, so everything he does goes over them: the legs and hips, and the rest, which makes way for a habit or his hand would never reach the sleeve he brushes)
    var own = ['lower', 'upper'].map(function (k) { var l = actor.layer(k === 'lower' ? 'stand' : 'standTop', { pose: TL.Poses.P[W.pose], rate: 99, to: 0, mask: TL.Chars.MASK[k] }); l.smooth = false; return l; }), busy = 0;
    var fight = ['lower', 'upper'].map(function (k) { var l = actor.layer(k === 'lower' ? 'guard' : 'guardTop', { pose: TL.Poses.P[E.pose], rate: 99, to: 0, mask: TL.Chars.MASK[k] }); l.smooth = false; return l; });

    // ready: facing an enemy 0..1, go: how far he is walking 0..1, hit: how much of him a blow, a dodge or a stumble has
    // (he looks about him only when there is nobody to face: in his guard his eyes stay on them)
    S.frame = function (dt, ease, look, ready, go, hit) {
      S.s = M.approach(S.s, ease, ease > S.s ? 1.8 : 7, dt); S.g = M.approach(S.g, ready, ready > S.g ? 5 : 7, dt);
      var g = M.smooth(S.g) * (1 - hit); fight[0].w = fight[0].to = g * (1 - go) * E.full; fight[1].w = fight[1].to = g * (1 - (E.walk == null ? .35 : E.walk) * go) * E.full;
      S.blade = (E.blade || 0) * Math.PI / 180 * fight[1].w;   // (side-on in his guard: the chest stays so on the move, or the head, which looks back over the shoulder, looks past them)
      hands.l = hands.r = M.smooth(S.g) * E.fist;
      g *= 1 - go; S.w = Math.max(S.s, g); K = g > S.s ? E : W; ease = Math.max(ease, ready * (1 - go) * (1 - hit)); var eyes = ease * look * (1 - .94 * S.g); lookW = M.approach(lookW, eyes, eyes > lookW ? 2 : 6, dt); busy = M.approach(busy, look ? 0 : 1, look ? 1.1 : 2, dt);
      own[0].w = own[0].to = M.smooth(S.s) * W.full; own[1].w = own[1].to = own[0].w * (1 - .9 * M.smooth(busy));
      bu += dt / bl; if (bu >= 1) { bu -= 1; bl = K.air[0] * (.88 + Math.random() * .3); bd0 = bd; bd = K.air[1] * (.75 + Math.random() * .5); }
      S.air = breath(bu) * M.lerp(bd0, bd, M.sat(bu / .3));
      if (ease < .5) { stay = Math.min(stay, .5); if (S.w < .01) { from = to = S.x = 0; mt = 9; y0 = y1 = p0 = p1 = 0; away = false; next = between([.6, 1.6]); hang = hv = turn = tv = 0; } return; }
      // the weight: over one leg, then the other, now and then only settling on the one it is on
      if (mt >= md && (stay -= dt) <= 0) {
        if (Math.random() > .18) leg = -leg; from = S.x; to = leg * K.side * (.55 + Math.random() * .45); mt = 0; md = K.go * (.85 + Math.random() * .4); stay = between(K.keep); bob = K.bob * (.5 + Math.random() * .5) * Math.min(1, Math.abs(to - from) / K.side);
      }
      var x0 = S.x, u; if (mt < md) { mt = Math.min(md, mt + dt); u = mt / md; S.x = M.lerp(from, to, M.smooth(u)); S.dip = bob * (u < .4 ? M.smooth(u / .4) : 1 - M.smooth((u - .4) / .6)); } else S.dip = 0;
      S.tilt = S.x / W.side * W.tilt;
      // the arms hang: they come after the shoulders and swing past a little
      hv += ((x0 - S.x) / Math.max(dt, .004) * 1.1 - hang * 46 - hv * 5.5) * Math.min(dt, .04); hang = M.clamp(hang + hv * Math.min(dt, .04) * 1.6, -.12, .12);
      // where the eyes go
      if (lt >= ld && (next -= dt) <= 0) {
        y0 = S.yaw; p0 = S.up; away = !away || Math.random() < .25; lt = 0; ld = W.quick * (.85 + Math.random() * .4);
        if (away) { var a = (.45 + .55 * Math.random()) * W.look[0]; y1 = (y0 > .05 ? -1 : y0 < -.05 ? 1 : Math.random() < .5 ? -1 : 1) * a; p1 = (Math.random() * 1.5 - .5) * W.look[1]; next = between(W.held); } else { y1 = p1 = 0; next = between(W.every); }
      }
      if (lt < ld) { lt = Math.min(ld, lt + dt); u = M.smooth(lt / ld); S.yaw = M.lerp(y0, y1, u); S.up = M.lerp(p0, p1, u); }
      tv += ((S.yaw * .3 - turn) * 26 - tv * 8.5) * Math.min(dt, .04); turn += tv * Math.min(dt, .04);   // the chest comes round after the head
    };

    // chest, shoulders, arms and head. turn(bone, axis 0 to the left | 1 ahead | 2 up, how far)
    S.top = function (rot) {
      var w = S.w, a = S.air * w, i, s, k; if (w < .002) return;
      rot('spine_02', 0, -a * .35); rot('spine_03', 0, -a * .65); rot('neck_01', 0, a * .55);
      for (i = 0; i < 2; i++) { s = i ? '_r' : '_l'; k = i ? -1 : 1; rot('clavicle' + s, 1, k * a * .9); rot('upperarm' + s, 1, -k * a * .55 + (hang + (k * S.x > 0 ? k * .025 : 0) * Math.abs(S.x) / W.side) * w); rot('lowerarm' + s, 0, -a * .5 - Math.abs(hang) * .5 * w); }
      // (one of many who share a stance: his own set of the shoulders and arms, the head turned back so his eyes stay where they were)
      if (S.mine) { k = S.mine * w; rot('spine_03', 2, k * .09); rot('spine_03', 1, k * .035); rot('neck_01', 2, -k * .09); rot('neck_01', 1, -k * .035); rot('upperarm_l', 1, k * .07); rot('upperarm_r', 1, k * .05); }
      k = lookW; if (k < .002) return;
      rot('spine_02', 2, turn * k); rot('neck_01', 2, (S.yaw - turn) * .4 * k); rot('Head', 2, (S.yaw - turn) * .6 * k); rot('neck_01', 0, -S.up * .4 * k); rot('Head', 0, -S.up * .6 * k); rot('Head', 1, S.yaw * -.1 * k);
    };
    // the hips over the leg, tipped down on the free side, the back bent the other way to keep the head over the feet
    S.hips = function (rot, near) { var t = S.tilt * S.w * near; if (Math.abs(t) < .0005) return; rot('pelvis', 1, t); rot('spine_01', 1, -t * .9); rot('spine_02', 1, -t * .7); rot('neck_01', 1, t * .45); };
    return S;
  };
})();
