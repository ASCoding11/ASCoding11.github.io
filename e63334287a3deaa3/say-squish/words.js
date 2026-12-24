/*
 * Say Squish!: what gets written on the photos (window.SQWords). The same photo gets the same words on every phone: the choice comes from
 * the photo's own numbers, never from Math.random. {a} and {b} are names. All lines are our own.
 */
(function (G) {
  'use strict';
  var T = {
    flat: ['{a} came in at half height.', '{a}, freshly ironed.', 'Someone stood on {a}. Twice.', '{a} is now a rug.', '{a} by {b}. Mixed media, floor.', 'We asked {a} to squeeze in.'],
    down: ['{a}, moments after "watch this".', '{a} takes a lie down.', 'Gravity 1, {a} 0.', '{a} saw the ceiling. Nice ceiling.', 'The floor would like to thank {a}.', '{a} was told to look natural.'],
    air: ['{a} left the ground and the plan.', '{a} thought it was a video.', 'Not pictured: {a} landing.', '{a}, seconds from regret.', 'Nobody told {a} to jump.'],
    hid: ['{a} is behind {b}. Honest.', 'Lovely photo of the back of {b}, says {a}.', '{b} makes a better door than a window, {a}.', 'If you look closely you still can\'t see {a}.', 'Somewhere in here: {a}.'],
    ouch: ['{a} heard "squish" and took it badly.', '{a} was fine until just now.', '{b} says it was an accident.', '{a} would like to speak to a teacher.'],
    out: ['{a} almost made it.', 'Best foot forward, {a}.', '{a}\'s good side: the left edge.', 'The camera cut {a}. It was nothing personal.'],
    off: ['{a} has left the stage. Quickly.', '{a} is not in this one. Listen for the crash.', 'Thump. That was {a}.'],
    tired: ['{a} has been smiling since Tuesday.', '{a}\'s cheeks have resigned.'],
    grin: ['{a} practised this in the mirror.', 'One for {a}\'s fridge.', '{a} woke up like this.', 'Teeth by {a}.', '{a} found the light.'],
    all: ['A nice one! Quick, frame it.', 'Everyone behaved. Suspicious.', 'Nobody was hurt in this picture.'],
    none: ['A lovely picture of the backdrop.', 'Nobody turned up.', 'Wall, floor. Lovely.']
  };
  function pick(l, n) { return l[Math.abs(n) % l.length]; }
  // the funniest true thing about a photo: { t: words, a, b } (a and b are places in the list of players, or -1)
  // used: { kind: how often it has been said this show, line: true }, so the album doesn't tell one joke six times
  function caption(pic, salt, used) {
    used = used || {}; var best = null, seen = 0, good = 0, n = salt || 0; pic.at.forEach(function (p, i) { n += Math.round(Math.abs(p.x) * 97 + p.z * 31) * (i + 3); });
    function offer(k, v, a, b) { v -= (used[k] || 0) * 0.7; if (!best || v > best.v) best = { k: k, v: v, a: a, b: b == null ? -1 : b }; }
    pic.at.forEach(function (p, i) {
      var r = pic.rows[i], q = ((n * (i + 7)) % 13) / 26, inn = r.out < 0.7; if (r.see > 0.5) seen++; if (r.see > 0.7 && r.smile > 0.7) good++;
      if (p.off) offer('off', 2.2 + q, i); else if (p.flat > 0.25 && inn) offer('flat', 3.6 + q, i, r.by); else if (p.down > 0.15 && inn) offer('down', 3.4 + q, i, r.by); else if (p.air && inn) offer('air', 2.9 + q, i, r.by);
      else if (r.by >= 0 && r.see < 0.3 && inn) offer('hid', 2.6 + q, i, r.by); else if (p.ouch > 0 && inn && r.see > 0.4) offer('ouch', 2.3 + q, i, r.by); else if (r.out > 0.35 && r.out < 0.95) offer('out', 1.9 + q, i); else if (r.see > 0.7 && p.held > 2) offer('tired', 2.4 + q, i); else if (r.see > 0.9 && r.smile > 0.9) offer('grin', 1.2 + q, i);
    });
    if (!seen) offer('none', 9, -1); else if (good === pic.at.length) offer('all', 9, -1); if (!best) best = { k: 'all', a: -1, b: -1 };
    var l = T[best.k]; if (best.b < 0) l = l.filter(function (s) { return s.indexOf('{b}') < 0; }); used[best.k] = (used[best.k] || 0) + 1; for (var i = 0; i < l.length && used[pick(l, n)]; i++) n++; var t = pick(l, n); used[t] = 1; return { t: t, a: best.a, b: best.b, k: best.k };
  }
  // one or two words for one person in a photo
  function tag(p, r) {
    if (p.off) return 'Fell off!'; if (r.see < 0.1) return r.out > 0.6 ? 'Not in it' : 'Hidden'; if (p.flat > 0.2) return 'Pancake'; if (p.down > 0.1) return 'Timber!'; if (p.air) return 'Airborne'; if (r.star && r.pts >= 150) return 'Star shot!'; if (r.pts >= 92) return 'Perfect!'; if (p.ouch > 0) return 'Oof!'; if (r.see > 0.6 && r.smile < 0.35) return 'No smile'; if (r.out > 0.4) return 'Half in'; if (r.see < 0.55) return 'Peekaboo'; return 'Nice';
  }
  G.SQWords = { T: T, caption: caption, tag: tag }; if (typeof module === 'object' && module.exports) module.exports = G.SQWords;
})(typeof window === 'object' ? window : globalThis);
