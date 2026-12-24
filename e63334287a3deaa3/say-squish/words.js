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
    none: ['A lovely picture of the backdrop.', 'Nobody turned up.', 'Wall, floor. Lovely.'],
    // Not Me!
    found: ['{a} hid in plain sight.', 'There you are, {a}.', '{a}, master of standing there.', 'Case closed. It was {a}.'],
    gone: ['{a} was never here.', '{a} has an alibi.', 'Not pictured: {a}.', '{a} has gone very quiet.'],
    behind: ['{a} is using {b} as a wall.', '{b} makes a lovely curtain, says {a}.', '{a} is not behind {b}. Stop looking.', '{b} has been framed by {a}.'],
    // Do As I Say
    rebel: ['Everyone did it except {a}.', '{a} does things their own way.', 'One of these is not like the others, {a}.'],
    deaf: ['{a} heard something else.', '{a} was thinking about lunch.', '{a} is still working out what that meant.', '{a} would prefer not to.'],
    obey: ['Everybody did as they were told. Once.', 'Well trained, the lot of them.', 'Nobody argued. Eerie.'],
    // Selfie Stick
    bomb: ['Photo by {a}. Ruined by {b}.', '{b} was not invited, says {a}.', '{a} wanted this one alone.', '{a}\'s holiday, starring {b}.'],
    self: ['{a} took 40 of these.', '{a} and their best friend, {a}.', '{a}, by {a}.', 'New profile picture for {a}.'],
    drop: ['{a} took this on the way down.', '{a} will not be paying for that phone.', 'The phone survived. {a} is thinking about it.']
  };
  function pick(l, n) { return l[Math.abs(n) % l.length]; }
  // the funniest true thing about a photo: { t: words, a, b } (a and b are places in the list of players, or -1)
  // used: { kind: how often it has been said this show, line: true }, so the album doesn't tell one joke six times
  function caption(pic, salt, used) {
    used = used || {}; var best = null, seen = 0, good = 0, n = salt || 0; pic.at.forEach(function (p, i) { n += Math.round(Math.abs(p.x) * 97 + p.z * 31) * (i + 3); });
    function offer(k, v, a, b) { v -= (used[k] || 0) * 0.7; if (!best || v > best.v) best = { k: k, v: v, a: a, b: b >= 0 && b < 8 ? b : -1 }; }
    var kind = pic.kind, wrong = [];
    pic.at.forEach(function (p, i) {
      var r = pic.rows[i], q = ((n * (i + 7)) % 13) / 26, inn = r.out < 0.7; if (r.see > 0.5) seen++; if (r.see > 0.7 && r.smile > 0.7) good++; if (kind === 'orders' && !r.star) wrong.push(i);
      if (p.off) offer('off', 2.2 + q, i); else if (p.flat > 0.25 && inn) offer('flat', 3.6 + q, i, r.by); else if (p.down > 0.15 && inn) offer(kind === 'selfie' && pic.hold === i ? 'drop' : 'down', 3.4 + q, i, r.by); else if (p.air && inn && pic.order !== 'jump') offer('air', 2.9 + q, i, r.by); else if (p.ouch > 0 && inn && r.see > 0.4) offer('ouch', 2.3 + q, i, r.by);
      if (p.off || !inn && kind !== 'class') return;
      if (kind === 'hide') { if (r.see > 0.8) offer('found', 2.5 + q, i); else if (r.star) offer('gone', 2.8 + q, i); else if (r.by >= 0 && r.by < 8 && r.see < 0.5) offer('behind', 2.7 + q, i, r.by); }
      else if (kind === 'orders') return;
      else if (kind === 'selfie' && pic.hold === i) { var b = -1; pic.rows.forEach(function (o, k) { if (k !== i && o.see > 0.45 && (b < 0 || o.see > pic.rows[b].see)) b = k; }); if (b >= 0) offer('bomb', 2.8 + q, i, b); else if (r.see > 0.8) offer('self', 2.5 + q, i); }
      else if (r.by >= 0 && r.by < 8 && r.see < 0.3 && inn) offer('hid', 2.6 + q, i, r.by); else if (r.out > 0.35 && r.out < 0.95) offer('out', 1.9 + q, i); else if (r.see > 0.7 && p.held > 2.4) offer('tired', 2.4 + q, i); else if (r.see > 0.9 && r.smile > 0.9) offer('grin', 1.2 + q, i);
    });
    if (kind === 'orders') { if (!wrong.length) offer('obey', 3.2, -1); else if (wrong.length === 1 && pic.at.length > 2) offer('rebel', 4.2, wrong[0]); else offer('deaf', 2.6, wrong[n % wrong.length]); }
    if (kind !== 'hide' && !seen) offer('none', 9, -1); else if (kind === 'class' && good === pic.at.length) offer('all', 9, -1); if (!best) best = { k: kind === 'hide' ? 'none' : 'all', a: -1, b: -1, v: 0 };
    var l = T[best.k]; if (best.b < 0) l = l.filter(function (s) { return s.indexOf('{b}') < 0; }); used[best.k] = (used[best.k] || 0) + 1; for (var i = 0; i < l.length && used[pick(l, n)]; i++) n++; var t = pick(l, n); used[t] = 1; return { t: t, i: T[best.k].indexOf(t), a: best.a, b: best.b, k: best.k, v: best.v };
  }
  // the words of a caption that came with the photo (cap: k which list, i which line, a and b who); '' if there is no such line
  function line(cap) { var l = Object.prototype.hasOwnProperty.call(T, cap.k) ? T[cap.k] : [], t = l[cap.i] || ''; return t.indexOf('{a}') >= 0 && cap.a < 0 || t.indexOf('{b}') >= 0 && cap.b < 0 ? '' : t; }
  // one or two words for one person in a photo
  function tag(p, r, pic) {
    var k = pic ? pic.kind : 'class'; if (p.off) return 'Fell off!';
    if (k === 'hide') return r.star ? 'Vanished!' : r.see > 0.8 ? 'Caught!' : r.see > 0.5 ? 'Half hidden' : 'Sneaky';
    if (k === 'orders') return !r.star ? 'Not that!' : r.see > 0.8 ? 'Perfect!' : r.see < 0.3 ? 'Did it, unseen' : 'Did it!';
    if (k === 'selfie' && r.star) return r.pts >= 120 ? 'Your selfie!' : r.pts ? 'You had it' : 'Oops';
    if (r.see < 0.1) return r.out > 0.6 ? 'Not in it' : 'Hidden'; if (p.flat > 0.2) return 'Pancake'; if (p.down > 0.1) return 'Timber!'; if (p.air) return 'Airborne'; if (k === 'class' && r.star && r.pts >= 150) return 'Star shot!'; if (k === 'selfie' && r.pts >= 45) return 'Photobomb!'; if (r.pts >= 92) return 'Perfect!'; if (p.ouch > 0) return 'Oof!'; if (r.see > 0.6 && r.smile < 0.35) return 'No smile'; if (r.out > 0.4) return 'Half in'; if (r.see < 0.55) return 'Peekaboo'; return 'Nice';
  }
  // what the photographer shouts, and one line on what counts
  var SAY = { jump: ['JUMP!', 'Be in the air when it flashes'], left: ['LEFT!', 'Everyone to the left'], right: ['RIGHT!', 'Everyone to the right'], front: ['FRONT ROW!', 'Right up to the camera'], back: ['BACK ROW!', 'Up against the cloth'], huddle: ['GROUP HUG!', 'Touch two people'], spread: ['SPREAD OUT!', 'Nobody near you'], nosmile: ['NO SMILING!', 'Keep moving. Still people smile'], grin: ['BIG SMILE!', 'Stop just before the flash'], freeze: ['FREEZE!', 'Not one step'], star: ['ON THE STAR!', 'All of you. Yes, all'] };
  var LINES = { class: ['Everybody squeeze in!', 'Lovely. Now over here!', 'Hmm. Try this side.', 'Wrong lens. There!', 'Closer! Closer than that!'], hide: ['Which one of you did it?', 'I can see feet.', 'Stop moving, cactus.', 'Somebody is breathing.', 'Right. Nobody leave.'], orders: ['Wait for it…', 'Listen carefully…', 'Now then…', 'Are we ready?', 'Eyes on me…'], selfie: ['Whose phone is that?', 'Do the duck face!', 'Get my good side!', 'One for the group chat!', 'Hold it steady!'] };
  G.SQWords = { T: T, SAY: SAY, LINES: LINES, caption: caption, line: line, tag: tag }; if (typeof module === 'object' && module.exports) module.exports = G.SQWords;
})(typeof window === 'object' ? window : globalThis);
