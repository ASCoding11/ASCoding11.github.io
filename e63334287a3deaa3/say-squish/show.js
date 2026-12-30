/*
 * Say Squish!: a show (window.SQShow). A few rounds in a row, who sits in which seat, the scores between them and the album at the end.
 * No page and no clock in here, so the tests play whole shows in node. Online, one phone runs the show and the others get it as text (packShow,
 * SQ.pack for the round itself, packPic for each photo).
 *
 *   make(o)      o: { id, seed, seats: [{ uid, name, look, bot }], rounds, skill, plan, had }
 *   step(M, inputs, go)   one 60th of a second. inputs: by seat. go: true when everybody has read the card (or tapped Ready).
 *                What happened is in M.ev (cards) and M.S.ev (the round).
 * M.ph: intro (the card that says what's next) > play > marks (the scores so far) > intro > ... > end (the album).
 */
(function (G) {
  'use strict';
  var SQ = G.SQ || (typeof require === 'function' ? require('./core.js') : null), DT = SQ.DT, INTRO = 9, MARKS = 5.5, PHASES = ['intro', 'play', 'marks', 'end'];

  // The kinds as players read them. Short: this is all the explaining there is.
  var ABOUT = {
    class: { n: 'Class Photo', go: 'Get your face in the frame. Hold still to smile.', tip: 'The star counts double.' },
    hide: { n: 'Not Me!', go: 'Hide your face behind anybody or anything.', tip: 'Hop into the cutouts to knock them over.' },
    orders: { n: 'Do As I Say', go: 'Do what the photographer shouts. Quickly.', tip: 'They change their mind. Be seen doing it for extra points.' },
    selfie: { n: 'Selfie Stick', go: 'Grab the phone. The photo follows whoever has it.', tip: 'Hop into them to steal it. Late is best.' },
    cake: { n: 'Grandma\'s Cake', go: 'Carry slices to a basket. Freeze when she wakes!', tip: 'Plate empty? Hop into someone and nick theirs.' },
    stools: { n: 'Take a Seat', go: 'Be sitting down when it flashes.', tip: 'Hop at people to steal a stool. Seated? Hop to dodge.' },
    pile: { n: 'Pile Up', go: 'Hop onto somebody\'s head. Then higher.', tip: 'Carrying people scores a bit too.' },
    pie: { n: 'Pie Fight', go: 'Grab a pie. Throw it. Keep your own face clean.', tip: 'Every creamy face in the photo pays whoever threw it.' },
    wedding: { n: 'Wedding Crush', go: 'Two families, one small photo. Get more of yours in it.', tip: 'Level? The family with somebody nearest the middle wins. Barge them out, or land on their heads.' },
    pano: { n: 'Panorama', go: 'The camera sweeps past. Run with it and be in the picture again!', tip: 'Every extra you is worth more. Four of you is a full set.' },
    ball: { n: 'Beach Ball', go: 'Two teams, two towels. Boot the ball onto theirs.', tip: 'The team with the ball gets no photo. Nearest the line gets 50 more. A step over gets nothing.' },
    scarf: { n: 'One Scarf', go: 'Two of you, one scarf. Trip everybody else.', tip: 'Walk apart to pull it tight. Hop over the other scarves. Tangled? Keep hopping to get loose.' },
    ducks: { n: 'Ducks in a Row', go: 'Ducklings follow whoever they meet first.', tip: 'Longest line in the picture wins. Fall over and yours run off, so stay on your feet.' },
    seesaw: { n: 'See-Saw', go: 'Only whoever is up high gets in!', tip: 'Run to the light end. The cat keeps changing its mind.' },
    sneeze: { n: 'Ah-Choo!', go: 'Somebody is about to sneeze. Stay in the photo, but not next to them.', tip: 'Watch the noses. When one goes red, run, or jump on their head to stop it. If it’s you, tell nobody and get close.' },
    fans: { n: 'Biggest Fan', go: 'Get your photo taken right beside your idol.', tip: 'Turn up late: hang about and you get caught. Somebody wants a photo with you too, so keep moving.' },
    hats: { n: 'Too Many Hats', go: 'Wear the most hats when it flashes!', tip: 'Walk over a hat to put it on. Bump into people fast to knock theirs off. The more you wear, the slower you go.' },
    mirror: { n: 'Bad Mirror', go: 'Pair up! One of you is real, the other is the reflection.', tip: 'Reflection: be exactly where your partner’s mirror image would be. Real one: shake them off. No countdown, the flash can come any time, and you swap every photo.' },
    who: { n: 'Who Was It?', go: 'Somebody keeps letting out green puffs. Be well away from them when it flashes!', tip: 'Watch where the puffs come up. Get clear of whoever it is, next to somebody else. If it’s you, act normal, get close and score for everyone you catch. Sometimes it was the dog.' },
    camera: { n: 'Bad Photographer', go: 'Chase the frame! Whoever has the camera is trying to cut you out.', tip: 'Your turn with it? Steer the picture away from everybody, then jump to take it. You score for each person who isn’t in it.' }
  };
  var TW = { ice: { n: 'on Ice', tip: 'The floor is very, very slippery.' }, moon: { n: 'on the Moon', tip: 'Hops go on for ages up here.' },
    wind: { n: 'in a Gale', tip: 'A big fan blows everybody along. It swaps sides every photo.' },
    dark: { n: 'in the Dark', tip: 'The lights are off until the flash. Look for the eyes.' },
    sea: { n: 'at Sea', tip: 'The whole room rolls and you slide with it. Hop to stay put.' } };
  function title(p) { return ABOUT[p.kind].n + (p.tw ? ' ' + TW[p.tw].n : ''); }

  // What a show is made of. Every round is another kind until all of them have been on; the kinds you haven't played for longest come first (had: what this phone
  // played, the latest last). Nobody's first show starts with anything but a short class photo, because that teaches the thumb, the button and the smile.
  // A first show of five also takes three of the four kinds that are furthest from a class photo (FAR), one of them straight after it, so nobody goes home thinking it is all one game.
  // The last round counts double, and most of the time it has a twist: the big fan, the lights going out, or ice or the moon for the kinds in SLIDE. From your second
  // show on, one round in the middle has the fan and another is in the dark. DARK: the kinds that can be played by the light of their own eyes (Do as You're Told can't:
  // you have to see the floor). WINDY: the kinds the fan works in (nobody stays on a pile in a gale, and too many fall off in Do as You're Told). ROLL: the kinds that work on a rolling ship (it makes Pie Fight a lottery). LONG: how many photos a round takes in a show, so none lasts much over 40 seconds.
  // Bad Photographer is the exception, at 45 to 60: everybody has to have the camera equally often, so the rules work out its photos from how many are playing (CAM.shots).
  // It isn't in SLIDE or ROLL: nobody can keep up with the picture on ice, and at sea they are carried out of it.
  var LONG = { class: 4, hide: 4, orders: 5, selfie: 5, cake: 4, stools: 5, pile: 4, pie: 5, ball: 5, scarf: 5, ducks: 5, fans: 5, sneeze: 5, seesaw: 5, wedding: 5, pano: 12, camera: 8, hats: 5, mirror: 6, who: 5 }, FAR = ['cake', 'stools', 'pile', 'pie', 'ball', 'scarf', 'ducks', 'fans', 'sneeze', 'seesaw', 'wedding', 'pano', 'camera', 'hats', 'mirror', 'who'], SLIDE = ['class', 'hide', 'selfie'], WINDY = ['class', 'hide', 'selfie', 'cake', 'stools', 'pie', 'camera'], DARK = ['class', 'hide', 'cake', 'stools', 'pile', 'ducks', 'wedding', 'pano', 'camera'],
    ROLL = ['class', 'hide', 'selfie', 'cake', 'stools', 'pile', 'ball', 'scarf'];
  function twist(k, rand) { var l = (SLIDE.indexOf(k) >= 0 ? ['ice', 'moon'] : []).concat(WINDY.indexOf(k) >= 0 ? ['wind'] : [], DARK.indexOf(k) >= 0 ? ['dark'] : [], ROLL.indexOf(k) >= 0 ? ['sea', 'sea'] : [], ['']); return l[Math.floor(rand() * l.length)]; }
  function shuffle(l, rand) { for (var i = l.length - 1, k, a; i > 0; i--) { k = Math.floor(rand() * (i + 1)); a = l[i]; l[i] = l[k]; l[k] = a; } return l; }
  function plan(seed, rounds, had, only) {
    var rand = SQ.rng((seed >>> 0) + 11), l = shuffle(SQ.NAMES.slice(), rand), out, last; had = had || [];
    // what you haven't had yet comes first, and the ones that play differently before the rest: with 17 kinds and 5 rounds a show, two shows leave seven over
    l = l.map(function (k, i) { var at = had.lastIndexOf(k); return [at < 0 && FAR.indexOf(k) >= 0 ? -2 : at, i, k]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (q) { return q[2]; });
    if (!had.length && rounds > 1) { l = l.filter(function (k) { return k !== 'class' && FAR.indexOf(k) < 0; }); var far = shuffle(FAR.slice(), rand), a = far.slice(0, 3); if (a.every(function (k) { return WINDY.indexOf(k) >= 0; })) { far[2] = far[3]; far[3] = a[2]; } l = ['class', far[0]].concat(shuffle([far[1], far[2], l[0]], rand), far[3], l.slice(1)); }
    else if (had.length && rounds > 1 && had.indexOf(l[rounds - 1]) < 0) l = shuffle(l.slice(0, rounds), rand).concat(l.slice(rounds));
    // a later show gets its gale, so it needs a round that suits the wind, unless that would put off a round nobody has had yet for one they have
    var calm = function (k) { return WINDY.indexOf(k) < 0; }; if (had.length && rounds > 2 && rounds < l.length && l.slice(0, rounds).every(calm)) { var j = rounds, fresh = function (k) { return had.indexOf(k) < 0; }; while (calm(l[j])) j++; if (fresh(l[j]) || !l.slice(0, rounds).every(fresh)) l.splice(rounds - 1, 0, l.splice(j, 1)[0]); }
    // rounds the host picked are played in the host's order, at full length
    only = only && only.length ? only : null; if (only) { l = only.slice(); rounds = l.length; }
    out = l.slice(0, rounds).map(function (k, i) { return { kind: k, tw: '', dbl: false, shots: !only && !had.length && !i && rounds > 1 ? 3 : LONG[k] }; }); if (rounds <= 1) return out;
    while (out.length < rounds) out.push({ kind: SLIDE[Math.floor(rand() * 3)], tw: ['ice', 'moon', 'wind', 'sea'][Math.floor(rand() * 4)], dbl: false, shots: 4 });
    // and it needs it in the middle: if it's first or last, it changes places with the one next to it
    var n = out.length, windy = function (p) { return !p.tw && WINDY.indexOf(p.kind) >= 0; }; if (!only && had.length && n > 2 && !out.slice(1, -1).some(windy)) { if (windy(out[n - 1])) out.splice(n - 2, 2, out[n - 1], out[n - 2]); else if (windy(out[0])) out.splice(0, 2, out[1], out[0]); }
    last = out[out.length - 1]; last.dbl = true; if (!last.tw) last.tw = twist(last.kind, rand);
    var mid = had.length ? out.slice(1, -1).filter(windy) : []; if (mid.length) mid[Math.floor(rand() * mid.length)].tw = 'wind';
    // and the lights go out in one of the others, unless that's the ending
    if (had.length && last.tw !== 'dark') { mid = out.slice(1, -1).filter(function (p) { return !p.tw && DARK.indexOf(p.kind) >= 0; }); if (mid.length) mid[Math.floor(rand() * mid.length)].tw = 'dark'; }
    // from the third show on, most shows also go to sea (there is not always a round in the middle that can)
    if (had.length > 5 && last.tw !== 'sea' && rand() < 0.8) { mid = out.slice(1, -1).filter(function (p) { return !p.tw && ROLL.indexOf(p.kind) >= 0; }); if (mid.length) mid[Math.floor(rand() * mid.length)].tw = 'sea'; }
    return out;
  }
  function tally() { return { hops: 0, flats: 0, got: 0, falls: 0, best: 0, none: 0, star: 0, off: 0 }; }
  function make(o) {
    var M = { id: o.id || (o.seed >>> 0), seed: o.seed >>> 0, plan: o.plan || plan(o.seed, o.rounds || 3, o.had, o.only), at: 0, ph: 'intro', t: INTRO, seats: o.seats.map(function (q) { return { uid: q.uid || '', name: q.name, look: q.look, bot: !!q.bot }; }), skill: o.skill == null ? 0.5 : o.skill, even: !!o.even, S: null, pics: [], aw: null, ev: [] };
    M.plan.forEach(function (p) { if (p.kind === 'camera') p.shots = SQ.CAM.shots[M.seats.length]; });
    M.sums = M.seats.map(function () { return 0; }); M.st = M.seats.map(tally); return M;
  }
  // The bots are not all alike. In the order they sit down the first is sharp and the rest go from poor to fair, so there is one to beat.
  // A friend who left has a uid and plays at the plain skill, so the others stay as they were. Solo jobs ('even') keep the narrow spread their targets were measured with.
  var SPREAD = [0.2, -0.05, -0.2, 0.05, -0.15, 0.1, -0.25];
  function skills(M) {
    var k = 0; return M.seats.map(function (q, i) { if (!q.bot) return null; return Math.max(0, Math.min(1, M.skill + (M.even ? (i % 3 - 1) * 0.12 : q.uid ? 0 : SPREAD[k++] || 0))); });
  }
  function rival(M) { for (var i = 0; i < M.seats.length && !M.even; i++) if (M.seats[i].bot && !M.seats[i].uid) return i; return -1; }
  // ---- Secret dares ----
  // From the second round on, everybody who isn't a bot has a small private dare for extra points. Nobody sends one: it comes from the show's number, the round
  // and the seat, so every screen works out the same one. Which dares a kind can have, and in how many photos, was measured: rare by accident, easy on purpose.
  var DARES = { class: 'air2 block2 beside3', hide: 'air2 block2 front left right', orders: 'air2 block2 beside3 front back left right', selfie: 'air2 block2', cake: 'air2 beside3 front back left right', stools: 'air3 beside3 front left right',
    pile: 'air2 block2 beside3 front', pie: 'air2 beside3 front back left right', ball: 'air3 front back left right', scarf: 'air2 front right', ducks: 'air2 front', fans: 'air2 front', sneeze: 'air2 front', seesaw: 'air3', wedding: 'air2 beside3 front', hats: 'air2 front', mirror: 'air2 front back', who: 'air2 front left right' };
  var DARE_SAY = { air: ['be in the air', 'In the air'], block: ['get in front of', 'In front of'], beside: ['stand right next to', 'Next to'], front: ['be the nearest to the camera', 'Nearest the camera'], back: ['be the furthest back and still be seen', 'Furthest back, still seen'], left: ['be the furthest left', 'Furthest left'], right: ['be the furthest right', 'Furthest right'] };
  function luck(M, at, i, w) { return SQ.rng((M.seed + at * 7919 + i * 104729 + w * 1299709) >>> 0)(); }
  function dareKind(M, at, i) {
    var p = M.plan[at], l = p && at > 0 && DARES[p.kind] ? DARES[p.kind].split(' ') : [], was = at > 1 && l.length > 1 ? dareKind(M, at - 1, i) : '';
    if (p && p.tw === 'moon') l = l.filter(function (d) { return d.indexOf('air'); }); if (l.length > 1) l = l.filter(function (d) { return d.replace(/\d/, '') !== was.replace(/\d/, ''); });
    return l.length ? l[Math.floor(luck(M, at, i, 99) * l.length)] : '';
  }
  function person(q) { return !!q && (!!q.uid || !q.bot); }  // a friend who leaves keeps the seat's uid, so nobody's dare changes in the middle of a round
  function dare(M, at, i) {
    var d = person(M.seats[i]) ? dareKind(M, at, i) : '', n = M.seats.length, k = d.replace(/\d/, ''), who = -1; if (!d) return null;
    if (k === 'block' || k === 'beside') { var all = M.seats.map(function (q, j) { return j; }).filter(function (j) { return j !== i; }), real = all.filter(function (j) { return person(M.seats[j]); }); who = (real.length ? real : all).sort(function (a, b) { return luck(M, at, i, b) - luck(M, at, i, a); })[0]; }
    return { k: k, n: +d.slice(k.length) || (n < 3 ? 4 : n < 5 ? 3 : 2), who: who, pts: 100 * (M.plan[at].dbl ? 2 : 1) };
  }
  // Did seat i do it in this photo? In whole hundredths, because that is how a photo is sent: every screen has to count alike
  function hun(v) { return Math.round(v * 100); }
  function seen(p, i) { return !!p.at[i] && !!p.rows[i] && !p.at[i].off && hun(p.rows[i].see) >= 30; }
  function did(p, d, i) {
    var a = p.at[i], b = p.at[d.who], end = function (f) { return p.at.every(function (q, j) { return j === i || !seen(p, j) || f(a) > f(q) + 1; }); };
    if (d.k === 'block') return !!b && !!p.rows[d.who] && p.rows[d.who].by === i; if (!seen(p, i)) return false;
    return d.k === 'air' ? !!a.air && hun(a.y) > 15 : d.k === 'beside' ? !!b && seen(p, d.who) && Math.abs(hun(a.x) - hun(b.x)) < 120 && Math.abs(hun(a.z) - hun(b.z)) < 120 : end(function (q) { return d.k === 'left' ? -hun(q.x) : d.k === 'right' ? hun(q.x) : d.k === 'front' ? -hun(q.z) : hun(q.z); });
  }
  function dared(M, at, i) { var d = dare(M, at, i); return d ? M.pics.filter(function (p) { return p.r === at && did(p, d, i); }).length : 0; }
  // me: the seat that reads it. short: for the little sign in the round
  function dareText(M, d, me, short) { var t = DARE_SAY[d.k][short ? 1 : 0] + (d.who < 0 ? '' : ' ' + (d.who === me ? 'you' : M.seats[d.who].name)); return short ? t : t + ' in ' + d.n + ' photos'; }
  function deal(M) { var p = M.plan[M.at]; M.S = SQ.newRound({ kind: p.kind, tw: p.tw, dbl: p.dbl, shots: p.shots, n: M.seats.length, seed: (M.seed + M.at * 7919) >>> 0, bots: skills(M), sums: M.sums }); M.ph = 'play'; M.t = 0; M.ev.push({ k: 'play' }); }
  function step(M, inputs, go) {
    M.ev.length = 0; M.t -= DT;
    if (M.ph === 'intro') { if (go || M.t <= 0) deal(M); }
    else if (M.ph === 'play') {
      var S = M.S; if (S.ph !== 'show') S.bots = skills(M); SQ.step(S, inputs); if (S.ev.some(function (e) { return e.k === 'snap'; })) keep(M, S.pics[S.pics.length - 1]);
      if (S.ph === 'over') { M.sums = S.ps.map(function (p, i) { var d = dare(M, M.at, i); return p.sum + (d && dared(M, M.at, i) >= d.n ? d.pts : 0); }); S.ps.forEach(function (p, i) { for (var k in p.st) M.st[i][k] = k === 'best' ? Math.max(M.st[i][k], p.st[k]) : M.st[i][k] + p.st[k]; }); if (M.at + 1 >= M.plan.length) { M.ph = 'end'; M.t = 0; M.aw = awards(M); } else { M.ph = 'marks'; M.t = MARKS; } M.ev.push({ k: M.ph }); }
    } else if (M.ph === 'marks') { if (M.t <= 0) { M.at++; M.ph = 'intro'; M.t = INTRO; M.ev.push({ k: 'intro' }); } }
  }
  function keep(M, pic) { pic.r = M.at; pic.s = M.S.shot; pic.half = M.S.half; pic.tw = M.S.tw; pic.shots = M.S.shots; if (!M.pics.some(function (p) { return p.r === pic.r && p.s === pic.s; })) M.pics.push(pic); return pic; }
  function add(M, q) { M.seats.push({ uid: q.uid || '', name: q.name, look: q.look, bot: !!q.bot }); M.sums.push(0); M.st.push(tally()); }         // only on a card, never in the middle of a round
  function ranks(M) { var s = M.S && M.ph === 'play' ? M.S.ps.map(function (p) { return p.sum; }) : M.sums; return s.map(function (v, i) { return { i: i, sum: v, rank: 1 + s.filter(function (o) { return o > v; }).length }; }).sort(function (a, b) { return a.rank - b.rank || a.i - b.i; }); }

  // ------------------------------------------------------------------ prizes. Everybody gets at most one, and as many people as possible get something
  var AW = { photo: 'Most Photogenic', mat: 'Human Doormat', menace: 'Total Menace', shy: 'Camera Shy', flyer: 'Frequent Flyer', star: 'Star Hog', wall: 'Best Wall', hopper: 'Never Stood Still', calm: 'Perfectly Behaved', cake: 'Cake Thief', seat: 'Best Seat in the House', tower: 'Top of the Pile', carry: 'Load-Bearing Friend', pie: 'Best Throwing Arm', ball: 'Biggest Boot', scarf: 'Human Tripwire', ducks: 'Mother Duck', fans: 'Number One Fan', sneeze: 'Biggest Sneeze', seesaw: 'Friend in High Places', wedding: 'Guest of Honour', pano: 'In Four Places at Once', who: 'Not Me, Honest', camera: 'Worst Photographer', hats: 'Mad Hatter', mirror: 'Double Trouble' };
  /* The photos for looking at. A Panorama is taken in strips: only its last one is kept here, with all of them in `wide` (left to right) and everybody's points added up in `sum`. */
  function photos(M) {
    var g = function (p) { return p.r * 100 + Math.floor(p.s / SQ.PANO.n); };
    return M.pics.filter(function (p) {
      if (p.kind !== 'pano') return true; var all = M.pics.filter(function (q) { return q.kind === 'pano' && g(q) === g(p); }); if (all.some(function (q) { return q.s > p.s; })) return false;
      p.wide = all.sort(function (a, b) { return a.frame.x - b.frame.x; }); p.sum = p.rows.map(function (r, i) { var o = {}, k; for (k in r) o[k] = r[k]; o.pts = all.reduce(function (n, q) { return n + (q.rows[i] ? q.rows[i].pts : 0); }, 0); return o; }); return true;
    });
  }
  function awards(M) {
    var n = M.seats.length, v = {}, k; for (k in AW) v[k] = M.seats.map(function () { return 0; });
    M.pics.forEach(function (p) { p.rows.forEach(function (r, i) { if (i >= n) return; if (p.kind === 'ducks') { v.ducks[i] += r.by > 0 ? r.by * 0.5 : 0; return; } if (p.kind === 'fans') { v.fans[i] += r.pts >= SQ.FANS.got ? 1 : 0; return; } if (p.kind === 'wedding') { v.wedding[i] += r.pts > 100 ? 1 : 0; return; } if (p.kind === 'camera' && i === p.hold) { v.camera[i] += SQ.missed(p); return; }       // they aren't in it, so it says nothing about how shy they are
      if (p.kind === 'who') { v.who[i] += r.by === i ? r.pts / 100 : 0; return; }
      if (p.kind === 'pano') { v.pano[i] += p.s % SQ.PANO.n === SQ.PANO.n - 1 ? r.by / SQ.PANO.n : 0; return; } if (p.kind === 'seesaw') { v.seesaw[i] += r.pts / 167; return; } if (p.kind === 'sneeze') { v.sneeze[i] += p.hold > 0 && p.hold >> 3 * i & 1 && p.rows.some(function (o, j) { return (p.hold >> 3 * j & 3) === 2; }) ? r.pts / 100 : 0; return; } if (SQ.BITS[p.kind]) { var q = p.hold > 0 ? p.hold >> 3 * i & 7 : 0; if (p.kind === 'cake') v.cake[i] += r.pts ? q >> 1 : 0; else if (p.kind !== 'pile') v[p.kind === 'stools' ? 'seat' : p.kind][i] += r.star ? (p.kind === 'ball' ? 2 : 1) : 0; else { v.tower[i] += r.star ? 1 : 0; v.carry[i] += r.by > 0 ? r.by * 0.8 : 0; } return; } if (p.kind !== 'hide') { v.photo[i] += r.see * r.smile; if (r.see < 0.1) v.shy[i]++; } if (r.star && p.kind === 'class') v.star[i]++; if (p.kind !== 'mirror' && r.by >= 0 && r.by < n && r.see < 0.5) v.wall[r.by]++; }); });
    M.st.forEach(function (s, i) { v.mat[i] = s.flats * 1.6 + s.falls; v.menace[i] = s.got; v.flyer[i] = s.off * 1.5; v.hopper[i] = s.hops * 0.35; v.calm[i] = Math.max(0, 6 - s.hops - s.falls); });
    var all = []; for (k in v) { var top = Math.max.apply(null, v[k]), mean = v[k].reduce(function (a, b) { return a + b; }, 0) / n; if (top < (k === 'photo' ? 0.5 : 2)) continue; v[k].forEach(function (x, i) { if (x === top) all.push({ k: k, i: i, v: (top - mean) / (mean + 1) + (k === 'photo' ? 0.4 : 0) }); }); }
    all.sort(function (a, b) { return b.v - a.v; }); var who = {}, what = {}, out = []; all.forEach(function (q) { if (!who[q.i] && !what[q.k]) { who[q.i] = what[q.k] = 1; out.push([q.k, q.i]); } }); return out;
  }

  // ------------------------------------------------------------------ as text
  function packShow(M) { return JSON.stringify({ i: M.id, s: M.seed, a: M.at, p: PHASES.indexOf(M.ph), t: Math.round(M.t * 10), l: M.plan.map(function (p) { return [SQ.NAMES.indexOf(p.kind), SQ.TWISTS.indexOf(p.tw), p.dbl ? 1 : 0, p.shots || 0]; }), q: M.seats.map(function (s) { return [s.uid, s.name, s.look, s.bot ? 1 : 0]; }), m: M.sums, k: Math.round(M.skill * 100), w: M.aw || 0, y: M.st.map(function (s) { return [s.hops, s.flats, s.got, s.falls, s.off].join('.'); }) }); }
  function unpackShow(txt, name) {
    var o; try { o = JSON.parse(txt); } catch (e) { return null; } if (!o || !Array.isArray(o.l) || !Array.isArray(o.q) || !Array.isArray(o.m) || o.q.length < 2 || o.q.length > 8 || !o.l.length || o.l.length > 9 || !PHASES[o.p]) return null;
    var M = { id: +o.i || 0, seed: o.s >>> 0, at: Math.max(0, Math.min(o.l.length - 1, o.a | 0)), ph: PHASES[o.p], t: (+o.t || 0) / 10, skill: Math.max(0, Math.min(1, (+o.k || 0) / 100)), S: null, pics: [], ev: [], aw: null };
    M.plan = o.l.map(function (l) { return { kind: SQ.NAMES[l && l[0]] || 'class', tw: SQ.TWISTS[l && l[1]] || '', dbl: !!(l && l[2]), shots: Math.max(0, Math.min(12, l && l[3] | 0)) || undefined }; });
    M.seats = o.q.map(function (s) { s = Array.isArray(s) ? s : []; return { uid: String(s[0] || '').slice(0, 40), name: (name ? name(s[1]) : String(s[1] || '')).slice(0, 14) || 'Guest', look: Math.abs(s[2] | 0) % 8, bot: !!s[3] }; });
    M.sums = M.seats.map(function (s, i) { return o.m[i] | 0; }); M.st = M.seats.map(function (s, i) { var v = String((o.y || [])[i] || '').split('.').map(Number), t = tally(); t.hops = v[0] | 0; t.flats = v[1] | 0; t.got = v[2] | 0; t.falls = v[3] | 0; t.off = v[4] | 0; return t; });
    if (Array.isArray(o.w)) M.aw = o.w.filter(function (a) { return Array.isArray(a) && AW[a[0]] && a[1] >= 0 && a[1] < M.seats.length; }).map(function (a) { return [a[0], a[1] | 0]; }); return M;
  }
  function n36(v) { return Math.round(v).toString(36); }
  function f36(s) { var v = parseInt(s, 36); return v > -1e10 && v < 1e10 ? v : 0; }
  function packPic(p) {
    var f = p.frame, s = p.star || { x: 0, z: -1 };
    return [[SQ.NAMES.indexOf(p.kind), p.r, p.s, p.shots, SQ.ORDERS.indexOf(p.order), p.hold, f.x * 100, f.y * 100, f.w * 100, f.h * 100, s.x * 100, s.z * 100, SQ.TWISTS.indexOf(p.tw), p.half * 100].map(n36).join(','),
      p.at.map(function (q, i) { var r = p.rows[i]; return [q.x * 100, q.y * 100, q.z * 100, q.flat * 100, q.down * 100, q.side, q.off ? 1 : 0, q.smile * 50, q.held * 20, q.ouch * 50, q.air ? 1 : 0, q.vx * 10, r.see * 100, r.out * 100, r.by, r.star ? 1 : 0, r.pts].map(n36).join(','); }).join(';'),
      p.props.map(function (b) { return [b.x * 100, b.z * 100, b.k, b.down * (b.k === 6 ? 100 : 1)].map(n36).join(','); }).join(';')].concat(p.cap ? [p.cap.k + ',' + [p.cap.i, p.cap.a, p.cap.b, p.cap.v * 10].map(n36).join(',')] : []).join('|');
  }
  function unpackPic(txt) {
    var a = String(txt || '').split('|'); if (a.length !== 3 && a.length !== 4) return null; var h = a[0].split(',').map(f36), l = a[1].split(';'); if (h.length !== 14 || l.length < 2 || l.length > 8 || !SQ.NAMES[h[0]]) return null;
    function lim(v) { return SQ.clamp(v, -900, 900) / 100; }
    var p = { kind: SQ.NAMES[h[0]], r: h[1], s: h[2], shots: h[3], order: SQ.ORDERS[h[4]] || '', hold: h[5], frame: { x: lim(h[6]), y: lim(h[7]), w: SQ.clamp(h[8] / 100, 0.5, 9), h: SQ.clamp(h[9] / 100, 0.5, 9) }, star: h[11] < 0 ? null : { x: lim(h[10]), z: lim(h[11]) }, tw: SQ.TWISTS[h[12]] || '', half: SQ.clamp(h[13] / 100, 1, 4), at: [], rows: [], props: [] };
    l.forEach(function (q) { var v = q.split(',').map(f36); p.at.push({ x: lim(v[0]), y: lim(v[1]), z: lim(v[2]), flat: v[3] / 100, down: v[4] / 100, side: v[5] < 0 ? -1 : 1, off: v[6] ? 1 : 0, smile: SQ.clamp(v[7] / 50, 0, 1), held: v[8] / 20, ouch: v[9] / 50, air: !!v[10], vx: v[11] / 10, face: 1 }); p.rows.push({ see: SQ.clamp(v[12] / 100, 0, 1), out: v[13] / 100, by: v[14] | 0, smile: SQ.clamp(v[7] / 50, 0, 1), star: !!v[15], pts: v[16] | 0 }); });
    if (a[2]) a[2].split(';').slice(0, 12).forEach(function (q) { var v = q.split(',').map(f36); p.props.push({ x: lim(v[0]), z: lim(v[1]), k: SQ.clamp(v[2], 0, 15), down: v[2] === 6 ? v[3] / 100 : v[3] }); }); if (a[3]) { var w = a[3].split(','), v = w.slice(1).map(f36); if (/^[a-z]{1,8}$/.test(w[0]) && v[1] < l.length && v[2] < l.length) p.cap = { k: w[0], i: v[0] | 0, a: v[1] | 0, b: v[2] | 0, v: SQ.clamp(v[3], -99, 99) / 10 }; } return p;
  }

  // ------------------------------------------------------------------ on your own: thirty jobs, three ticks each. need: half (finish in the top half), win, and one of its own
  // want(M): how far you are, of `of`
  function pics(M, f) { return M.pics.filter(function (p) { return f(p.rows[0], p.at[0], p); }).length; }
  var JOBS = [
    { n: 'School photo', by: 'Year 4, back row', kind: 'class', seats: 4, skill: 0.1, own: 'Be seen in 5 of 6 photos', of: 5, want: function (M) { return pics(M, function (r) { return r.see > 0.5; }); } },
    { n: 'The usual suspects', by: 'Somebody ate the cake', kind: 'hide', seats: 5, skill: 0.15, own: 'Vanish completely once', of: 1, want: function (M) { return pics(M, function (r) { return r.star; }); } },
    { n: 'Obedience class', by: 'It is meant to be for dogs', kind: 'orders', seats: 5, skill: 0.2, own: 'Obey 5 of 7 orders', of: 5, want: function (M) { return pics(M, function (r) { return r.star; }); } },
    { n: 'Holiday snaps', by: 'One phone, no manners', kind: 'selfie', seats: 4, skill: 0.25, own: 'Hold the phone for 3 photos', of: 3, want: function (M) { return pics(M, function (r) { return r.star; }); } },
    { n: 'The big family do', by: 'Eight of you, one sofa', kind: 'class', seats: 8, skill: 0.35, own: 'Get 2 star shots', of: 2, want: function (M) { return pics(M, function (r) { return r.star; }); } },
    { n: 'Ice rink opening', by: 'The mayor has already fallen over', kind: 'class', tw: 'ice', seats: 5, skill: 0.4, own: 'Never fall off the stage', of: 1, want: function (M) { return M.ph === 'end' && !M.st[0].off ? 1 : 0; } },
    { n: 'Witness line-up', by: 'It was definitely one of you', kind: 'hide', seats: 7, skill: 0.4, own: 'Knock over 4 cutouts', of: 4, want: function (M) { return M.boards | 0; } },
    { n: 'First school on the Moon', by: 'No gravity, no parking', kind: 'class', tw: 'moon', seats: 6, skill: 0.5, own: 'Squash 2 people', of: 2, want: function (M) { return M.stomps | 0; } },
    { n: 'Drill practice', by: 'The sergeant takes his own photos', kind: 'orders', seats: 8, skill: 0.6, own: 'Obey 6 of 7 orders', of: 6, want: function (M) { return pics(M, function (r) { return r.star; }); } },
    { n: 'The influencer convention', by: 'Everyone wants the phone', kind: 'selfie', seats: 8, skill: 0.65, own: 'Knock into 8 people', of: 8, want: function (M) { return M.bonks | 0; } },
    { n: 'Skating suspects', by: 'They slid that way', kind: 'hide', tw: 'ice', seats: 6, skill: 0.45, own: 'Stay mostly hidden in 3 photos', of: 3, want: function (M) { return pics(M, function (r, p) { return !p.off && r.see < 0.5; }); } },
    { n: 'The cover shoot', by: 'Only one face fits', kind: 'class', seats: 8, skill: 0.95, own: 'Score 90 or more in one photo', of: 1, want: function (M) { return pics(M, function (r) { return r.pts >= 90; }) ? 1 : 0; } },
    { n: 'Grandma\'s birthday', by: 'She baked it herself. Hands off', kind: 'cake', seats: 5, skill: 0.3, own: 'Never get caught moving', of: 5, want: function (M) { return pics(M, function (r) { return r.by !== 99; }); } },
    { n: 'The dentist\'s waiting room', by: 'Six sore teeth, not enough stools', kind: 'stools', seats: 6, skill: 0.35, own: 'Have a seat in 3 photos', of: 3, want: function (M) { return pics(M, function (r) { return r.star; }); } },
    { n: 'Cheerleading trials', by: 'Nobody brought a mat', kind: 'pile', seats: 6, skill: 0.35, own: 'Be the highest in 2 photos', of: 2, want: function (M) { return pics(M, function (r) { return r.star; }); } },
    { n: 'The baker\'s birthday', by: 'Nobody has eaten a single slice', kind: 'pie', seats: 5, skill: 0.4, own: 'Clean face in 3 photos', of: 3, want: function (M) { return pics(M, function (r) { return r.see > 0.6 && r.by < 0; }); } },
    { n: 'Kite club reunion', by: 'Somebody left the big fan plugged in', kind: 'class', tw: 'wind', seats: 5, skill: 0.4, own: 'Stay on the stage all round', of: 1, want: function (M) { return M.ph === 'end' && !M.st[0].off ? 1 : 0; } },
    { n: 'Seaside postcards', by: 'Two towels, one ball, no referee', kind: 'ball', seats: 6, skill: 0.4, own: 'Send the ball over last in 2 photos', of: 2, want: function (M) { return pics(M, function (r, p, pic) { return r.pts > 0 && pic.hold & 2; }); } },
    { n: 'The cloakroom queue', by: 'Two to a scarf, nobody looking down', kind: 'scarf', seats: 6, skill: 0.4, own: 'Catch the most people in 2 photos', of: 2, want: function (M) { return pics(M, function (r) { return r.star; }); } },
    { n: 'Opening the duck pond', by: 'The park wants it on a postcard', kind: 'ducks', seats: 4, skill: 0.4, own: 'Bring the longest line to 2 photos', of: 2, want: function (M) { return pics(M, function (r) { return r.star; }); } },
    { n: 'Outside the stage door', by: 'A fan club with one camera between them', kind: 'fans', seats: 4, skill: 0.45, own: 'Get 3 photos with your idol', of: 3, want: function (M) { return pics(M, function (r) { return r.pts >= SQ.FANS.got; }); } },
    { n: 'Hay fever at the flower show', by: 'The Sunflower Society, judging today', kind: 'sneeze', seats: 4, skill: 0.45, own: 'Stay clear, or stop a sneeze, in 4 photos', of: 4, want: function (M) { return pics(M, function (r, p, i) { return r.pts >= 100; }); } },
    { n: 'Power cut at number nine', by: 'The fuse has gone. The cake has not', kind: 'cake', tw: 'dark', seats: 5, skill: 0.35, own: 'Never get caught moving', of: 5, want: function (M) { return pics(M, function (r) { return r.by !== 99; }); } },
    { n: 'The cat on the see-saw', by: 'The park keeper. It is not his cat', kind: 'seesaw', seats: 5, skill: 0.45, own: 'Be up high in 4 photos', of: 4, want: function (M) { return pics(M, function (r) { return r.pts > 0; }); } },
    { n: 'Two families, one arch', by: 'The vicar. Both mothers have paid him', kind: 'wedding', seats: 6, skill: 0.5, own: 'Be in 3 photos that your family wins', of: 3, want: function (M) { return pics(M, function (r) { return r.pts > 100; }); } },
    { n: 'Coach party, ten minutes', by: 'The coach driver. The engine is still running', kind: 'pano', seats: 4, skill: 0.5, own: 'Be in all four bits of 2 panoramas', of: 2, want: function (M) { return pics(M, function (r) { return r.by === SQ.PANO.n; }); } },
    { n: 'Cruise staff photo', by: 'The purser, who said it would be flat today', kind: 'class', tw: 'sea', seats: 5, skill: 0.4, own: 'Be seen in 5 of 6 photos', of: 5, want: function (M) { return pics(M, function (r) { return r.see > 0.5; }); } },
    { n: 'The photographer is off sick', by: 'The agency. Just take it in turns, they said', kind: 'camera', seats: 4, skill: 0.4, own: 'Cut 3 people out of your own photos', of: 3, want: function (M) { return M.pics.reduce(function (n, p) { return n + (p.hold === 0 ? SQ.missed(p) : 0); }, 0); } },
    { n: 'Opening day at the hat shop', by: 'The hatter. None of these are paid for', kind: 'hats', seats: 5, skill: 0.45, own: 'Wear the most hats in 2 photos', of: 2, want: function (M) { return pics(M, function (r) { return r.star; }); } },
    { n: 'Rehearsal at the dance school', by: 'The teacher. The big mirror is at the menders', kind: 'mirror', seats: 4, skill: 0.4, own: 'Be a good reflection in 2 photos', of: 2, want: function (M) { return pics(M, function (r) { return r.by >= 0 && r.star; }); } },
    { n: 'The garden party', by: 'The host, who has opened all the windows', kind: 'who', seats: 5, skill: 0.4, own: 'Be clear of the cloud in 3 photos', of: 3, want: function (M) { return pics(M, function (r) { return r.by !== 0 && r.pts >= SQ.WHO.clear; }); } }
  ];
  function ticks(M, job) { var r = ranks(M).filter(function (q) { return q.i === 0; })[0].rank; return [r <= Math.ceil(job.seats / 2), job.want(M) >= job.of, r === 1]; }

  G.SQShow = { DARES: DARES, dare: dare, dared: dared, dareText: dareText, ABOUT: ABOUT, TW: TW, AW: AW, JOBS: JOBS, INTRO: INTRO, title: title, plan: plan, make: make, skills: skills, rival: rival, step: step, keep: keep, add: add, ranks: ranks, photos: photos, awards: awards, ticks: ticks, packShow: packShow, unpackShow: unpackShow, packPic: packPic, unpackPic: unpackPic };
  if (typeof module === 'object' && module.exports) module.exports = G.SQShow;
})(typeof window === 'object' ? window : globalThis);
