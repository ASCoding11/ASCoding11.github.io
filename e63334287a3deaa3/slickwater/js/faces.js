/*
 * Faces that move (RP.Faces). Every body made by tools/people carries face shapes (MORPHS in tools/people/head.py); chars.js calls
 * RP.Faces.update(actor, dt) for people near enough to see. All of this is on the actor:
 *   a.say(x)          talk: a number of seconds, or a line of text (as long as it takes to say); a.say(0) stops
 *   a.setMood(m, k)   'calm' (default) 'happy' 'smug' 'worried' 'afraid' 'angry' 'sad' 'pain' 'focus' 'tired'; k 0..1.2
 *   a.wince(k)        something hurt: eyes shut, teeth bared, for a second or so, over the mood it has (a hit calls it, see flinch in chars.js)
 *   a.lookAt(v|null)  a point in the world (a THREE.Vector3, may move) the eyes go to first, and the head a little after
 * Left alone, people blink, their eyes jump about in small steps, and now and then they glance to a side.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, F = RP.Faces = { on: true };
  var MOOD = {
    calm: {}, happy: { smile: 0.62, squint: 0.42, browUp: 0.12 }, smug: { smirk: 0.7, squint: 0.3, browUp: 0.1 },
    worried: { browSad: 0.75, press: 0.3, stretch: 0.12 }, afraid: { browUp: 0.6, browSad: 0.6, wide: 0.75, jaw: 0.22, stretch: 0.5 },
    angry: { browDown: 0.95, squint: 0.4, press: 0.45, sneer: 0.3 }, sad: { browSad: 0.9, frown: 0.55, lids: 0.18 },
    pain: { browDown: 0.8, squint: 0.95, blink: 0.35, stretch: 0.5, upper: 0.5, jaw: 0.2, sneer: 0.5 }, focus: { browDown: 0.35, squint: 0.3, press: 0.15 }, tired: { lids: 0.3, browSad: 0.2, frown: 0.15 }
  };
  // the shapes a mouth goes through in talk: open vowels, narrow and round ones, lips together, teeth on the lip
  var SAY = [
    { jaw: 0.55, lower: 0.25, upper: 0.12 }, { jaw: 0.32, stretch: 0.32, upper: 0.2, lower: 0.2 }, { jaw: 0.16, stretch: 0.42, lower: 0.25, upper: 0.12 }, { jaw: 0.38, funnel: 0.55 },
    { jaw: 0.16, pucker: 0.6, funnel: 0.2 }, { press: 0.75 }, { jaw: 0.06, lower: 0.12, press: 0.3 }, { jaw: 0.13, upper: 0.16, lower: 0.3 }, { jaw: 0.24, lower: 0.22, funnel: 0.15 }];
  var VOWEL = [0, 1, 2, 3, 4, 8], CONS = [5, 6, 7, 2], rnd = function (a, b) { return a + Math.random() * (b - a); };
  var _p = new T.Vector3(), _q = new T.Quaternion(), _f = new T.Vector3();

  function make(a) {
    var m = null; a.meshes.forEach(function (o) { if (o.morphTargetInfluences && o.morphTargetDictionary && o.morphTargetDictionary.blink != null) m = o; });
    if (!m) return (a._face = false);
    var i = m.skeleton.bones.indexOf(a.bones.Head), rest = new T.Quaternion(); if (i >= 0) rest.setFromRotationMatrix(new T.Matrix4().extractRotation(m.skeleton.boneInverses[i]));
    var f = a._face = { m: m, ix: m.morphTargetDictionary, v: {}, rest: rest, mood: MOOD.calm, k: 1, talk: 0, seg: 0, segT: 0, to: SAY[5], amp: 1, stress: 0,
      blinkT: rnd(0.3, 4), blink: 0, jumpT: 0, ex: 0, ey: 0, tx: 0, ty: 0, look: null, side: 0, sideT: rnd(3, 9), hx: 0, hy: 0, browT: 0, brow: 0, ow: 0, owT: 0, owK: 0 };
    for (var k in f.ix) f.v[k] = 0;
    return f;
  }
  F.of = function (a) { return a._face == null ? make(a) : a._face; };

  F.update = function (a, dt) {
    var f = F.of(a); if (!f || !F.on) return; var v = f.v, inf = f.m.morphTargetInfluences, k, w = {}, dead = !!a.dead;
    for (k in v) w[k] = 0;
    for (k in f.mood) if (w[k] != null) w[k] += f.mood[k] * f.k;
    // ---- talk: a syllable at a time, a consonant and then a vowel, some louder than others, with short stops for breath
    if (f.talk > 0 && !dead) {
      f.talk -= dt; f.segT -= dt;
      if (f.segT <= 0) {
        f.seg++;
        if (f.pause) { f.pause = false; f.stress = rnd(0.7, 1.15); }
        if (Math.random() < 0.055) { f.pause = true; f.to = SAY[6]; f.segT = rnd(0.18, 0.5); f.amp = 0.5; }
        else if (f.seg & 1) { f.to = SAY[CONS[Math.random() * CONS.length | 0]]; f.segT = rnd(0.05, 0.09); f.amp = 1; }
        else { f.to = SAY[VOWEL[Math.random() * VOWEL.length | 0]]; f.segT = rnd(0.08, 0.17); f.amp = f.stress * rnd(0.6, 1.1); if (Math.random() < 0.13) f.brow = rnd(0.2, 0.6); }
      }
      for (k in f.to) if (w[k] != null) w[k] += f.to[k] * f.amp;
      w.smile *= 0.7; w.press *= f.to.press ? 1 : 0.3;
    }
    f.brow = Math.max(0, f.brow - dt * 1.3); w.browUp += f.brow * 0.6;
    // ---- pain: there at once, held for a moment, and slow to go; what the face was doing comes back from under it
    var ow = 0, shut = 0;
    if (f.ow > 0 && !dead) {
      f.ow -= dt; f.owT += dt; ow = f.owK * Math.min(1, f.ow / 0.7);
      for (k in v) w[k] += ((MOOD.pain[k] || 0) - w[k]) * ow;
      shut = f.owK * M.clamp(Math.min(f.owT / 0.05, (0.42 - f.owT) / 0.16), 0, 1);
    }
    // ---- where the eyes go: what they look at, small jumps about it, and now and then a glance to a side
    var gx = 0, gy = 0;
    if (f.look && !dead) {
      a.bones.Head.getWorldQuaternion(_q).multiply(f.rest); a.bones.Head.getWorldPosition(_p); _p.y += 0.07; _f.subVectors(f.look, _p).applyQuaternion(_q.invert());
      gx = Math.atan2(_f.x, _f.z); gy = Math.atan2(_f.y, Math.hypot(_f.x, _f.z)); if (Math.abs(gx) > 1.5) gx = gy = 0;
    } else if ((f.sideT -= dt) < 0) { f.side = f.side ? 0 : rnd(-0.36, 0.36); f.sideT = f.side ? rnd(0.5, 1.6) : rnd(2.5, 9); f.jumpT = 0; }
    if (!f.look) gx += f.side;
    f.jumpT -= dt;
    if (f.jumpT <= 0) { f.tx = rnd(-0.035, 0.035); f.ty = rnd(-0.022, 0.022); f.jumpT = rnd(0.25, 1.3); }
    var X = M.clamp(gx + f.tx, -0.5, 0.5), Y = M.clamp(gy + f.ty, -0.35, 0.3), far = Math.abs(X - f.ex) + Math.abs(Y - f.ey);
    if (far > 0.3 && f.blink <= 0 && Math.random() < 0.3) f.blinkT = 0;
    var step = 9 * dt; f.ex += M.clamp(X - f.ex, -step, step); f.ey += M.clamp(Y - f.ey, -step, step); w.eyeX = f.ex; w.eyeY = f.ey;
    // ---- blinks: down fast, up slower, sometimes two
    f.blinkT -= dt; if (f.blinkT <= 0 && f.blink <= 0) { f.blink = 0.24; f.blinkT = Math.random() < 0.12 ? 0.32 : rnd(1.8, 6); }
    var b = 0; if (f.blink > 0) { var t = 0.24 - f.blink; b = t < 0.07 ? t / 0.07 : t < 0.11 ? 1 : Math.max(0, 1 - (t - 0.11) / 0.13); f.blink -= dt; }
    if (dead) { b = 0.7; w = { blink: 0, jaw: 0.25 }; } else if (a.asleep) b = 1;
    var lids = f.mood.lids ? f.mood.lids * f.k : f.mood.wide || f.mood.browUp > 0.5 ? 0 : 0.11;     // (at rest a lid lies over the top of the iris: a whole iris stares)
    w.blink = Math.max(b, Math.min(1, (w.blink || 0) + lids), shut); if (w.wide) w.wide *= 1 - b;
    for (k in v) { var x = w[k] || 0, r = k === 'blink' || k === 'eyeX' || k === 'eyeY' ? 1 : 1 - Math.exp(-dt * (ow && f.owT < 0.25 || f.talk > 0 && MOUTH[k] ? 26 : 7)); v[k] += (x - v[k]) * r; }
    if (F.pose) for (k in F.pose) v[k] = F.pose[k];
    for (k in v) inf[f.ix[k]] = v[k];
  };
  var MOUTH = { jaw: 1, stretch: 1, upper: 1, lower: 1, funnel: 1, pucker: 1, press: 1 };
  // the head's own share of a look (radians, + left and + up), for chars.js to add to its aim; it follows the eyes
  F.head = function (a, dt) {
    var f = F.of(a), x = 0, y = 0; if (!f) return null;
    if (f.look && !a.dead) { a.root.updateMatrixWorld(); a.bones.Head.getWorldPosition(_p); _f.subVectors(f.look, _p); var w = Math.atan2(_f.x, _f.z) - worldYaw(a.root); w = M.wrap(w); if (Math.abs(w) < 2.2) { x = M.clamp(w * 0.8, -1.05, 1.05); y = M.clamp(Math.atan2(_f.y, Math.hypot(_f.x, _f.z)) * 0.7, -0.5, 0.45); } }
    if (f.talk > 0 && !f.pause) { y += Math.sin((f.nt = (f.nt || 0) + dt * 5.1)) * 0.018 + f.brow * 0.05; x += Math.sin(f.nt * 0.43) * 0.03; }
    f.hx = M.damp(f.hx, x, 5, dt); f.hy = M.damp(f.hy, y, 5, dt); return f;
  };
  function worldYaw(o) { var e = o.matrixWorld.elements; return Math.atan2(e[8], e[10]); }

  var AP = RP.Chars.Actor.prototype;
  AP.say = function (x, mood) { var f = F.of(this); if (!f) return 0; if (mood && this.setMood) this.setMood(mood); var s = typeof x === 'string' ? Math.max(0.6, x.length / 15.5) : +x || 0; f.talk = s; f.segT = 0; f.pause = false; f.stress = 1; return s; };
  AP.setMood = function (m, k) { var f = F.of(this); if (f) { f.mood = MOOD[m] || MOOD.calm; f.k = k == null ? 1 : k; } };
  AP.wince = function (k) { var f = F.of(this); if (!f) return; f.owK = M.clamp(k, f.ow > 0 ? f.owK * Math.min(1, f.ow / 0.7) : 0, 1); f.ow = 0.8 + 0.8 * f.owK; f.owT = 0; };
  AP.lookAt = function (v) { var f = F.of(this); if (f) { f.look = v || null; f.jumpT = 0; } };
  AP.look = AP.lookAt; AP.mood = AP.setMood;      // (the names DESIGN.md uses)
  F.MOODS = Object.keys(MOOD);
})();
