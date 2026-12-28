/*
 * Say Squish!: the rules (window.SQ). No drawing, no clock, no Math.random: one seeded stream per match, fixed steps of
 * 1/60 s, so node can play whole matches (tests/rules.mjs) and every phone can work out the same photo from the same numbers.
 *
 * THE STAGE, seen from the camera: x runs left to right (0 is the middle), z runs away from the camera (0 is the front
 * edge, DEEP the back), y is up. A squishy is a disc of radius R on the floor with a pillow standing on it.
 * THE PICTURE: project() turns a place on the stage into the flat picture, in units (1 = one squishy at the front edge).
 * judge() takes DOTS over each face and counts the ones that are inside the frame and not behind somebody nearer. The
 * drawing uses the same project() and the same body outline (inBody), so what scores is what you see.
 * THE KINDS OF ROUND (KINDS), all with the same thumb and button:
 *   class   get your face in the frame and hold still to smile. The star's place counts double. The frame moves every time.
 *   hide    the camera sees the whole stage: hide your face behind people and cardboard cutouts. A hop knocks a cutout over.
 *   orders  the photographer shouts an order a few seconds before the flash (ORDERS). 100 for doing it, up to 50 more for being seen doing it.
 *           In the later photos they change their mind on the way ('left>right') or want two things at once ('left+jump'): DRILL says which photo gets which.
 *   selfie  the frame follows whoever has the phone. Bump them hard to take it, or photobomb.
 *   cake    Grandma naps by her cake. Carry slices to a basket. No countdown: one eye opens, and whoever still moves at the flash loses that nap's cake.
 *   stools  stools drop out of the ceiling, fewer every time. Be on one at the flash. A hop knocks somebody off theirs, and it's yours if you're quick.
 *           Sitting down, a hop on the spot dodges: whoever is diving at you goes sprawling underneath, and you land on your stool again.
 *   pile    climb on each other: a hop lands on a head and stays there. The higher you stand, the more you get; whoever carries people gets a little too.
 *   pie     pies wait on trolleys. Touch one to take it; the button throws it while you hold it, and hops when you don't. Clean faces score, and so does
 *           everybody who is wearing your cream. A pie in your hand takes the first hit for you.
 *   ball    two teams, one photo each, one enormous beach ball. Whichever half it is in at the flash is ruined, and the other team is paid. A hop boots
 *           it over the line, walking only leans on it, and running into it flat out flattens you.
 *   scarf   everybody shares a long scarf with one other person, somebody new for every photo. Pull it tight and whoever runs into it goes down, wound up in it
 *           until they wriggle out (HOP). A hop clears it. Being on your feet pays, and so does everybody lying in your scarf. The odd one out gets a coat stand.
 *   ducks   ducklings wander in, and each one follows whoever it meets first. Fall over and your whole line runs for it. The camera only wants a bit of the pond, so bring them back in time.
 *   fans    everybody has an idol, picked in secret, somebody new for every photo: be right beside them when it flashes. Hang around them for
 *           too long first and you are caught, and get nothing. Somebody has picked you too, and getting away from them pays as well.
 *   sneeze  one of you (two with six or more) is about to sneeze and only they know. A second or so before the photo their nose gives them away.
 *           It blows over everybody close by: the sneezer is paid for each, the others for staying up, and more for jumping on the sneezer in time.
 *           With two, stopping it pays less, and a sneeze that catches nobody still pays the sneezer a little (AH.stop, AH.miss).
 *   seesaw  everybody is on one plank and the picture only takes in whoever is up high. Weight tips it, and so does a cat that keeps walking up and down.
 *           It pays more for each person who isn't up there with you.
 *   camera  one of you is behind the camera, off the stage (off stays at 1), and steers the picture with the stick. They are paid for everybody who isn't in it (with five or fewer, a little even when that is nobody, and being cut out still pays a little: CAM.tried, CAM.least), and the button
 *           takes the photo before the clock does. The others run after the picture. Everybody gets the camera the same number of times.
 *   hats    hats lie about and more drop from above. Walk over one and it goes on top of the ones you wear, up to seven. Run into somebody fast and their top one
 *           flies off; hop onto them and two do. More hats, slower feet. Every hat on your head at the flash is points, and the most of all gets a bonus.
 *   mirror  pairs on two sides of a pane of glass: one is real, the other is their reflection and must be in the mirrored spot when it flashes, with no warning.
 *           The reflection is paid for how near that they are, the real one for how far. Roles swap and pairs change every photo (cast()).
 *   who     one person, or the dog, keeps letting out green puffs (culprit()); only they are told. A puff shows a moment late and a little way off from where
 *           it was let out (puffAt, lateOf). At the flash a big cloud goes off round the culprit: the culprit is paid for each person in it, the rest for
 *           being out of it, and more for having somebody who isn't the culprit beside them (company()).
 * S.hold: who has the phone (selfie) or the camera (camera), or three bits for everybody (slot()): cake has a slice (1) and slices in the basket (2, 4); hats how many are worn; stools sits; pile how high up; ball the team (1) and who booted it last (2); scarf the seat of whoever is on the other end (your own: the coat stand); sneeze has the sneeze (1), it went off or got you (2), it was squashed or you squashed it (4); pie holds a pie (1), cream on the face, fading from 3 to 0 (2, 4).
 * tw: a twist on a round (ice, moon, wind, dark or sea). dbl: the last round of a show counts double.
 * pack() and unpack() turn a whole round into one short line of text and back: that is what the phone running a match sends the others, and all that
 * the next phone needs to carry on if it leaves (net.js). solo() moves one person only, for the others' own thumbs while they wait for the answer.
 */
(function (G) {
  'use strict';
  var HZ = 60, DT = 1 / HZ, R = 0.5, DEEP = 4.2, RISE = 0.6, TAU = Math.PI * 2;
  var F = {                                   // how it feels
    run: 3.5, grip: 15, stop: 13,             // top speed, how fast you get to it, how fast you stop
    hop: 6.5, lunge: 4.0, fall: 20,           // up, forward, gravity
    wait: 0.95,                               // between hops: get your breath back
    push: 0.62, knock: 5.6, heavy: 3,         // ordinary shoving; what a hop into somebody does; how much heavier you are standing still
    flat: 1.15, down: 0.85,                   // seconds spent squashed after somebody lands on you; seconds on your back
    grin: 0.7, still: 0.9,                    // seconds of standing still to a full smile; what counts as still (speed)
    tired: 2.6                                // seconds a full smile lasts before the cheeks give up; moving rests them
  };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ------------------------------------------------------------------ the picture
  var TALL = 1.34, WIDE = 1, PEAR = 0.13, FACE = 0.8, FR = 0.33;      // a body's height and width, how much wider the bottom is than the top, where the middle of its face is, how big the face is
  function scaleAt(z) { return 1 / (1 + 0.08 * z); }
  function project(x, y, z) { var s = scaleAt(z); return { x: x * s, y: z * RISE * s + y * s, s: s }; }      // y up, from the front edge of the stage
  // the outline of somebody in the picture: middle, half width, half height, turn. Squashed people are low and wide.
  function outline(p) {
    var f = p.flat > 0 ? squash(p.flat) : 0, h = TALL * (1 - 0.52 * f), w = WIDE * (1 + 0.42 * f), a = tilt(p), q = project(p.x, p.y, p.z);
    var cy = q.y + h * 0.5 * q.s; if (a) cy = q.y + (h * 0.5 * Math.abs(Math.cos(a)) + w * 0.5 * Math.abs(Math.sin(a))) * q.s;
    return { x: q.x, y: cy, w: w * 0.5 * q.s, h: h * 0.5 * q.s, a: a, s: q.s, f: f };
  }
  function squash(t) { return t > F.flat - 0.08 ? (F.flat - t) / 0.08 : clamp(t / 0.3, 0, 1); }
  function tilt(p) { if (!(p.down > 0)) return 0; var t = F.down - p.down, k = t < 0.14 ? t / 0.14 : p.down < 0.2 ? p.down / 0.2 : 1; return p.side * k * 1.75; }
  function inBody(o, x, y) {                                // a gumdrop: a superellipse, wider at the bottom
    var dx = x - o.x, dy = y - o.y, c = Math.cos(o.a), s = Math.sin(o.a), v = (dy * c - dx * s) / o.h, u = Math.abs((dx * c + dy * s) / (o.w * (1 - PEAR * v))); v = Math.abs(v);
    return u < 1 && v < 1 && u * u * u + v * v * v < 1;
  }
  function faceAt(o) { var up = (FACE / TALL - 0.5) * 2 * o.h; return { x: o.x - Math.sin(o.a) * up, y: o.y + Math.cos(o.a) * up, rx: FR * o.s * (1 + 0.42 * o.f), ry: FR * o.s * (1 - 0.45 * o.f) }; }
  var CUT = { w: 1.12, h: 1.5, r: 0.36 };                   // a cardboard cutout
  var DOTS = (function () { var l = [[0, 0]], i; for (i = 0; i < 8; i++) l.push([Math.cos(i * TAU / 8) * 0.5, Math.sin(i * TAU / 8) * 0.5]); for (i = 0; i < 12; i++) l.push([Math.cos(i * TAU / 12) * 0.92, Math.sin(i * TAU / 12) * 0.92]); return l; })();
  function inFrame(f, x, y) { return x > f.x - f.w / 2 && x < f.x + f.w / 2 && y > f.y - f.h / 2 && y < f.y + f.h / 2; }
  // how much of everybody's face the camera sees (0 to 1), who is hiding it, and how much was simply outside the frame
  function judge(ps, frame, props) { var os = ps.map(outline), cs = (props || []).map(cutout); return ps.map(function (p, i) { return look(ps, os, i, frame, props, cs); }); }
  function cutout(b) { var q = project(b.x, 0, b.z); return { x: q.x, y: q.y + CUT.h / 2 * q.s, w: CUT.w / 2 * q.s, h: CUT.h / 2 * q.s, a: 0, s: q.s, f: 0 }; }
  function look(ps, os, i, frame, props, cs) {
      var p = ps[i], f = faceAt(os[i]), see = 0, out = 0, by = {}, n, d, x, y, k, hid;
      for (n = 0; n < DOTS.length; n++) {
        d = DOTS[n]; x = f.x + d[0] * f.rx; y = f.y + d[1] * f.ry;
        if (!inFrame(frame, x, y)) { out++; continue; }
        hid = -1; for (k = 0; k < ps.length; k++) if (k !== i && ps[k].z < p.z && !ps[k].off && inBody(os[k], x, y)) { hid = k; break; }
        if (hid < 0 && cs) for (k = 0; k < cs.length; k++) if (!props[k].down && props[k].k < 3 && props[k].z < p.z && inBody(cs[k], x, y)) { hid = 100 + k; break; }
        if (hid < 0) see++; else by[hid] = (by[hid] || 0) + 1;
      }
      var top = -1; for (k in by) if (top < 0 || by[k] > by[top]) top = +k;
      return { see: p.off ? 0 : see / DOTS.length, out: p.off ? 1 : out / DOTS.length, by: top };
  }

  // ------------------------------------------------------------------ a round
  var KINDS = { class: { shots: 6, show: 3.6 }, hide: { shots: 5, show: 3.6 }, orders: { shots: 7, show: 2.8 }, selfie: { shots: 7, show: 3 }, cake: { shots: 5, show: 3.2 }, stools: { shots: 5, show: 3 }, pile: { shots: 5, show: 3.4 }, pie: { shots: 5, show: 3.4 }, ball: { shots: 5, show: 3.4 }, scarf: { shots: 5, show: 3.4 }, ducks: { shots: 5, show: 3.4 }, fans: { shots: 5, show: 3.6 }, sneeze: { shots: 5, show: 3.4 }, seesaw: { shots: 5, show: 3.4 }, wedding: { shots: 5, show: 3.4 }, pano: { shots: 12, show: 3.6 }, camera: { shots: 6, show: 3.4 }, hats: { shots: 5, show: 3.4 }, mirror: { shots: 6, show: 3.4 }, who: { shots: 5, show: 3.6 } }, NAMES = Object.keys(KINDS), STAR = 0.62;
  var ORDERS = ['jump', 'left', 'right', 'front', 'back', 'huddle', 'spread', 'nosmile', 'grin', 'freeze', 'star',
    'left>right', 'right>left', 'front>back', 'back>front', 'huddle>spread', 'grin>nosmile', 'left+jump', 'right+jump', 'back+jump', 'huddle+jump', 'left+grin', 'right+grin', 'front+nosmile', 'back+nosmile'],
    CHANGE = 2.2, DRILL = ['', '', '>', '', '+', '>', '+'], TWISTS = ['', 'ice', 'moon', 'wind', 'dark', 'sea'], PHASES = ['ready', 'go', 'show', 'over'];
  function halfFor(n, kind) { return kind === 'mirror' ? 2.2 + 0.12 * n : 1.45 + 0.11 * n + (kind === 'ducks' ? POND.room * Math.max(0, n - 4) : kind === 'hats' ? HATS.room * Math.max(0, n - 4) : 0); }      // Bad Mirror has a stage each side of the glass, and a crowd after ducklings or hats gets more room
  function stats() { return { hops: 0, flats: 0, got: 0, falls: 0, best: 0, none: 0, star: 0, off: 0 }; }
  function body(i, x, z) { return { i: i, x: x, y: 0, z: z, vx: 0, vy: 0, vz: 0, mx: 0, mz: 0, hop: false, cd: 0, held: 0, calm: 0, safe: 0, used: false, flat: 0, down: 0, side: 1, off: 0, smile: 0, ouch: 0, air: false, face: 1, sum: 0, st: stats(), ai: null, g: 0, on: -1, ox: 0, oz: 0, sit: false, lock: 0, push: 0, claim: -1, mine: 0, snug: 0, duck: 0, goo: 0, by: -1, arm: 0 }; }
  function feel(tw, kind) { var f = {}; for (var k in F) f[k] = F[k]; f.glide = f.run; if (kind === 'pile') { f.hop = 8.3; f.lunge = 1.6; f.glide = 2; f.wait = 0.35; } if (kind === 'seesaw') { f.hop = SEE.hop; f.lunge = 3.4; } if (tw === 'ice') { f.grip = 2.6; f.stop = 1.1; f.run = 4; f.still = 1.6; } else if (tw === 'moon') { f.fall = 9; f.hop = 5.6; f.lunge = 3.4; f.wait = 0.6; } return f; }
  // o: { kind, n, seed, bots: [skill, or null for a person], shots, tw, dbl, sums }
  function newRound(o) {
    var a, i, k, seat = [], rand = rng(o.seed), n = o.n, kind = KINDS[o.kind] ? o.kind : 'class';
    var S = { kind: kind, n: n, seed: o.seed >>> 0, rand: rand, tick: 0, ph: 'ready', t: 1.6, len: 6, shot: 0, shots: o.shots || KINDS[kind].shots, ps: [], ev: [], pics: [], bots: o.bots || [], half: halfFor(n, kind), tw: o.tw || '', f: feel(o.tw, kind), dbl: o.dbl ? 2 : 1, frame: null, to: null, star: null, props: [], order: '', said: [], hold: BITS[kind] ? 0 : -1, held: 0, phone: null };
    for (i = 0; i < n; i++) seat.push(i); for (i = n - 1; i > 0; i--) { k = Math.floor(rand() * (i + 1)); a = seat[i]; seat[i] = seat[k]; seat[k] = a; }      // places are drawn, not given
    for (i = 0; i < n; i++) { a = body(i, (seat[i] - (n - 1) / 2) * (S.half * 1.7 / n), 0.8 + (seat[i] % 3) * 1.1); a.sum = o.sums ? o.sums[i] | 0 : 0; S.ps.push(a); }
    if (kind === 'camera') S.shots = CAM.shots[n]; aim(S); return S;
  }
  function whole(S) { var h = S.kind === 'cake' ? 4.3 : S.kind === 'seesaw' ? SEE.top + 0.1 : S.kind === 'hats' ? HATS.high : 3.5; return { x: 0, y: h / 2 - 0.03, w: S.half * 2 + 1, h: h }; }
  // three bits for everybody, in S.hold
  var BITS = { cake: 1, stools: 1, pile: 1, pie: 1, ball: 1, scarf: 1, fans: 1, sneeze: 1, wedding: 1, hats: 1 };
  function slot(S, i) { return S.hold > 0 ? S.hold >> 3 * i & 7 : 0; }
  function put(S, i, v) { S.hold = S.hold & ~(7 << 3 * i) | v << 3 * i; }
  function copyF(f) { return { x: f.x, y: f.y, w: f.w, h: f.h }; }
  // the photographer never stays put: what the next picture will be
  // Panorama: one wide photo taken in strips, side by side. Run along with the camera and you are in it several times
  var PANO = { n: 4, face: 0.55, win: 25, lead: 3, len: [1.0, 0.75, 0.55], click: 0.28, slim: 0.8, few: [0.55, 0.75] };     // slim: how much of a strip the frame covers with 2 or 3 of you; few: how much of the time you get with 2, with 3
  function copies(S, i) { var c = 0, k = S.shot - S.shot % PANO.n, P; for (; k < S.shot; k++) { P = S.pics[k]; if (P && P.rows[i].pts > 0) c++; } return c; }     // how often you are already in this one
  // the next strip: beside the last one, going the same way. Which way that is can be told from where the last one was
  function strip(S, was) {
    var k = S.shot % PANO.n, w = (S.half * 2 + 0.4) / PANO.n, e = S.half + 0.2 - w / 2, few = S.ps.length < 4, wide = few ? w * PANO.slim : w, d;
    if (!k || !was) { d = S.rand() < 0.5 ? -1 : 1; S.to = { x: d * e, y: 1.3, w: wide, h: 2.7 }; S.len = PANO.lead; }
    else { d = (k - 1 < (PANO.n - 1) / 2 ? -1 : 1) * (was.x < 0 ? -1 : 1); S.to = { x: d * (k * w - e), y: 1.3, w: wide, h: 2.7 }; S.len = PANO.len[Math.min(PANO.len.length - 1, Math.floor(S.shot / PANO.n))] * (few ? PANO.few[Math.max(0, S.ps.length - 2)] : 1); }
    if (!was) S.frame = { x: S.to.x, y: 1.3, w: wide, h: 2.7 };
  }
  // Bad Photographer: one of you steers the picture, and is paid for everybody who isn't in it. The others run after it. Everybody gets the camera the same number of times,
  // so how many photos there are, and how long each one is, goes by how many of you there are. The picture has weight: how fast it is going is in S.to (where it will be if it keeps going
  // for another CAM.see of a second), so that is what a bot looks at and what another phone is sent
  var CAM = { feint: 0.3, a: 0.45, b: 0.6, wide: 1.5, more: 0.14, top: 6.5, grip: 2.4, over: 0.8, out: 0.35, see: 0.4, wait: 0.42, shots: [0, 0, 8, 6, 8, 5, 6, 7, 8], len: [0, 0, 4.5, 7, 4.5, 8.5, 7, 5.5, 4.5], front: 160, pay: [0, 0, 90, 96, 35, 32, 21, 14, 13], least: [0, 0, 32, 32, 24, 16, 0, 0, 0], tried: [0, 0, 32, 32, 24, 16, 0, 0, 0] };
  function whose(S, k) { var r = rng(S.seed + 83), l = [], i, j, q; for (i = 0; i < S.n; i++) l.push(i); for (i = S.n - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); q = l[i]; l[i] = l[j]; l[j] = q; } return l[k % S.n]; }     // the order is drawn once a round
  function behind(S, i) { return S.kind === 'camera' && S.hold === i; }
  function speed(S) { return (S.to.x - S.frame.x) / CAM.see; }
  function ready(S) { return S.ph === 'go' && S.t < S.len * (1 - CAM.wait); }      // may the button be pressed yet?
  function reel(S) { return S.half + CAM.over - S.frame.w / 2; }                       // how far to each side the picture goes
  function handover(S, was) {
    var w = CAM.wide + CAM.more * S.n, p = S.ps[S.hold], q; S.hold = whose(S, S.shot); q = S.ps[S.hold]; S.len = CAM.len[S.n];
    S.frame = { x: was ? was.x : 0, y: 1.3, w: w, h: 2.7 }; S.to = copyF(S.frame);
    if (p && p !== q) { p.off = 0; p.x = clamp((S.rand() * 2 - 1) * S.half, 0.6 - S.half, S.half - 0.6); p.z = DEEP; }
    q.off = 1; q.y = q.vx = q.vy = q.vz = q.flat = q.down = q.g = q.smile = q.held = 0; q.air = false; q.on = -1; S.ev.push({ k: 'phone', p: q.i });
  }
  function steer(S, mx) { var v = speed(S), r = reel(S); v += (mx * CAM.top - v) * Math.min(1, CAM.grip * DT); S.frame.x += v * DT; if (Math.abs(S.frame.x) > r) { S.frame.x = clamp(S.frame.x, -r, r); v = 0; } S.to.x = S.frame.x + v * CAM.see; }
  function missed(P) { return P.rows.filter(function (r, i) { return i !== P.hold && r.see < CAM.out; }).length; }          // how many of them aren't in it
  function aim(S) {
    if (S.kind === 'camera') { S.star = null; S.order = ''; handover(S, S.frame); return; }
    var rand = S.rand, n = S.n, was = S.frame, i, x, q; S.len = 5.4 + rand() * 1.8; S.star = null; S.order = '';
    if (S.kind === 'pano') { strip(S, was); return; }
    if (S.kind === 'ducks') { var dw = (S.half * 2 + 1) * POND.wide, dr = S.half + 0.4 - dw / 2; i = 0; do x = (rand() * 2 - 1) * dr; while (was && Math.abs(x - was.x) < dr * 0.6 && ++i < 20); S.to = { x: x, y: 1.3, w: dw, h: 2.7 }; if (!was) S.frame = { x: 0, y: 1.3, w: dw, h: 2.7 }; S.len = 5.6 + rand() * 1.6; brood(S); }
    else if (S.kind === 'seesaw') { S.to = { x: 0, y: (SEE.top + SEE.cut) / 2, w: S.half * 2 + 0.8, h: SEE.top - SEE.cut }; if (!was) S.frame = copyF(S.to); if (!S.props.length) { S.props = [{ x: 0, z: 0, k: 10, down: 0 }, { x: S.half * 0.8 * (S.rand() < 0.5 ? 1 : -1), z: 1.42, k: 11, down: 0 }]; S.sway = 0; S.nap = 1.2; } }
    else if (S.kind === 'sneeze') { var hw = (S.half * 2 + 1) * AH.wide, hr = S.half + 0.4 - hw / 2; i = 0; do x = (rand() * 2 - 1) * hr; while (was && Math.abs(x - was.x) < hr * 0.6 && ++i < 20); S.to = { x: x, y: 1.3, w: hw, h: 2.7 }; if (!was) S.frame = { x: 0, y: 1.3, w: hw, h: 2.7 }; S.len = AH.len + rand() * 1.8; tickle(S); }
    else if (S.kind === 'wedding') { var gw = (S.half * 2 + 1) * WED.wide, gr = S.half + 0.4 - gw / 2; i = 0; do x = (rand() * 2 - 1) * gr; while (was && Math.abs(x - was.x) < gr * 0.6 && ++i < 20); S.to = { x: x, y: 1.3, w: gw, h: 2.7 }; if (!was) S.frame = { x: x, y: 1.3, w: gw, h: 2.7 }; S.len = 6 + rand() * 1.6; guests(S); }
    else if (S.kind === 'fans') { var fw = (S.half * 2 + 1) * FANS.wide, fr = S.half + 0.4 - fw / 2; i = 0; do x = (rand() * 2 - 1) * fr; while (was && Math.abs(x - was.x) < fr * 0.6 && ++i < 20); S.to = { x: x, y: 1.3, w: fw, h: 2.7 }; if (!was) S.frame = { x: 0, y: 1.3, w: fw, h: 2.7 }; S.len = 6 + rand() * 1.6; pair(S); }
    else if (S.kind === 'class') {                 // somewhere else along the stage, a different size, and it looks at one row: the front, the middle or the back
      var w = (1.1 + 0.16 * n) * (0.86 + rand() * 0.3), room = Math.max(0.2, S.half - w / 2 + 0.15), h = 1.45 + rand() * 0.6, row = 0.2 + rand() * (DEEP - 0.6), edge = Math.max(0.1, w / 2 - 0.6); i = 0;
      do x = (rand() * 2 - 1) * room; while (was && Math.abs(x - was.x) < room * 0.6 && ++i < 20);
      if (!S.shot) { h = 2.3; row = 1.3; }    // the first one is wide, so everybody sees how it works
      q = project(0, FACE, row); S.to = { x: x, y: Math.max(h / 2 + 0.05, q.y), w: w, h: h }; if (!was) S.frame = { x: 0, y: 1.4, w: w, h: 2.3 };
      S.star = { x: clamp((x + (rand() * 2 - 1) * edge) / q.s, -S.half + 0.5, S.half - 0.5), z: Math.max(0.12, row - 0.45) };
    } else if (S.kind === 'selfie') {
      S.len = 4.6 + rand() * 1.6; S.to = { x: 0, y: 1.4, w: 1.65 + 0.07 * n, h: 2 }; if (!was) S.frame = copyF(S.to); if (S.hold < 0 && !S.phone) S.phone = { x: 0, z: 1.8 };
    } else {
      S.to = whole(S); if (!was || S.kind !== 'pile') S.frame = whole(S); if (BITS[S.kind]) S.hold = 0;
      if (S.kind === 'hide') {
        S.len = 6 + rand() * 1.6; var m = Math.max(1, Math.round(n * 0.36)); S.props = []; for (i = 0; i < m; i++) { q = 0; do { x = (rand() * 2 - 1) * (S.half - 0.7); q++; } while (q < 30 && S.props.some(function (b) { return Math.abs(b.x - x) < 1.05; })); S.props.push({ x: x, z: 0.9 + rand() * (DEEP - 2.1), k: Math.floor(rand() * 3), down: 0 }); }
      } else if (S.kind === 'cake') {
        S.len = 3.6 + rand() * 4; S.props = [{ x: 0, z: 3, k: 3, down: 0 }, { x: 0.7 - S.half, z: 0.8, k: 4, down: 0 }, { x: S.half - 0.7, z: 0.8, k: 4, down: 0 }];
      } else if (S.kind === 'stools') {       // fewer every time, down to one
        var c = clamp(Math.round(n * [0.75, 0.6, 0.5, 0.35, 0][Math.round(S.shot * 4 / Math.max(1, S.shots - 1))] || 0), 1, 6); S.props = []; S.ps.forEach(function (p) { p.g = 0; p.sit = false; p.lock = p.duck = p.mine = p.snug = 0; });
        for (i = 0; i < c; i++) { q = 0; do { x = (rand() * 2 - 1) * (S.half - 0.6); w = 0.4 + rand() * (DEEP - 0.8); q++; } while (q < 40 && S.props.some(function (b) { return Math.hypot(b.x - x, b.z - w) < 1.25; })); S.props.push({ x: x, z: w, k: 5, down: 0 }); }
        S.len = lands(c - 1) + 2.4 + rand() * 0.8;
      } else if (S.kind === 'mirror') { S.len = 4.4 + rand() * 2.8; stand(S);
      } else if (S.kind === 'who') { S.len = 6.6 + rand() * 1.4; S.props = []; S.past = [];
      } else if (S.kind === 'hats') { S.len = 6.6 + rand() * 1.4; milliner(S);
      } else if (S.kind === 'pie') { S.len = 5.8 + rand() * 1.4; S.props = trolleys(S); S.ps.forEach(function (p) { put(S, p.i, 0); p.goo = p.arm = 0; p.by = -1; }); }
    else if (S.kind === 'ball') { S.len = 6.4 + rand() * 1.8; serve(S); }
    else if (S.kind === 'scarf') { S.len = 5.6 + rand() * 1.6; tie(S); }
    else if (S.kind === 'pile') {         // and everybody off, all over the place
        S.len = 7 + rand() * 1.2; S.ps.forEach(function (p) { if (p.on >= 0) { p.on = -1; p.air = p.used = true; p.vy = 2 + rand() * 2; var u = rand() * 2 - 1; p.vx = (u < 0 ? -1 : 1) * (2.4 + Math.abs(u)); p.vz = (rand() * 2 - 1) * 2; } });      // always well to one side: straight up came down on the same head, and whoever was on top kept the place
      } else {
        S.len = 4.7 + rand() * 0.8; do S.order = ORDERS[Math.floor(rand() * ORDERS.length)]; while (S.said.indexOf(S.order) >= 0 || (/[>+]/.exec(S.order) || [''])[0] !== DRILL[S.shot % 7] || (n < 3 && /huddle|spread/.test(S.order))); S.said.push(S.order); if (S.said.length > 8) S.said.shift(); if (S.order.indexOf('star') === 0) S.star = { x: (rand() * 2 - 1) * (S.half - 0.8), z: 0.5 + rand() * (DEEP - 1) };
      }
    }
  }
  // ---- Grandma. Everything about her comes from the clock and the seed, so every phone sees the same. eye: how far open, wake: she is about to look, stir: a false alarm
  var WAKE = 0.95;
  function nap(S) {
    if (S.ph === 'show' || S.ph === 'over') return { eye: 1, wake: true, stir: false }; if (S.ph !== 'go') return { eye: 0, wake: false, stir: false }; if (S.t < WAKE) return { eye: clamp((WAKE - S.t) / 0.25, 0, 1) * (S.t < 0.12 ? 1 : 0.55), wake: true, stir: false };
    var rand = rng(S.seed + S.shot * 97 + 5), a = rand(), at = WAKE + 1.3 + rand() * Math.max(0, S.len - WAKE - 3), d = at - S.t, on = a < 0.6 && S.len > 5 && d >= 0 && d < 0.6; return { eye: on ? 0.4 * Math.min(1, d / 0.15, (0.6 - d) / 0.15) : 0, wake: false, stir: on };
  }
  // ---- the wind twist: a big fan at one side. It blows once early on, and again right through the photo. Like the nap it comes from the seed and the clock, so
  // every phone sees the same gusts and nothing about them is sent. It carries people along rather than changing how fast they walk: a pose still counts as standing still
  var WIND = { v: 1.1, air: 1.5, low: 0.3, up: 0.35, warn: 0.8 };
  function fan(S) { return S.shot % 2 ? -1 : 1; }                                       // which way it blows: 1 is to the right. By the photo's number alone, so a photo knows it too
  function gust(S, t) {                                                                 // how hard with t seconds to go, 0 to 1; below 0 while the fan is only speeding up
    if (S.tw !== 'wind' || S.ph !== 'go') return 0; if (t == null) t = S.t; var rand = rng(S.seed + S.shot * 97 + 23); rand(); var a = S.len - 0.9 - rand() * 0.7, b = 1.15 + rand() * 0.5, w = WIND, e = Math.max(a - 1.1, b + w.warn), early = a - e > 0.65;   // a short photo has no room for the first one: the second always gets its warning
    if (t <= b) return Math.min(1, (b - t) / w.up); if (early && t <= a && t > e) return Math.min(1, (a - t) / w.up, (t - e) / w.up); return t < b + w.warn ? -1 + (t - b) / w.warn : early && t > a && t < a + w.warn ? -1 + (t - a) / w.warn : 0;
  }
  function place(p) { return p.tw === 'ice' || p.tw === 'moon' || p.tw === 'sea' ? p.tw : p.kind || 'class'; }       // where a round is: ice and the moon are places of their own, the wind blows and the lights go out wherever the round already is
  // ---- the sea twist: the room is a cabin on a ship and rolls from side to side. Everybody on their feet slides to whichever side is down, one way and then the other,
  // and every photo is taken at the very top of a roll. Nobody slides while they are in the air, so a hop in time keeps you where you are. By the clock alone, like the fan
  var SEA = { v: 1.5, turn: 3.2 };
  function heel(S, t) { if (S.tw !== 'sea' || S.ph !== 'go') return 0; if (t == null) t = S.t; return fan(S) * Math.cos(2 * Math.PI * t / SEA.turn) * clamp((S.len - t) / 0.7, 0, 1); }   // how far over the room is: 1 is all the way down on the right
  function blow(S, p, t) { if (S.tw === 'sea') return p.sit || p.on >= 0 || p.air ? 0 : heel(S, t) * SEA.v; var g = p.sit || p.on >= 0 ? 0 : Math.max(0, gust(S, t)); return g && fan(S) * g * WIND.v * (p.air ? WIND.air : p.flat > 0 || p.down > 0 ? WIND.low : 1); }
  function drift(S, p) { var x = 0, t; for (t = Math.min(S.t, 1.7); t > 0; t -= 0.1) x += blow(S, p, t) * Math.min(t, 0.1); return x; }   // how far the last gust, or what is left of it, will carry somebody who stands still
  // ---- stools. When number j hits the floor (seconds into the shot), and how high up it is now (99: not to be seen yet; its shadow is, 0.8 s before)
  var SEAT = 0.44; function lands(j) { return 0.95 + j * 0.42; }
  function above(S, j) { if (S.ph === 'show' || S.ph === 'over') return 0; if (S.ph !== 'go') return 99; var d = lands(j) - (S.len - S.t); return d <= 0 ? 0 : d > 0.42 ? 99 : 12 * d + 14 * d * d; }
  function told(S) { return S.kind === 'orders' && S.ph === 'go' && S.len - S.t > 0.8; }
  function pan(S) {
    if (S.kind === 'camera') { q = S.ps[S.hold]; steer(S, q ? q.mx : 0); return; }
    var f = S.frame, t = S.to, k = Math.min(1, 3.2 * DT), v = 2.6, q;
    if (S.kind === 'selfie') { q = S.hold >= 0 ? S.ps[S.hold] : S.phone; if (q) { var o = project(q.x, 0, q.z); t.x = clamp(o.x, -S.half, S.half); t.y = Math.max(t.h / 2, o.y + (FACE + 0.12) * o.s); } k = Math.min(1, 6 * DT); v = 5; }
    if (S.kind === 'pile') { q = 0; S.ps.forEach(function (p) { if (!p.off && !p.air) q = Math.max(q, project(0, p.y + TALL, p.z).y); }); t.h = clamp(q + 0.55, 3.5, 6.5); t.y = t.h / 2 - 0.03; k = Math.min(1, 5 * DT); }
    if (S.kind === 'pano' && S.shot % PANO.n) { f.x += (t.x - f.x) * Math.min(1, DT / Math.max(DT, S.t)); return; }     // an even sweep that is there when it clicks
    f.x += clamp((t.x - f.x) * k, -v * DT, v * DT); f.w += (t.w - f.w) * k; f.h += (t.h - f.h) * k; f.y += (t.y - f.y) * k;
  }
  function onStar(S, r) { var b = null, bd = r || STAR; if (!S.star) return -1; S.ps.forEach(function (p) { if (p.off) return; var d = Math.hypot(p.x - S.star.x, p.z - S.star.z); if (d < bd) { bd = d; b = p; } }); return b ? b.i : -1; }

  function step(S, inputs) {
    S.ev.length = 0; S.tick++; S.t -= DT;
    if (S.kind === 'pie' || S.kind === 'ball' || S.kind === 'scarf' || S.kind === 'ducks' || S.kind === 'hats') heal(S);
    if (S.ph === 'ready') { if (S.t <= 0) { S.ph = 'go'; S.t = S.len; S.ev.push({ k: 'go' }); } }
    else if (S.ph === 'show') { if (S.t <= 0) { S.shot++; if (S.shot >= S.shots) { S.ph = 'over'; S.t = 0; S.ev.push({ k: 'over' }); } else { aim(S); S.ph = 'go'; S.t = S.len; S.ev.push({ k: 'go' }); } } return; }
    else if (S.ph === 'over') return;
    var i, j, k, p, a; pan(S); S.held = Math.max(0, S.held - DT); if (S.kind === 'who') remember(S);
    for (i = 0; i < S.n; i++) { p = S.ps[i]; a = S.bots[i] != null ? think(S, p, S.bots[i]) : inputs && inputs[i]; thumb(p, a); }
    if (S.kind === 'pie') S.ps.forEach(function (p) { toss(S, p); });
    for (i = 0; i < S.n; i++) move(S, S.ps[i]);
    for (k = 0; k < 2; k++) for (i = 0; i < S.n; i++) { a = S.flip ? S.n - 1 - i : i; for (j = a + 1; j < S.n; j++) touch(S, S.ps[a], S.ps[j], k); } S.flip = !S.flip;
    for (i = 0; i < S.n; i++) { p = S.ps[i]; boards(S, p); edges(S, p); smile(S, p); } if (S.kind === 'ducks') waddle(S); if (S.kind === 'cake') S.ps.forEach(function (p) { cake(S, p); }); else if (S.kind === 'stools') stools(S); else if (S.kind === 'pile') pile(S); else if (S.kind === 'pie') pies(S); else if (S.kind === 'ball') roll(S); else if (S.kind === 'scarf') tug(S); else if (S.kind === 'fans') { if (S.ph === 'go') spot(S); } else if (S.kind === 'sneeze') nose(S); else if (S.kind === 'seesaw') teeter(S); else if (S.kind === 'hats') hatStep(S); else if (S.kind === 'who' && S.ph === 'go') puffs(S);
    if (S.phone) for (i = 0; i < S.n; i++) { p = S.ps[(i + S.tick) % S.n]; if (!p.off && p.down <= 0 && Math.hypot(p.x - S.phone.x, p.z - S.phone.z) < 0.75) { give(S, p); break; } }
    if (S.ph === 'go' && (S.t <= 0 || S.kind === 'camera' && S.ps[S.hold] && S.ps[S.hold].hop && ready(S))) snap(S);
  }
  function thumb(p, a) { p.mx = a ? clamp(+a.mx || 0, -1, 1) : 0; p.mz = a ? clamp(+a.mz || 0, -1, 1) : 0; p.hop = !!(a && a.hop); }
  function give(S, p) { S.phone = null; S.hold = p.i; S.held = 0.7; S.ev.push({ k: 'phone', p: p.i }); }
  function move(S, p) {
    var F = S.f; p.cd = Math.max(0, p.cd - DT); p.flat = Math.max(0, p.flat - DT); p.down = Math.max(0, p.down - DT); p.ouch = Math.max(0, p.ouch - DT); p.safe = Math.max(0, p.safe - DT);
    if (behind(S, p.i)) { p.off = 1; return; }
    if (p.off > 0) { p.off -= DT; if (p.off <= 0) { p.off = 0; p.y = 0; p.x = clamp((S.rand() * 2 - 1) * S.half, -S.half + 0.6, S.half - 0.6); p.z = DEEP; p.vx = p.vz = p.vy = 0; p.air = false; S.ev.push({ k: 'back', p: p.i }); } return; }
    var c, m = Math.hypot(p.mx, p.mz), mx = p.mx, mz = p.mz, slow = p.flat > 0 ? 0.5 : ahh(S, p.i) ? AH.slow : p.on >= 0 ? (p.push < 0 ? 0.06 : 0.45) : p.load ? (S.kind === 'cake' ? 0.62 : 0.75) : S.kind === 'hats' ? 1 - HATS.slow * slot(S, p.i) : S.kind === 'mirror' && cast(S)[p.i] < 0 ? MIRROR.drag : 1; p.lock = Math.max(0, p.lock - DT); p.mine = Math.max(0, p.mine - DT); p.snug = Math.max(0, p.snug - DT); if (m > 1) { mx /= m; mz /= m; m = 1; } if (m < 0.12 || p.down > 0) mx = mz = m = 0;
    if (!p.air) {
      if (p.on < 0 && p.y !== p.g) p.y = p.y > p.g ? Math.max(p.g, p.y - 5 * DT) : Math.min(p.g, p.y + 5 * DT);
      var g = m ? F.grip : p.down > 0 ? Math.min(4, F.stop) : F.stop, tx = mx * F.run * slow, tz = mz * F.run * slow, k = Math.min(1, g * DT); p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k;
      if (p.hop && !p.cd && p.down <= 0 && !ahh(S, p.i)) { p.air = true; p.used = false; p.cd = F.wait + 0.6; p.vy = F.hop * (p.flat > 0 ? 0.6 : 1); if (m) { c = F.lunge * (S.kind === 'mirror' && cast(S)[p.i] < 0 ? MIRROR.drag : 1); p.vx = mx * c; p.vz = mz * c; } p.duck = p.sit && !m ? 1 : 0; p.on = -1; p.g = 0; p.st.hops++; S.ev.push({ k: 'hop', p: p.i }); }
    } else { p.vx += (mx * F.glide - p.vx) * Math.min(1, 2 * DT); p.vz += (mz * F.glide - p.vz) * Math.min(1, 2 * DT); p.vy -= F.fall * DT; p.y += p.vy * DT; if (p.y <= 0) { p.y = 0; p.air = false; p.duck = 0; p.cd = S.kind === 'pie' ? PIE.wait : F.wait; S.ev.push({ k: 'land', p: p.i }); } }
    p.x += p.vx * DT; p.z += p.vz * DT; if (S.tw === 'wind' || S.tw === 'sea') p.x += blow(S, p) * DT; if (S.kind === 'seesaw' && !p.air) p.x += downhill(S, p) * DT; if (Math.abs(p.vx) > 0.4) p.face = p.vx < 0 ? -1 : 1;
  }
  function mass(p) { return p.sit ? 8 : p.down > 0 || p.flat > 0 ? 0.6 : p.air ? 1 : Math.hypot(p.mx, p.mz) < 0.12 ? F.heavy : 1; }
  function high(p) { return TALL * (p.flat > 0 ? 0.5 : p.down > 0 ? 0.6 : 1); }
  function hurt(p, v) { if (v > 1.7) { p.smile *= v > 3 ? 0 : 0.35; p.ouch = Math.max(p.ouch, clamp(v * 0.12, 0.2, 0.6)); } }
  function fell(S, p, dx) { if (p.down > 0.3) return; p.down = F.down; p.side = dx < 0 ? 1 : -1; p.smile = 0; p.st.falls++; S.ev.push({ k: 'fell', p: p.i }); }
  function rob(S, p, by) {
    if (S.kind === 'hats') { if (!p.mine) lose(S, p, HATS.barge, by); return; }
    if (ahh(S, p.i)) { put(S, p.i, 5); put(S, by.i, slot(S, by.i) | 4); S.ev.push({ k: 'stifle', p: p.i, by: by.i }); }
    if (S.kind === 'pie') { if (slot(S, p.i) & 1 && !(slot(S, by.i) & 1)) { put(S, p.i, slot(S, p.i) & 6); put(S, by.i, slot(S, by.i) | 1); S.ev.push({ k: 'pinch', p: by.i, q: p.i }); } return; }
    if (S.kind === 'selfie') { if (S.hold === p.i && !S.held) give(S, by); }
    else if (S.kind === 'cake') { var v = slot(S, p.i), w = slot(S, by.i); if (v & 1) { put(S, p.i, v & 6); if (!(w & 1) && w < 6) { put(S, by.i, w | 1); S.ev.push({ k: 'slice', p: by.i }); } else S.ev.push({ k: 'splat', p: p.i }); }
      // the plate is empty: what is in a basket is fair game, one slice a knock, and it still has to be carried home
      else if (v > 1 && !(w & 1) && w < 6 && !cakeLeft(S)) { put(S, p.i, v - 2); put(S, by.i, w | 1); S.ev.push({ k: 'slice', p: by.i }, { k: 'nick', p: p.i }); } }
    else if (S.kind === 'stools' && p.sit) { off(S, p, 0.9); if (!by.sit) seat(S, by, p.seat); }       // whoever knocks you off is on your stool at once
  }
  // just sat down: for half a second whoever jumps at you only bounces off. Back from a dodge it is much shorter, or everybody would hop a second before the flash and nothing more could happen
  var SNUG = 0.5, DUCK = 0.15; function snug(p) { return p.sit && p.snug > 0; }
  // p hopped up off their stool, and q goes by underneath. Whoever dived at them finds nobody there, and lies down
  function dodge(S, p, q) { if (!q.air || q.used || q.duck) return; q.used = true; fell(S, q, p.x - q.x); S.ev.push({ k: 'dodge', p: p.i, by: q.i }); }
  function touch(S, a, b, again) {
    if (a.off || b.off || S.kind === 'mirror' && twins(S, a, b)) return; var dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = R * 2 * 0.96; if (d >= min) return;
    if (a.duck || b.duck) return dodge(S, a.duck ? a : b, a.duck ? b : a);
    var up = a.y > b.y ? a : b, lo = up === a ? b : a; if (up.y > lo.y + high(lo)) return;
    if (S.kind === 'pile' && (up.air && up.vy > 0 || up.y - lo.y > 0.8)) return;     // on the way up, or standing on them
    // a hop from close by is a barge (below). From further off you are already over their head, and come down on it
    if (up.air && !lo.air && up.y > 0.45 && S.kind !== 'pile') {
      if (up.vy < 0 && up.y < 1 && !again && !up.used && snug(lo)) { up.used = true; up.vy = 3.8; S.ev.push({ k: 'bonk', p: lo.i, by: up.i, v: 0.5 }); return; }
      if (up.vy < 0 && up.y < 1 && !again && !lo.safe && !up.used) { lo.flat = F.flat; lo.safe = 2.4; lo.smile = 0; lo.ouch = 0.5; lo.vx *= 0.2; lo.vz *= 0.2; lo.st.flats++; up.st.got++; up.used = true; up.vy = 3.8; S.ev.push({ k: 'flat', p: lo.i, by: up.i }); rob(S, lo, up); return; }
      if (up.vy > 0) return;
    }
    if (d < 0.001) { dx = 0.01; dz = 0; d = 0.01; } var nx = dx / d, nz = dz / d, o = min - d, ma = mass(a), mb = mass(b), wa = mb / (ma + mb), wb = 1 - wa;
    if (S.kind === 'mirror' && !a.air && !b.air) o *= MIRROR.squeeze;     // on your feet you squeeze past: only a hop is a barge
    a.x -= nx * o * wa * 0.8; a.z -= nz * o * wa * 0.8; b.x += nx * o * wb * 0.8; b.z += nz * o * wb * 0.8;
    var rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (rv <= 0 || S.kind === 'mirror' && !a.air && !b.air) return;
    // a hop into somebody is a barge: it knocks them, and a quick one knocks them over
    var ba = a.air && !b.air && !a.used, bb = b.air && !a.air && !b.used, j;
    if ((ba || bb) && !again && rv > 1.8) {
      var who = ba ? a : b, hit = ba ? b : a, sx = ba ? nx : -nx, sz = ba ? nz : -nz, f = clamp(rv / F.lunge, 0.4, 1.3); hit.vx += sx * F.knock * f; hit.vz += sz * F.knock * f; who.vx *= 0.35; who.vz *= 0.35; who.used = true;
      if (snug(hit)) { hit.vx = hit.vz = 0; who.vx = -sx * 2; who.vz = -sz * 2; S.ev.push({ k: 'bonk', p: hit.i, by: who.i, v: 0.5 }); return; } hurt(hit, 5); if (f > 0.85 && !hit.safe) { fell(S, hit, sx); hit.safe = 2.4; } who.st.got++; S.ev.push({ k: 'bonk', p: hit.i, by: who.i, v: f }); rob(S, hit, who); return;
    }
    if (S.kind === 'hats' && !again && rv > HATS.bump) {       // whoever came in harder keeps their hats
      var va = a.vx * nx + a.vz * nz, vb = -(b.vx * nx + b.vz * nz), lost = va > vb ? b : a; if (!lost.mine && !lost.air && slot(S, lost.i)) lose(S, lost, 1, lost === a ? b : a);
    }
    j = rv * F.push; a.vx -= nx * j * wa * 1.2; a.vz -= nz * j * wa * 1.2; b.vx += nx * j * wb * 1.2; b.vz += nz * j * wb * 1.2; hurt(a, rv * wa); hurt(b, rv * wb);
    if (rv > 2.2 && !again) S.ev.push({ k: 'bump', p: a.i, by: b.i, v: rv });
  }
  // cardboard cutouts: they stand in the way, and a hop into one knocks it over
  // Grandma's table (k 3) and the baskets (4) stay where they are, and a stool (5) is never in the way
  var ROOM = [CUT.r, CUT.r, CUT.r, 0.42, 0.26];
  function boards(S, p) { if (!p.off) for (var i = 0; i < S.props.length; i++) { var b = S.props[i], dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 0.01, min = R + ROOM[b.k]; if (b.k > 4 || b.down && b.k !== 4 || d >= min) continue; if (b.k < 3 && p.air && p.y > 0.3) { b.down = dx > 0 ? -1 : 1; S.ev.push({ k: 'board', b: i, p: p.i }); continue; } p.x += dx / d * (min - d); p.z += dz / d * (min - d); } }
  function gap(p, b) { return Math.hypot(p.x - b.x, p.z - b.z); }
  // ---- Too Many Hats: walk over a hat and it goes on top of the ones you wear. Run into somebody and their top one flies off (two for a hop into them), for anybody to grab. Every hat on your
  // head is slower going, and every one in the photo is points. `hold` is how many each has on. A hat on the floor is a prop: k 12, or 13 while it is in the air; `down` is which design
  var HATS = { max: 7, get: 0.62, slow: 0.055, bump: 1.6, barge: 2, per: 40, top: 60, lock: 1.3, safe: 1, fly: 0.45, throw: 2.6, loose: 12, drop: 0.6, last: 1.6, high: 4.4, styles: 12, room: 0.14 };
  // in a crowd somebody who has just lost a hat can put one on for this long before anyone can take it: with eight there is always somebody else about to walk into them
  function guard(S) { return S.n > 3 ? HATS.safe : 0; }
  function supply(S) { return S.n * 2 + 2 + Math.max(0, S.n - 5) * 2; }      // hats in the room altogether, on heads and off
  function worn(S) { for (var i = 0, n = 0; i < S.n; i++) n += slot(S, i); return n; }
  function toss2(S, x, z, style, vx, vz) { if (S.props.length < HATS.loose) S.props.push({ x: x, z: z, k: 13, down: style, vx: vx, vz: vz, age: 0 }); }
  function dropHat(S) {        // out of the sky, somewhere nobody is standing
    var i, x, z, v, best = -1, bx = 0, bz = 1;
    for (i = 0; i < 6; i++) { x = (S.rand() * 2 - 1) * (S.half - 0.45); z = 0.25 + S.rand() * (DEEP - 0.5); v = 9; S.ps.forEach(function (p) { if (!p.off) v = Math.min(v, Math.hypot(p.x - x, p.z - z)); }); S.props.forEach(function (b) { v = Math.min(v, Math.hypot(b.x - x, b.z - z) * 2); }); if (v > best) { best = v; bx = x; bz = z; } if (v > 1.3) break; }
    toss2(S, bx, bz, Math.floor(S.rand() * HATS.styles), 0, 0);
  }
  function milliner(S) { var i, n = Math.min(HATS.loose, S.n + (S.n > 5 ? 3 : 1)); S.props = []; S.drop = 1.4; for (i = 0; i < n; i++) { dropHat(S); S.props[S.props.length - 1].k = 12; } }
  function lose(S, p, m, by) {
    var v = slot(S, p.i), k = Math.min(v, m), i, a, x, z, style; if (!k) return;
    for (i = 0; i < k; i++) {
      v--; style = hatOn(p.i, v); a = by ? Math.atan2(p.z - by.z, p.x - by.x) + (S.rand() < 0.5 ? -1 : 1) * (0.7 + S.rand() * 0.9) : S.rand() * TAU;
      toss2(S, clamp(p.x, -S.half + 0.3, S.half - 0.3), p.z, style, Math.cos(a) * HATS.throw * (0.7 + S.rand() * 0.6), Math.sin(a) * HATS.throw * (0.7 + S.rand() * 0.6));
    }
    put(S, p.i, v); p.mine = Math.max(p.mine, HATS.lock + guard(S)); S.ev.push({ k: 'knock', p: p.i, by: by ? by.i : -1, n: k });
  }
  function hatOn(i, level) { return (i * 5 + level * 7) % HATS.styles; }        // which design is i's hat number `level`: all different on one head, and next to each other too
  function hatStep(S) {
    var i, b, p, best, d, near;
    for (i = 0; i < S.props.length; i++) {
      b = S.props[i]; if (b.k !== 13) continue; b.age += DT; b.x += b.vx * DT; b.z += b.vz * DT; b.vx *= 0.93; b.vz *= 0.93;
      if (Math.abs(b.x) > S.half - 0.3) { b.x = clamp(b.x, -S.half + 0.3, S.half - 0.3); b.vx = -b.vx; } if (b.z < 0.15 || b.z > DEEP - 0.1) { b.z = clamp(b.z, 0.15, DEEP - 0.1); b.vz = -b.vz; }
      if (b.age >= HATS.fly) { b.k = 12; b.vx = b.vz = 0; }
    }
    if (S.ph !== 'go') return;
    for (i = 0; i < S.props.length; i++) {
      b = S.props[i]; if (b.k !== 12) continue; best = null; near = HATS.get;
      S.ps.forEach(function (q) { if (q.off || q.down > 0 || q.flat > 0 || q.mine > guard(S) || q.y > 0.5 || slot(S, q.i) >= HATS.max) return; d = gap(q, b); if (d < near) { near = d; best = q; } });
      if (best) { put(S, best.i, slot(S, best.i) + 1); S.props.splice(i--, 1); S.ev.push({ k: 'hat', p: best.i }); }
    }
    S.drop -= DT; if (S.drop <= 0 && S.t > HATS.last) { S.drop = HATS.drop * (S.n < 4 ? 1.3 : S.n > 5 ? 5 / S.n : 1); if (worn(S) + S.props.length < supply(S)) { dropHat(S); S.ev.push({ k: 'drop', x: S.props[S.props.length - 1].x, z: S.props[S.props.length - 1].z }); } }
  }
  // ---- Bad Mirror: a sheet of glass down the middle. Left of it are the real ones, right of it their reflections, who are paid for copying: the same distance from the glass, the same
  // depth, in the air when they are. A real one is paid for every bit of the copy that is wrong. Who is which, and whose, comes from the seed and the photo's number alone, so nothing is
  // sent. Only the instant of the flash counts, and nobody is told when that is (no 3, 2, 1: the real one must not be able to time a dodge). A copy within near of the spot is
  // whole, one further than far is nothing; up is how much height counts; wall is how close to the glass anybody may go; drag slows the real one a touch, for reflections on a slow line
  var MIRROR = { pay: 160, near: 0.15, far: 0.98, up: 0.8, wall: 0.5, drag: 0.95, squeeze: 0.3 };
  // of[i]: whose reflection i is, or -1 for a real one. With an odd number one real one has two, and twins pass through each other
  function cast(S) {
    var c = S.cast; if (c && c.k === S.shot && c.n === S.n) return c.of;
    var r = rng(S.seed + 57), l = [], of = [], n = S.n, h = Math.floor(n / 2), i, j, q, a = S.shot * h; for (i = 0; i < n; i++) l.push(i); for (i = n - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); q = l[i]; l[i] = l[j]; l[j] = q; }
    for (i = 0; i < h; i++) of[l[(a + i) % n]] = -1; for (i = 0; i < n - h; i++) of[l[(a + h + i) % n]] = l[(a + (i + Math.floor(S.shot / 2)) % h) % n];
    S.cast = { k: S.shot, n: n, of: of }; return of;
  }
  function twins(S, a, b) { var of = cast(S); return of[a.i] >= 0 && of[a.i] === of[b.i]; }
  // how good a copy i is, 0 to 1
  function likeness(S, i) {
    var p = S.ps[i], q = S.ps[cast(S)[i]]; if (!q) return 0;
    return clamp((MIRROR.far - Math.hypot(p.x + q.x, p.z - q.z, (p.y - q.y) * MIRROR.up)) / (MIRROR.far - MIRROR.near), 0, 1);
  }
  // everybody takes their places: real ones spread from front to back, each reflection where theirs shows it (a twin stands just behind)
  function stand(S) {
    var of = cast(S), h = Math.floor(S.n / 2), k = 0, taken = [];
    S.ps.forEach(function (p) { p.y = p.vx = p.vy = p.vz = p.flat = p.down = p.off = p.smile = p.cd = p.safe = p.held = 0; p.air = false; });
    S.ps.forEach(function (p) { if (of[p.i] >= 0) return; p.z = DEEP * (k + 0.5) / h; p.x = -(k % 2 ? 0.62 : 0.38) * S.half - 0.1; k++; });
    S.ps.forEach(function (p) { var q = S.ps[of[p.i]]; if (!q) return; p.x = -q.x; p.z = q.z + (taken[q.i] ? (q.z < DEEP / 2 ? 0.45 : -0.45) : 0); taken[q.i] = 1; });
  }
  function pane(S, p) { var real = cast(S)[p.i] < 0, a = real ? -S.half : MIRROR.wall, b = real ? -MIRROR.wall : S.half; if (p.x < a) { p.x = a; if (p.vx < 0) p.vx *= -0.2; } if (p.x > b) { p.x = b; if (p.vx > 0) p.vx *= -0.2; } }
  // ---- Grandma's Cake: a slice at the table if your hands are empty, into the basket if they aren't. Three a nap is all a basket holds
  // How much cake is left. A slice that was dropped or confiscated is back on the plate
  // ---- Who Was It? One of them, or the dog, has a tummy ache and keeps letting out little green puffs. Only they are told. The flash brings the big one: everybody near the
  // culprit is caught in it. Who it is comes from the seed and the photo number, so every phone knows without being sent it, and only shows it to the culprit.
  // from, off: how near and how far from them a puff comes up, by how many are playing (0.2 and 1.65 where there is no entry, or a 0). Two or three have nobody else to suspect, so theirs drift further. Eight stand so close together that 1.65 could be any of four people, so theirs stay close.
  // head, most: what the culprit gets for each one caught, and the most. cloud: how near is caught. company: how near counts as being with somebody. late, later: seconds from a puff being let out to coming up, at least and on top.
  // hang: how long it can be seen. warn: how long before their next one the culprit feels it. puffs: a photo. dog: how often it was the dog, by how many are playing.
  var WHO = { cloud: 1.35, company: 1.15, puffs: 3, late: 0.6, later: 1.4, from: [0, 0, 0.6, 0.4], off: [0, 0, 2.7, 2.1, 0, 0, 0, 0, 0.6], hang: 1.8, warn: 0.9, dog: [0, 0, 0.36, 0.28, 0.22, 0.2, 0.18, 0.16, 0.15],
    clear: 40, smiley: 40, friend: 90, stink: 20, head: [0, 0, 58, 47, 39, 40, 40, 38, 39], most: 170, calm: 30 };
  // whose tummy it is this photo: a seat, or n for the dog. Whoever has had it less is likelier, so turns come out about even without anybody being able to count them off
  function culprit(S) {
    var c = S.who; if (c && c.k === S.shot && c.seed === S.seed) return c.i;
    var r = rng(S.seed + 61), had = [], i, k, w, all, last = -1, who = 0; for (i = 0; i < S.n; i++) had.push(0);
    for (k = 0; k <= S.shot; k++) {
      var d = r(), x = r(); if (d < WHO.dog[S.n]) { who = S.n; continue; }
      for (all = 0, i = 0; i < S.n; i++) all += i === last ? 0.04 : Math.pow(0.22, had[i]); x *= all;
      for (i = 0; i < S.n; i++) { x -= i === last ? 0.04 : Math.pow(0.22, had[i]); if (x < 0) break; }
      who = last = Math.min(S.n - 1, i); had[who]++;
    }
    S.who = { k: S.shot, seed: S.seed, i: who }; return who;
  }
  // when puff j of this photo is let out, in seconds from the start. The last one leaves time to run for it, and to be followed
  function puffAt(S, j) { var r = rng(S.seed + S.shot * 191 + 7 * j + 3); return 0.8 + j * (S.len - 3.3) / Math.max(1, WHO.puffs - 1) + (r() - 0.5) * 0.5; }
  function since(S) { return S.ph === 'go' ? S.len - S.t : S.ph === 'show' || S.ph === 'over' ? S.len : 0; }
  // the dog wanders from here to there and stops for a sniff. Nothing is sent: it comes from the clock and the seed
  function dogSpot(S, k) { var r = rng(S.seed + S.shot * 131 + k * 977 + 9); r(); return { x: (r() * 2 - 1) * (S.half - 0.45), z: 0.4 + r() * (DEEP - 1) }; }
  function dog(S, t) {
    if (t === undefined) t = since(S);
    var leg = 1.7, k = Math.max(0, Math.floor(t / leg)), u = clamp((t / leg - k) / 0.75, 0, 1), a = dogSpot(S, k), b = dogSpot(S, k + 1), e = u * u * (3 - 2 * u);
    return { x: a.x + (b.x - a.x) * e, z: a.z + (b.z - a.z) * e, face: b.x < a.x ? -1 : 1, walk: u > 0 && u < 1 };
  }
  // where the culprit of this photo is now
  function culpritAt(S) { var c = culprit(S); return c === S.n ? dog(S) : S.ps[c]; }
  // how long until the culprit's next one, for the culprit's own screen: null if there are no more
  function nextPuff(S) { var t = since(S), j, a; if (S.ph !== 'go') return null; for (j = 0; j < WHO.puffs; j++) { a = puffAt(S, j); if (a > t) return a - t; } return null; }
  function lateOf(S, j) { var r = rng(S.seed + S.shot * 251 + 13 * j + 11); r(); return WHO.late + r() * WHO.later; }
  // seconds since a puff could first be seen: under nothing, it has not come up yet
  function puffAge(S, b) { return since(S) - puffAt(S, b.down) - lateOf(S, b.down); }
  // the puffs are let out. Only the phone running the match does this; everybody else is told where
  function puffs(S) {
    var t = since(S), j = S.props.length; if (j >= WHO.puffs || t < puffAt(S, j)) return;
    var c = culprit(S), at = culpritAt(S), r = rng(S.seed + S.shot * 317 + j * 41 + 5), a, d; r(); a = r() * TAU; var lo = WHO.from[S.n] || 0.2; d = lo + r() * ((WHO.off[S.n] || 1.65) - lo);
    S.props.push({ x: clamp(at.x + Math.cos(a) * d, -S.half + 0.1, S.half - 0.1), z: clamp(at.z + Math.sin(a) * d * 0.8, 0, DEEP), k: 14, down: j });
  }
  function fumed(S, p, at) { return !p.off && Math.hypot(p.x - at.x, p.z - at.z) < WHO.cloud; }
  function company(S, p) { return S.ps.some(function (q) { return q !== p && !q.off && Math.hypot(p.x - q.x, p.z - q.z) < WHO.company; }); }
  function cakeLeft(S) { var n = Math.min(9, Math.round(S.n * 1.4) + 1); for (var i = 0, v; i < S.n; i++) { v = slot(S, i); n -= (v >> 1) + (v & 1); } return Math.max(0, n); }
  function cake(S, p) {
    var v = slot(S, p.i), b = S.props; p.load = v & 1; if (p.off || p.down > 0 || p.flat > 0) { if (v & 1) { put(S, p.i, v & 6); S.ev.push({ k: 'splat', p: p.i }); } return; } if (S.ph !== 'go' || p.air) return;
    if (!(v & 1)) { if (v < 6 && gap(p, b[0]) < 1.12 && cakeLeft(S)) { put(S, p.i, v | 1); S.ev.push({ k: 'slice', p: p.i }); } } else if (gap(p, b[1]) < 0.98 || gap(p, b[2]) < 0.98) { put(S, p.i, (v & 6) + 2); S.ev.push({ k: 'bank', p: p.i }); }
  }
  // still enough for Grandma? Lying on the floor is.
  function froze(p) { return p.off > 0 || p.down > 0 || p.flat > 0 || !p.air && p.calm > 0.05; }
  // You arrive on a stool or a head with the stick still held, so that doesn't count as leaving until you have let go once, or for GRIP seconds. p.push: below 0 while it doesn't count
  var GRIP = 0.7; function pushing(p) { p.push = Math.hypot(p.mx, p.mz) > 0.3 ? p.push + DT : 0; return p.push > 0.14; }
  // ---- Take a Seat
  function off(S, p, t) { if (!p.sit) return; p.sit = false; p.g = 0; p.lock = t; p.push = 0; put(S, p.i, 0); }
  function stools(S) {
    S.props.forEach(function (b, j) {
      if (above(S, j)) return; if (S.ph === 'go' && lands(j) > S.len - S.t - DT * 1.5) S.ps.forEach(function (p) { if (!p.off && !p.safe && gap(p, b) < 0.55 && p.y < 1) { p.flat = F.flat; p.safe = 2.4; p.smile = 0; p.ouch = 0.5; p.vx = p.vz = 0; p.st.flats++; S.ev.push({ k: 'flat', p: p.i, by: -1 }); } });
      var on = null, i, p, d, top = 0.62, owner = -1; for (i = 0; i < S.n; i++) { p = S.ps[i]; if (p.sit && p.seat === j) on = p; if (p.mine > 0 && p.claim === j && p.down <= 0 && !p.off) owner = i; }
      if (!on) { for (i = 0; i < S.n; i++) { p = S.ps[i]; d = gap(p, b) * (i === owner ? 0.5 : 1); if (owner >= 0 && i !== owner) continue; if (d < top && !p.sit && !p.lock && !p.off && p.down <= 0 && p.flat <= 0 && (!p.air || p.vy < 0 && p.y < 1)) { top = d; on = p; } } if (!on) return; seat(S, on, j); }
      p = on; if (p.off || p.down > 0 || p.flat > 0) return off(S, p, 0.7); if (p.air) { if (p.duck) { p.claim = j; p.mine = 0.8; } return off(S, p, p.duck ? 0 : 0.5); } if (pushing(p)) return off(S, p, 0.45); sit(p, b);
    });
  }
  // sitting down gives you your breath back, so you can dodge. After a dodge you have to wait for it
  function seat(S, p, j) { p.sit = true; p.seat = j; p.air = false; p.vy = 0; p.push = -GRIP; p.snug = p.duck ? DUCK : SNUG; if (!p.duck) p.cd = Math.min(p.cd, 0.2); S.ev.push({ k: 'sat', p: p.i, again: !!p.duck }); p.mine = p.duck = p.lock = 0; put(S, p.i, 1); }
  function sit(p, b) { p.g = SEAT; p.x += (b.x - p.x) * 0.25; p.z += (b.z - p.z) * 0.25; p.vx = p.vz = 0; }
  // ---- Pile Up: standing on somebody's head goes by where everybody is, so there is nothing to keep in step between phones but how high up you are
  var HEAD = TALL * 0.93; function head(q) { return q.flat > 0 ? HEAD * 0.5 : HEAD; }
  function under(S, p, free) { var b = null, d = 0.6; S.ps.forEach(function (q) { if (q === p || q.off || q.down > 0 || q.y >= p.y || free && q.air) return; var e = p.y - q.y - head(q), g = Math.hypot(q.x - p.x, q.z - p.z); if (g < d && e < 0.05 && e > -0.45 && !(free && S.ps.some(function (o) { return o !== p && o.on === q.i; }))) { d = g; b = q; } }); return b; }
  function ride(S, p) {
    if (p.off || p.down > 0) { p.on = -1; if (p.y > 0 && !p.off && !p.air) { p.air = p.used = true; p.vy = 0; } return; } var q;
    if (p.air) {
      if (p.vy > 0) return; if (!p.used) S.ps.forEach(function (o) { if (o !== p && !o.off && !o.air && o.down <= 0 && p.y > o.y + 0.7 && Math.hypot(o.x - p.x, o.z - p.z) < 0.85) { p.x += (o.x - p.x) * 2.5 * DT; p.z += (o.z - p.z) * 2.5 * DT; } });       // a little help to land in the middle
      q = under(S, p, true); if (q) { p.air = false; p.vy = 0; p.vx *= 0.2; p.vz *= 0.2; p.cd = S.f.wait; p.push = -GRIP; p.on = q.i; p.ox = q.x; p.oz = q.z; p.y = q.y + head(q); S.ev.push({ k: 'up', p: p.i, by: q.i }); } return;
    }
    if (p.on < 0) { if (p.y < 0.3) return; q = under(S, p); if (q) { p.on = q.i; p.ox = q.x; p.oz = q.z; } } else q = S.ps[p.on];
    if (!q || q.off || q.down > 0 || q.air || Math.hypot(q.x - p.x, q.z - p.z) > 0.66) { p.on = -1; p.air = p.used = true; p.vy = q && q.air ? 3.5 : 0.5; if (q && q.air) { p.vx = (S.rand() < 0.5 ? -1 : 1) * (2.2 + S.rand() * 1.4); p.vz = (S.rand() * 2 - 1) * 1.5; } return; }       // the one below hopped: everybody above goes flying
    pushing(p); p.x += q.x - p.ox; p.z = clamp(p.z + q.z - p.oz, 0, DEEP); p.ox = q.x; p.oz = q.z; p.y = q.y + head(q);
  }
  function high2(S, p) { var n = 0; while (p.on >= 0 && n < 7) { n++; p = S.ps[p.on]; } return n; }
  function load(S, p) { var n = 0; S.ps.forEach(function (o) { var k = 0; while (o.on >= 0 && k++ < 8) { if (o.on === p.i) { n++; break; } o = S.ps[o.on]; } }); return n; }
  function pile(S) { S.ps.slice().sort(function (a, b) { return a.y - b.y || a.i - b.i; }).forEach(function (p) { ride(S, p); }); S.ps.forEach(function (p) { p.load = load(S, p); put(S, p.i, p.air || p.off ? 0 : high2(S, p)); }); }
  function edges(S, p) {
    if (p.off) return; if (S.kind === 'seesaw') narrow(p); if (S.kind === 'mirror') pane(S, p); if (p.z < 0) { p.z = 0; if (p.vz < 0) p.vz *= -0.2; } if (p.z > DEEP) { p.z = DEEP; if (p.vz > 0) p.vz *= -0.2; }
    if (Math.abs(p.x) > S.half + 0.25) { p.off = 1.5; p.smile = 0; p.flat = p.down = 0; p.side = p.x < 0 ? -1 : 1; p.st.off++; p.on = -1; p.g = 0; S.ev.push({ k: 'off', p: p.i, s: p.side }); if (S.kind === 'hats') lose(S, p, 7, null); if (S.kind === 'selfie' && S.hold === p.i) { S.hold = -1; S.phone = { x: clamp(p.x, -S.half + 0.9, S.half - 0.9), z: clamp(p.z, 0.6, DEEP - 0.6) }; } }
  }
  // Pie Fight: there are never enough pies. Touch a trolley with one on it and it's yours. The button throws it, and without one the button hops as usual,
  // so with a pie in your hand you can't jump over anybody else's, and a hop into you takes it off you
  var PIE = { v: 4.4, far: 0.8, goo: 2.2, over: 0.5, wide: 0.5, cone: 0.8, lead: 0.5, more: 1, get: 0.9, shield: 1, wait: 0.45, few: { more: 0.5, goo: 3.2 } };     // few: what is different with 2 or 3 of you, where there is less going on (see `few` below)
  function trolleys(S) { var x = S.half - 0.7, l = [{ x: -x, z: 1, k: 4, down: 0, age: 0 }, { x: x, z: 1, k: 4, down: 0, age: 0 }]; if (S.n > 4) l.push({ x: 0, z: DEEP - 0.7, k: 4, down: 0, age: 0 }); return l; }
  function few(S, K) { return S.ps.length < 4 ? K.few : K; }                      // the numbers for this many people: only what is in K.few may be asked for
  function carts(S) { return S.n > 4 ? 3 : 2; }
  function restock(S) { return few(S, PIE).more * (S.n > 4 ? 6.6 : 5) / S.n + 0.4; }      // seconds before an empty trolley has another
  function turn(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }
  // where a pie in the air (k 6) is now: x, z and down are where it was thrown from and which way, and never change
  function pieAt(b) { var a = b.down * Math.PI, d = PIE.v * (b.age || 0); return { x: b.x + Math.cos(a) * d, z: b.z + Math.sin(a) * d }; }
  // who you'd hit: whoever is nearest to where you point the stick, or simply the nearest when you stand still
  function target(S, p) {
    var m = Math.hypot(p.mx, p.mz) > 0.12, a = m ? Math.atan2(p.mz, p.mx) : p.face > 0 ? 0 : Math.PI, best = null, top = 9;
    S.ps.forEach(function (q) {
      if (q === p || q.off) return; var dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), off = Math.abs(turn(Math.atan2(dz, dx) - a)), v = m ? off * 2 + d * 0.3 : d;
      if (d > PIE.v * PIE.far || m && off > PIE.cone || v >= top) return; top = v; best = q;
    });
    if (best) { var t = Math.hypot(best.x - p.x, best.z - p.z) / PIE.v * PIE.lead; a = Math.atan2(best.z + best.vz * t - p.z, best.x + best.vx * t - p.x); }
    return { q: best, a: a };
  }
  function toss(S, p) {
    p.arm = Math.max(0, p.arm - DT); var v = slot(S, p.i), press = p.hop, i, b; if (!(v & 1)) return; p.hop = false; if (!press || p.off || p.down > 0 || p.flat > 0 || p.air || p.cd || S.ph !== 'go') return;
    var a = Math.round(target(S, p).a / Math.PI * 100) / 100; b = { x: Math.round((p.x + Math.cos(a * Math.PI) * 0.3) * 100) / 100, z: Math.round((p.z + Math.sin(a * Math.PI) * 0.3) * 100) / 100, k: 6, down: a, age: 0, by: p.i };
    for (i = carts(S); i < S.props.length && S.props[i].x < GONE; i++); S.props[i] = b; put(S, p.i, v & 6); p.arm = 0.3; p.cd = 0.3; S.ev.push({ k: 'throw', p: p.i });   // 0.3: longer than net.js keeps a friend's press alive, or the same press would hop next
  }
  // the same press on a friend's own phone: it can't throw anything itself, but it mustn't hop either, and the runner has to hear about it. net.js counts hops, so it is sent as one
  function lob(S, p) {
    p.arm = Math.max(0, p.arm - DT); if (!(slot(S, p.i) & 1) && !S.props.some(function (b) { return b.k === 4 && !b.down && !p.air && S.ph === 'go' && gap(p, b) < PIE.get; })) return;
    var press = p.hop; p.hop = false; if (!press || p.off || p.down > 0 || p.flat > 0 || p.air || p.cd || S.ph !== 'go') return; p.arm = p.cd = 0.3; S.ev.push({ k: 'hop', p: p.i, pie: 1 });
  }
  function pied(S, i) { return S.ps.filter(function (o) { return o.i !== i && o.goo > 0 && o.by === i; }).length; }   // how many are wearing your cream
  var GONE = 9;                                             // a pie that has landed: its place in the list stays, or the ones after it would jump
  // A phone that takes a round over knows only what was sent: where things are and what is in S.hold. Fill in the rest.
  // ---- The beach ball. Two teams, half the photo each, and whoever has the ball in their half when it flashes has theirs spoilt.
  // hold, for each seat: 1 = on the right-hand team, 2 = the last to touch the ball
  var BALL = { r: 0.6, wall: 0.9, drag: 1.7, boot: 6.2, squash: 5.2, drop: 0.75, soft: 0.25, push: 0.8, aim: 0.5, odd: 0.34, edge: 50 };
  function team(S, i) { return slot(S, i) & 1; }
  function sides(S) { var l = [], i, j, q, r = rng(S.seed + 71); for (i = 0; i < S.n; i++) l.push(i); for (i = S.n - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); q = l[i]; l[i] = l[j]; l[j] = q; } return l.map(function (v) { return v % 2; }); }
  function middle(S) { var d = 0, i; for (i = 0; i < S.n; i++) d += team(S, i) ? -1 : 1; return d * BALL.odd; }             // a team that is one short has less of the photo to look after
  function spoilt(S) { return S.props[0].x > middle(S) ? 1 : 0; }
  // Who is nearest the middle line on the clean towel, on their feet and on their own side of it: they get the extra points. -1 for nobody. Also asked by the page, with only what a friend's phone knows
  function front(S) { var t = 1 - spoilt(S), m = middle(S), w = -1, d = 99; S.ps.forEach(function (p, i) { var e = Math.abs(p.x - m); if (!p.off && !(p.flat > 0.25) && team(S, i) === t && (p.x > m ? 1 : 0) === t && e < d) { d = e; w = i; } }); return w; }
  function serve(S) { var t = sides(S); S.ps.forEach(function (p) { put(S, p.i, t[p.i]); }); if (!S.shot) S.ps.forEach(function (p) { if (!home(S, p)) p.x = clamp(2 * middle(S) - p.x, 0.5 - S.half, S.half - 0.5); }); S.props = [{ x: middle(S), z: DEEP / 2, k: 7, down: 1, vx: 0, vz: 0, by: -1, age: 0 }]; }
  function last(S, i) { S.ps.forEach(function (p) { put(S, p.i, team(S, p.i) + (p.i === i ? 2 : 0)); }); }
  function home(S, p) { return (p.x > middle(S) ? 1 : 0) === team(S, p.i); }
  function roll(S) {
    var b = S.props[0], w = S.half - BALL.wall, near = BALL.r + R * 0.8; if (S.ph !== 'go') return; b.age += DT; b.hot = Math.max(0, (b.hot || 0) - DT);
    if (b.down > 0) { b.down = Math.max(0, 1 - b.age / BALL.drop); if (b.down > 0) return; S.ev.push({ k: 'thud', p: -1 }); }
    var k = Math.max(0, 1 - BALL.drag * DT); b.vx *= k; b.vz *= k; b.x += b.vx * DT; b.z += b.vz * DT;
    if (Math.abs(b.x) > w) { b.x = b.x < 0 ? -w : w; if (b.vx * b.x > 0) b.vx *= b.hot > 0 ? 0 : -BALL.soft; } if (b.z < 0.5 || b.z > DEEP - 0.5) { b.z = clamp(b.z, 0.5, DEEP - 0.5); b.vz *= -0.75; }
    S.ps.forEach(function (p) {
      if (p.off || (b.hot > 0 && b.by === p.i)) return; var dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 0.01, nx = dx / d, nz = dz / d, over = near - d; if (over <= 0) return;
      var vb = b.vx * nx + b.vz * nz, vp = p.vx * nx + p.vz * nz, dir = team(S, p.i) ? -1 : 1;
      if (p.air && !p.used) {             // a hop into it always sends it at the other side, slanted the way you were going
        var m = Math.hypot(p.vx, p.vz) || 1, az = nz * (1 - BALL.aim) + p.vz / m * BALL.aim, ax = dir * Math.max(0.6, Math.abs(nx) * (1 - BALL.aim) + Math.abs(p.vx / m) * BALL.aim), al = Math.hypot(ax, az) || 1; b.vx = ax / al * BALL.boot; b.vz = az / al * BALL.boot; b.by = p.i; b.age = 1; b.hot = 0.35; p.used = true; last(S, p.i); S.ev.push({ k: 'boot', p: p.i }); return;
      }
      if (vp - vb > BALL.squash && !p.safe && p.flat <= 0) { p.flat = S.f.flat; p.safe = 2.4; p.ouch = 0.5; p.vx = -nx * 2; p.vz = -nz * 2; p.st.flats++; b.vx *= 0.35; b.vz *= 0.35; S.ev.push({ k: 'flat', p: p.i, by: -1 }); return; }
      if (p.flat <= 0) { var want = Math.max(vb, vp * BALL.push, 0.2) - vb; b.vx += nx * want; b.vz += nz * want; }
      var ours = p.flat > 0 ? 0.2 : 0.65; b.x += nx * over * ours; b.z += nz * over * ours; p.x -= nx * over * (1 - ours); p.z = clamp(p.z - nz * over * (1 - ours), 0, DEEP);
    });
    b.x = clamp(b.x, -w, w); b.z = clamp(b.z, 0.5, DEEP - 0.5);
  }
  // ------------------------------------------------------------------ one scarf
  // everybody is tied to somebody, somebody else every photo; the odd one out, and both of two, to a coat stand on wheels. Pulled tight it trips whoever runs into it, or whoever it is run into. Loose, it lies on the floor
  // ------------------------------------------------------------------ ducks in a row
  // a duckling is a prop with k 9, and down says whose line it is in (seat + 1, 0 = nobody's yet). It stays with whoever it met first, until they fall over
  var POND = { more: 3, near: 0.7, first: 0.6, gap: 0.46, run: 4.6, up: 20, per: 35, wide: 0.42, late: 0.55, walk: 1.3, last: 2.6, room: 0.15, pro: 0.7 };
  function brood(S) {                         // a new photo: they are all over the pond again
    var n = S.n + POND.more, i; S.props = [];
    for (i = 0; i < n; i++) S.props.push({ x: ((i + 0.2 + S.rand() * 0.6) / n * 2 - 1) * S.half, z: 0.3 + S.rand() * (DEEP - 0.6), k: 9, down: 0, q: 0, vx: 0, vz: 0, safe: 0.4, a: S.rand() * 6.3 });
    S.props.forEach(function (b, i) { if (i % 5 > 1) b.x = (S.rand() < 0.5 ? -1 : 1) * (S.half + 0.3 + S.rand() * S.len * POND.late * POND.walk); });      // most of them are still on their way
  }
  function line(S, i) { return S.props.filter(function (b) { return b.k === 9 && b.down === i + 1; }).sort(function (a, b) { return a.q - b.q; }); }
  function join(S, p, b) { var l = line(S, p.i); b.q = l.length ? l[l.length - 1].q + 1 : 1; b.down = p.i + 1; S.ev.push({ k: 'duck', p: p.i, v: l.length + 1 }); }
  function waddle(S) {
    var i, j, p, b, l, to, dx, dz, d, m, v;
    for (i = 0; i < S.n; i++) {               // follow my leader; over goes the leader, and they run for it
      p = S.ps[i]; l = line(S, i); if (!l.length) continue;
      if (lying(p)) { l.forEach(function (b) { v = S.rand() * 6.3; b.down = 0; b.q = 0; b.vx = Math.cos(v) * 2.6; b.vz = Math.sin(v) * 2.6; b.safe = 0.5; }); S.ev.push({ k: 'spill', p: i, v: l.length }); continue; }
      for (j = 0, to = p; j < l.length; j++) { b = l[j]; dx = to.x - b.x; dz = to.z - b.z; d = Math.hypot(dx, dz) || 1; m = Math.min(Math.max(0, d - (j ? POND.gap : POND.first)), POND.run * DT); b.x += dx / d * m; b.z += dz / d * m; to = b; }
    }
    S.props.forEach(function (b, i) {
      if (b.safe > 0) b.safe -= DT;
      if (!b.down && Math.abs(b.x) > S.half) b.x -= Math.sign(b.x) * POND.walk * DT;
      else if (!b.down) { v = b.a + S.tick * 0.013 * (i % 2 ? 1 : -1); b.x += (b.vx + Math.cos(v) * 0.35) * DT; b.z += (b.vz + Math.sin(v) * 0.35) * DT; b.vx *= 0.94; b.vz *= 0.94; }
      if (b.down) b.x = clamp(b.x, -S.half - 0.2, S.half + 0.2); b.z = clamp(b.z, 0.05, DEEP - 0.1);
    });
    for (m = 0; m < S.n; m++) {
      i = S.flip ? S.n - 1 - m : m; p = S.ps[i]; if (lying(p) || p.air) continue;
      for (j = 0; j < S.props.length; j++) {
        b = S.props[j]; if (!b.down && b.safe <= 0 && Math.hypot(b.x - p.x, b.z - p.z) <= POND.near) join(S, p, b);
      }
    }
  }
  function brings(S, i) { return line(S, i).filter(function (b) { var q = project(b.x, 0.15, b.z); return inFrame(S.frame, q.x, q.y); }).length; }
  // a good player in a crowd: picks no fights, goes only for a duckling there is time to bring back and nobody is nearer to, goes to the edge to meet one still walking on, then waits in the picture with room round them
  function keeper(S, p, left) {
    var c, e, l = line(S, p.i), f = S.to, k = project(0, 0, 2).s, cx = clamp(f.x / k, -S.half, S.half), w = f.w * 0.5 / k, i, q, b, d, t, v, best = null, bd = -9, x, z;
    if (!p.air) for (i = 0; i < S.n; i++) { q = S.ps[i]; if (q !== p && q.air && !q.used && gap(p, q) < 2 && (p.x - q.x) * q.vx + (p.z - q.z) * q.vz > 0) return go(p, 2 * p.x - q.x + (cx - p.x) * 0.5, 2 * p.z - q.z + (2 - p.z) * 0.6, false); }
    if (left > Math.max(0, Math.abs(p.x - cx) - w * 0.5) / 3 + l.length * POND.gap * 0.27 + 0.3) S.props.forEach(function (b) {
      if (b.down) return; e = { x: clamp(b.x, -S.half, S.half), z: b.z }; d = gap(p, e); c = Math.max(d / 3, b.safe, (Math.abs(b.x) - S.half) / POND.walk - 0.2); if (c + Math.max(0, Math.abs(e.x - cx) - w * 0.5) / 3 + 0.3 > left) return;
      v = 1 / (0.4 + c * 3); S.ps.forEach(function (o) { if (o !== p && !lying(o) && gap(o, e) < d - 0.1) v -= 0.3; }); if (v > bd) { bd = v; best = e; }
    });
    if (best) return go(p, best.x, best.z, false);
    for (i = -1, bd = -1e9; i <= 1; i++) for (z = 0.6; z < 4; z += 0.8) { x = cx + i * w * 0.5; d = 2; S.ps.forEach(function (o) { if (o !== p) d = Math.min(d, Math.hypot(o.x - x, o.z - z)); }); v = d - 0.3 * Math.hypot(x - p.x, z - p.z); if (v > bd) { bd = v; t = x; q = z; } }
    return Math.hypot(t - p.x, q - p.z) < 0.3 ? STAY : go(p, t, q, false);
  }
  function herder(S, p, skill, A, left) {
    if (S.n > 2 && pro(S, A, skill)) return keeper(S, p, left);          // with only two, knocking the other one's line over is still the thing to do
    var l = line(S, p.i), f = S.to, cx = clamp(f.x / project(0, 0, 2).s, -S.half, S.half), best, bd, i, b, v, c, d, hop = false;
    if (A.shot !== S.shot) { A.shot = S.shot; A.wise = S.rand() < skill; A.t = 0; A.turn = S.rand() < 0.5 ? 1 : -1; A.late = (1 - skill) * 0.7 * S.rand(); }
    var home = Math.max(0, Math.abs(p.x - cx) - f.w * 0.2) / 3 + l.length * POND.gap / 3 * 0.8 + 0.25 - A.late;
    if (left < home && !(A.wise && l.length < 2 && left > 0.6)) { v = S.tick * 0.05 * A.turn; return go(p, cx + Math.cos(v) * 0.75, 1.7 + Math.sin(v) * 0.9, false); }        // bring them in, and walk in a circle so the tail comes too
    if (A.t <= 0) {
      A.t = 0.45 - 0.3 * skill + S.rand() * 0.15; best = null; bd = -9;
      for (i = 0; i < S.props.length; i++) {
        b = S.props[i]; if (b.down || Math.abs(b.x) > S.half + 0.2) continue; d = Math.hypot(b.x - p.x, b.z - p.z); if (b.safe > 0 && b.safe > d / 3) continue; v = 1;
        if (A.wise && left < POND.last) { c = d / 3 + Math.max(0, Math.abs(b.x - cx) - f.w * 0.3) / 3 + 0.3; v = c > left ? -5 : v - d * 0.5; }      // is there time to bring it back?
        else v = v / (0.5 + d) + S.rand() * 0.5 * (1 - skill);
        if (v > bd) { bd = v; best = b; }
      }
      A.duck = best;
    }
    A.t -= DT;
    if (A.wise && !p.air) S.ps.forEach(function (q) { var e = Math.hypot(q.x - p.x, q.z - p.z), m = line(S, q.i).length; if (q !== p && !lying(q) && !q.air && m > 1 && e > 0.7 && e < 1.5 && (m > l.length || left < 1)) { A.at = q.i; hop = true; } });
    if (hop) return go(p, S.ps[A.at].x, S.ps[A.at].z, true);
    if (A.duck) return go(p, A.duck.x, A.duck.z, false);
    v = S.tick * 0.05 * A.turn; return go(p, cx + Math.cos(v) * 0.8, 1.7 + Math.sin(v) * 0.9, false);
  }
  var SCARF = { tight: 1.15, apart: 1.6, rest: 1.9, pull: 16, max: 9, hit: 0.2, high: 0.3, fast: 0.9, end: 0.22, safe: 0.8, rack: 2.5, drag: 5, yank: 1.2, lie: 3.4, free: 2.5, nap: 1.5, up: 60, per: 80, few: { fast: 0.6, hit: 0.28, lie: 7, free: 1.5 } };
  function mate(S, i) { return slot(S, i); }
  function knot(S, i) { var m = mate(S, i), k = 0, j; if (m !== i) return S.ps[m]; for (j = 0; j < i; j++) if (mate(S, j) === j) k++; return S.props[k]; }
  function lying(p) { return p.off > 0 || p.down > 0 || p.flat > 0; }
  function strung(S, i) { var p = S.ps[i], q = knot(S, i); return !!q && !lying(p) && !(mate(S, i) !== i && lying(q)) && Math.hypot(q.x - p.x, q.z - p.z) > SCARF.tight; }
  function tie(S) {
    var n = S.n, l = [], g = rng(S.seed + 77), i, k, a, m = (n + 1 >> 1) * 2 - 1, r = S.shot % m, two = [];
    for (i = 0; i < n; i++) l.push(i); for (i = n - 1; i > 0; i--) { k = Math.floor(g() * (i + 1)); a = l[i]; l[i] = l[k]; l[k] = a; }
    if (n > 2) { two.push([m, r]); for (k = 1; k <= (m - 1) / 2; k++) two.push([(r + k) % m, (r - k + m) % m]); }       // everybody with everybody once before anybody twice
    for (i = 0; i < n; i++) put(S, i, i);
    two.forEach(function (d) { var x = l[d[0]], y = l[d[1]]; if (x === undefined || y === undefined) return; put(S, x, y); put(S, y, x); });
    S.props = []; S.ps.forEach(function (p) { p.by = -1; if (mate(S, p.i) === p.i) S.props.push({ x: clamp(p.x * 0.5, 0.6 - S.half, S.half - 0.6), z: clamp(p.z < DEEP / 2 ? p.z + 0.9 : p.z - 0.9, 0.4, DEEP - 0.4), k: 8, down: 0, vx: 0, vz: 0 }); });
  }
  // how far p is from i's scarf and how fast they are closing, or null when it can't touch them
  function sweep(S, i, p) {
    var a = S.ps[i], b = knot(S, i), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 0.01, ux = dx / l, uz = dz / l, u = (p.x - a.x) * ux + (p.z - a.z) * uz; if (u < SCARF.end || u > l - SCARF.end) return null;
    var s = (p.z - a.z) * ux - (p.x - a.x) * uz, k = u / l, vx = p.vx - a.vx * (1 - k) - b.vx * k, vz = p.vz - a.vz * (1 - k) - b.vz * k, v = vz * ux - vx * uz; return { d: Math.abs(s), v: s > 0 ? -v : v, nx: s > 0 ? -uz : uz, nz: s > 0 ? ux : -ux };
  }
  // on a friend's phone, where who tripped whom isn't sent: the lower half of the pair whose tight scarf is nearest to person i, or -1
  function catcher(S, i) {
    var p = S.ps[i], best = 0.9, at = -1; S.ps.forEach(function (a, j) {
      var m = mate(S, j); if (m < j || j === i || m === i || !strung(S, j)) return; var b = knot(S, j), dx = b.x - a.x, dz = b.z - a.z, k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      var d = Math.hypot(p.x - a.x - dx * k, p.z - a.z - dz * k); if (d < best) { best = d; at = j; }
    }); return at;
  }
  function tug(S) {
    if (S.ph !== 'go') return; var i, w = S.half - 0.4;
    S.ps.forEach(function (p) { p.nap = p.tied > 0 || p.hop || Math.hypot(p.mx, p.mz) > 0.12 ? 0 : (p.nap || 0) + DT; });          // how long since they last did anything
    S.ps.forEach(function (p) { if (p.tied > 0) { p.tied -= DT * (p.hop ? 1 + few(S, SCARF).free : 1); if (p.off > 0) p.tied = 0; else p.down = Math.max(p.down, 0.45); } });          // wound up in it: down for longer than a shove, less if you tap HOP
    S.props.forEach(function (b) {
      var k = Math.max(0, 1 - SCARF.drag * DT); b.vx *= k; b.vz *= k; b.x += b.vx * DT; b.z += b.vz * DT;
      S.ps.forEach(function (p) { if (p.off > 0 || p.y > 0.9) return; var dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 0.01, o = R + 0.12 - d; if (o <= 0) return; b.x += dx / d * o * 0.7; b.z += dz / d * o * 0.7; p.x -= dx / d * o * 0.3; p.z = clamp(p.z - dz / d * o * 0.3, 0, DEEP); b.vx += dx / d * 0.5; b.vz += dz / d * 0.5; });
      b.x = clamp(b.x, -w, w); b.z = clamp(b.z, 0.3, DEEP - 0.3);
    });
    for (i = 0; i < S.n; i++) {
      var m = mate(S, i), a = S.ps[i], b = knot(S, i); if (m < i || !b || a.off > 0 || b.off > 0) continue;
      var dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 0.01, over = l - SCARF.rest;
      if (over > 0) { var g = Math.min(SCARF.max, over * SCARF.pull) * DT, wa = mass(a), wb = m === i ? SCARF.rack : mass(b); a.vx += dx / l * g / wa; a.vz += dz / l * g / wa; b.vx -= dx / l * g / wb; b.vz -= dz / l * g / wb; }
      if (!strung(S, i)) continue;
      S.ps.forEach(function (c) {
        if (c === a || c === b || lying(c) || c.safe > 0 || c.y > SCARF.high) return; var h = sweep(S, i, c); if (!h || h.d > few(S, SCARF).hit || h.v < few(S, SCARF).fast) return;
        fell(S, c, h.nx || 1); c.by = i; c.did = (a.nap < SCARF.nap ? 1 : 0) + (m !== i && b.nap < SCARF.nap ? 2 : 0); c.tied = few(S, SCARF).lie; c.safe = SCARF.safe; S.ev.push({ k: 'trip', p: c.i, by: i });
        a.vx -= h.nx * SCARF.yank; a.vz -= h.nz * SCARF.yank; b.vx -= h.nx * SCARF.yank; b.vz -= h.nz * SCARF.yank;
      });
    }
  }
  function upright(p) { return !lying(p) && !p.air; }
  // how many are down in i's scarf. Somebody who only stood there holding an end gets nothing for it (c.did: which ends were awake; not sent, so a friend's phone counts them all)
  function tripped(S, i) { var a = Math.min(i, mate(S, i)), e = i === a ? 1 : 2, n = 0; S.ps.forEach(function (p) { if (p.down > 0 && p.by === a && (p.did === undefined || p.did & e)) n++; }); return n; }
  function heal(S) {                      // another phone just took over: what isn't sent has to be guessed
    if (S.kind === 'hats') { if (!(S.drop > -99)) S.drop = HATS.drop; S.props.forEach(function (b) { if (!(b.vx > -99)) { b.vx = b.vz = 0; b.age = 0; } }); return; }
    if (S.kind === 'ball') { var o = S.props[0]; if (!(o.vx > -99)) o.vx = o.vz = o.hot = 0; if (!(o.age >= 0)) o.age = o.down ? 0 : 1; if (o.by === undefined) o.by = -1; return; }
    if (S.kind === 'ducks') {               // who is behind whom: whoever is nearest, all the way down the line
      S.props.forEach(function (b, i) { if (!(b.vx > -99)) { b.vx = b.vz = b.safe = 0; b.a = i; } });
      S.ps.forEach(function (p) { var l = line(S, p.i), to = p, q = 0; if (!l.some(function (b) { return !(b.q > 0); })) return; function far(b) { return Math.hypot(b.x - to.x, b.z - to.z); } while (l.length) { l.sort(function (a, b) { return far(a) - far(b); }); to = l.shift(); to.q = ++q; } }); return;
    }
    if (S.kind === 'scarf') { S.props.forEach(function (b) { if (!(b.vx > -99)) b.vx = b.vz = 0; }); S.ps.forEach(function (p) { if (p.by === undefined) p.by = -1; }); return; }
    S.props.forEach(function (b) { if (!(b.age >= 0)) b.age = b.k === 6 ? 0.15 : 0; if (b.by === undefined) b.by = -1; });
    S.ps.forEach(function (p) { var g = slot(S, p.i) >> 1; if (g && !p.goo) p.goo = (g - 0.5) / 3 * few(S, PIE).goo; });
  }
  function pies(S) {
    var T = carts(S), i, t, best, d, near;
    S.ps.forEach(function (p) { var v = slot(S, p.i), g; p.goo = Math.max(0, p.goo - DT); g = Math.ceil(p.goo / few(S, PIE).goo * 3); if (!g) p.by = -1; put(S, p.i, v & 1 | g << 1); });
    for (i = 0; i < T; i++) {
      t = S.props[i]; if (t.down) { t.age += DT; if (t.age >= restock(S)) { t.down = t.age = 0; t.x += (t.nudge = -(t.nudge || 0.01)); S.ev.push({ k: 'more', x: t.x, z: t.z }); } continue; } if (S.ph !== 'go') continue;
      best = null; near = PIE.get; S.ps.forEach(function (p) { if (slot(S, p.i) & 1 || p.off || p.down > 0 || p.flat > 0 || p.air) return; d = gap(p, t); if (d < near) { near = d; best = p; } });
      if (best) { put(S, best.i, slot(S, best.i) | 1); t.down = 1; t.age = 0; S.ev.push({ k: 'pie', p: best.i }); }
    }
    for (i = T; i < S.props.length; i++) {
      var b = S.props[i], hit = null, near = PIE.wide, at; if (b.x >= GONE) continue; b.age += DT; at = pieAt(b);
      S.ps.forEach(function (q) { if (q.i === b.by || q.off || q.down > 0 || q.y > PIE.over) return; var d = Math.hypot(q.x - at.x, q.z - at.z); if (d < near) { near = d; hit = q; } });
      if (hit && PIE.shield && slot(S, hit.i) & 1) { put(S, hit.i, slot(S, hit.i) & 6); hit.vx += Math.cos(b.down * Math.PI) * 1.5; hit.vz += Math.sin(b.down * Math.PI) * 1.5; hit.ouch = Math.max(hit.ouch, 0.4); S.ev.push({ k: 'clash', p: hit.i, by: b.by }); }
      else if (hit) { hit.goo = few(S, PIE).goo; hit.by = b.by; put(S, hit.i, slot(S, hit.i) & 1 | 6); hit.ouch = 0.5; hit.vx += Math.cos(b.down * Math.PI) * 2; hit.vz += Math.sin(b.down * Math.PI) * 2; S.ev.push({ k: 'pied', p: hit.i, by: b.by }); }
      else if (b.age < PIE.far) continue; else S.ev.push({ k: 'plop', x: at.x, z: at.z });
      S.props[i] = { x: GONE, z: 0, k: 6, down: 0, age: 0, by: -1 };
    }
    while (S.props.length > T && S.props[S.props.length - 1].x >= GONE) S.props.pop();
  }
  function smile(S, p) {
    var v = Math.hypot(p.vx, p.vz), still = Math.hypot(p.mx, p.mz) < 0.12 && v < S.f.still; p.calm = still && !p.air && !p.off && p.down <= 0 ? p.calm + DT : 0;
    if (S.kind === 'hide' || S.kind === 'cake' || S.kind === 'pie' || S.kind === 'ball' || S.kind === 'scarf' || S.kind === 'ducks' || S.kind === 'mirror') { p.smile = 0; return; } if (p.off || p.down > 0 || p.flat > 0 || p.ouch > 0 || p.air) { p.smile = Math.max(0, p.smile - DT * (p.air ? 1 : 4)); return; }
    if (still) { if (p.smile > 0.98 && !BITS[S.kind]) p.held += DT; if (p.held > F.tired) p.smile = Math.max(0.2, p.smile - DT * 1.2); else p.smile = Math.min(1, p.smile + DT / F.grin); } else { p.smile = Math.max(0, p.smile - DT * 3.5); if (v > 0.6 && S.kind !== 'fans') p.held = Math.max(0, p.held - DT * 12); }
  }
  // did they do as they were told?
  function near(S, p, r) { var n = 0; S.ps.forEach(function (q) { if (q !== p && !q.off && Math.hypot(q.x - p.x, q.z - p.z) < r) n++; }); return n; }
  // The orders in force right now: 'left>right' is left until CHANGE seconds before the flash and right after that, 'left+jump' is both at once.
  function asks(S, t) { var o = S.order, k = o.indexOf('>'); if (k >= 0) o = S.ph === 'go' && (t === undefined ? S.t : t) > CHANGE ? o.slice(0, k) : o.slice(k + 1); return o.split('+'); }
  function obeyed(S, p) { return !p.off && asks(S).every(function (o) { return does(S, p, o); }); }
  function does(S, p, o) {
    switch (o) {
      case 'jump': return p.air; case 'left': return p.x < -S.half * 0.3; case 'right': return p.x > S.half * 0.3; case 'front': return p.z < 1.15; case 'back': return p.z > DEEP - 1.15;
      case 'huddle': return near(S, p, 1.12) >= Math.min(2, S.n - 1); case 'spread': return near(S, p, 1.3) === 0; case 'nosmile': return p.smile < 0.3 && p.down <= 0; case 'grin': return p.smile > 0.85; case 'freeze': return p.calm > 0.1 && p.calm < 1; case 'star': return Math.hypot(p.x - S.star.x, p.z - S.star.z) < 0.95;
    } return false;
  }
  // ---- See-Saw: everybody is on one long plank, and the picture only takes in whoever is up in the air. The first prop is the plank: its x is the
  // tilt, -1 to 1, right end up when it is above 0. The second is a fat cat that wanders along it and tips it back again, or the first end down would stay down. A player's y is how high they are above the plank, so everything else about them works as on any stage
  var SEE = { cat: 0.5, stroll: 1.8, nap0: 0.5, nap1: 1.4, up: 1.7, z0: 1.8, z1: 2.5, pull: 18, spring: -3, damp: 1, own: 1, hop: 4.3, slide: 1.1, kick: 0.12, fling: 3, cut: 3.4, top: 6.1, seen: 0.12, all: 100, few: 100 };
  function height(S, x, a) { return SEE.up * (1 + (a === undefined ? S.props[0] ? S.props[0].x : 0 : a) * clamp(x / S.half, -1.05, 1.05)); }
  function raised(S, p) { var q = {}, k; for (k in p) q[k] = p[k]; q.y = p.off ? p.y : p.y + height(S, p.x); return q; }
  function narrow(p) { if (p.z < SEE.z0) { p.z = SEE.z0; if (p.vz < 0) p.vz = 0; } if (p.z > SEE.z1) { p.z = SEE.z1; if (p.vz > 0) p.vz = 0; } }
  function downhill(S, p) { var a = S.props[0] ? S.props[0].x : 0, end = S.half - 0.3 + p.x * (a > 0 ? 1 : -1); return -a * SEE.slide * clamp(end / 0.5, 0, 1); }        // never over the end by itself
  function aboard(S, p) { var h = height(S, p.x); if (p.air && p.lf !== undefined) p.y = Math.max(0, p.y + p.lf - h); p.lf = h; }                                       // in the air the plank moves and you don't
  function prowl(S, dt) {
    var c = S.props[1], e = S.half * 0.8; if (!c) return;
    if (S.nap > 0) { S.nap -= dt; if (S.nap <= 0) { S.nap = 0; c.down = c.x > 0 ? 2 : 1; } return; }
    c.x += (c.down === 1 ? 1 : -1) * SEE.stroll * S.half / 2 * dt; if (Math.abs(c.x) >= e && (c.x > 0) === (c.down === 1)) { c.x = c.x > 0 ? e : -e; c.down = 0; S.nap = SEE.nap0 + S.rand() * (SEE.nap1 - SEE.nap0); }
  }
  function catAt(S, t) { var c = S.props[1], e = S.half * 0.8, d; t -= S.nap; if (t <= 0) return c.x; d = c.down ? c.down === 1 ? 1 : -1 : c.x > 0 ? -1 : 1; return clamp(c.x + d * SEE.stroll * S.half / 2 * t, -e, e); }
  function teeter(S) {
    var b = S.props[0], t = 0, m = SEE.own, a, v, w = SEE.cat * S.n; if (!b) return; if (S.ph === 'go') prowl(S, DT); a = S.props[1].x / S.half; t = a * w; m += a * a * w;
    S.ps.forEach(function (p) {
      if (p.off) { p.up = false; return; } var x = clamp(p.x / S.half, -1, 1);
      if (p.air) { p.up = true; p.fell = p.vy; return; } if (p.up) { p.up = false; S.sway += x * p.fell * SEE.kick; }        // coming down hard gives your end a kick
      t += x; m += x * x;
    });
    S.sway += (-SEE.pull * t / m - SEE.spring * b.x - SEE.damp * S.sway) * DT; a = b.x + S.sway * DT;
    if (Math.abs(a) > 1) {
      a = a > 0 ? 1 : -1; v = S.sway; S.sway *= -0.12; if (Math.abs(v) > 1) S.ev.push({ k: 'bang', s: a, v: Math.abs(v) });
      S.ps.forEach(function (p) { var u = v * p.x / S.half * SEE.up; if (p.off || p.air || u < SEE.fling) return; p.vy = u * 0.9; p.y = 0.01; p.air = true; p.used = true; S.ev.push({ k: 'fling', p: p.i }); });
    }
    b.x = a; S.ps.forEach(function (p) { aboard(S, p); });
  }
  function foresee(S, p, x, T, look) {        // where the plank would be in T seconds if this player ran to x and nobody else changed their mind
    var a = S.props[0].x, v = S.sway, h = S.half, w = SEE.cat * S.n, d = 0.05, n = Math.max(1, Math.round(T / d)), i, k, q, e, t, m, me = p.x;
    for (i = 1; i <= n; i++) {
      e = catAt(S, i * d) / h; t = e * w; m = SEE.own + e * t; me += clamp(x - me, -3.2 * d, 3.2 * d); e = clamp(me / h, -1, 1); t += e; m += e * e;
      for (k = 0; k < S.n; k++) { q = S.ps[k]; if (q === p || q.off) continue; e = clamp((q.x + q.vx * Math.min(look, i * d)) / h, -1, 1); t += e; m += e * e; }
      v += (-SEE.pull * t / m - SEE.spring * a - SEE.damp * v) * d; a += v * d; if (a > 1 || a < -1) { a = a > 0 ? 1 : -1; v *= -0.12; }
    }
    return a * me / h;
  }
  function rider(S, p, skill, A, left) {
    var a = S.props[0].x, h = S.half, i, x, v, best = -99, T = clamp(left, 0.1, 0.35 + skill * 0.75);
    if (A.shot !== S.shot) { A.shot = S.shot; A.t = 0; A.when = 0.2 + (1 - skill) * 0.5 * S.rand(); A.jump = S.rand() < 0.15 + skill * 0.85; }
    A.t -= DT;
    if (A.t <= 0) {
      A.t = 0.1 + (1 - skill) * (0.35 + S.rand() * 0.45);
      for (i = -5; i <= 5; i++) { x = i / 5 * (h - 0.35); v = foresee(S, p, x, T, 0.1 + skill * 0.3) - Math.abs(x - p.x) * 0.04 + (S.rand() - 0.5) * (1 - skill) * 0.9; if (v > best) { best = v; A.x = x; } }
      A.z = SEE.z0 + S.rand() * (SEE.z1 - SEE.z0);
    }
    if (left < A.when + 0.05 && left > 0.08 && A.jump && a * p.x > (skill >= POND.pro && S.n > 6 ? -0.05 : 0.2) && !p.air && p.cd <= 0) return { mx: 0, mz: 0, hop: true };
    return Math.abs(A.x - p.x) < 0.15 ? STAY : go(p, A.x, A.z);
  }
  // ---- Ah-Choo!: one player (two of six or more) is about to sneeze, and only their own screen says who. Everybody can see it coming for the last
  // second and a bit. `hold`: 1 = the one with the sneeze, 2 = it has gone off (them) or it got you (anybody else), 4 = it was squashed out of them, or you did that
  var AH = { wide: 0.48, len: 5, warn: 1.15, bang: 0.2, near: 1.7, pack: 1.45, slow: 0.7, dry: 100, stop: [0, 0, 20, 75, 75, 75, 100, 125, 125], miss: [0, 0, 60, 0, 0, 0, 0, 0, 0], each: [0, 0, 100, 150, 80, 80, 50, 50, 50] };
  function reach(S) { return S.n > 5 ? AH.pack : AH.near; }
  function tickle(S) {        // everybody gets a turn before anybody gets a second one
    var n = S.n, m = n > 5 ? 2 : 1, r = rng(S.seed + 77), o = [], i, k, a; for (i = 0; i < n; i++) o.push(i); for (i = n - 1; i > 0; i--) { k = Math.floor(r() * (i + 1)); a = o[i]; o[i] = o[k]; o[k] = a; }
    S.hold = 0; for (i = 0; i < m; i++) put(S, o[(S.shot * m + i) % n], 1);
  }
  function itchy(S, i) { return S.kind === 'sneeze' && (slot(S, i) & 1) > 0; }
  function ahh(S, i) { return S.kind === 'sneeze' && S.ph === 'go' && S.t < AH.warn && (slot(S, i) & 7) === 1 && !S.ps[i].off; }       // nose going: slow, and stuck to the floor
  function blown(S) { for (var i = 0, n = 0; i < S.n; i++) if ((slot(S, i) & 3) === 2) n++; return n; }
  function nose(S) {
    if (S.ph !== 'go' || S.t > AH.bang) return;
    S.ps.forEach(function (p) {
      if ((slot(S, p.i) & 7) !== 1) return; put(S, p.i, 3); if (p.off) return; S.ev.push({ k: 'choo', p: p.i });
      S.ps.forEach(function (q) {
        var d = gap(p, q), x, z; if (q === p || q.off || itchy(S, q.i) || d > reach(S)) return; x = (q.x - p.x) / (d || 1); z = (q.z - p.z) / (d || 1); put(S, q.i, slot(S, q.i) | 2);
        q.vx = x * 4.5; q.vz = z * 2.5; q.vy = 3.4; q.air = true; q.used = true; q.on = -1; fell(S, q, x);
      });
    });
  }
  function sniffle(S, p, skill, A, left) {
    var f = S.to, half = f.w * 0.4, mine = itchy(S, p.i), hot = null, bd = 9, i, a, x, z, v, best, d, m;
    if (A.shot !== S.shot) { A.shot = S.shot; A.t = 0; A.lead = 0.12 + (1 - skill) * 0.7 * S.rand(); A.pin = S.rand() < skill * 0.8 - 0.2; A.keen = S.rand() < 0.3 + skill * 0.7; }
    function mid(z) { return clamp(f.x / project(0, 0, z).s, -S.half, S.half); }
    function room(x, z) { return Math.abs(project(x, 0, z).x - f.x) < half; }
    function crowd(x, z) { var c = 0; S.ps.forEach(function (q) { if (q !== p && !q.off && !itchy(S, q.i)) c += clamp(1.9 - Math.hypot(q.x - x, q.z - z), 0, 1); }); return c; }
    A.t -= DT;
    if (mine) {
      if (A.t <= 0) { A.t = 0.35 - skill * 0.2; best = -9; S.ps.forEach(function (q) { if (q.off) return; for (i = 0; i < 3; i++) { x = q.x + (S.rand() * 2 - 1) * 0.9; z = q.z + (S.rand() * 2 - 1) * 0.9; v = crowd(x, z) * (A.keen || left < AH.warn ? 1 : 0.2) - Math.hypot(x - p.x, z - p.z) * (left < AH.warn ? 0.5 : 0.12) + (room(x, z) ? 0.3 : 0); if (v > best) { best = v; A.x = x; A.z = z; } } }); }
      return Math.hypot(A.x - p.x, A.z - p.z) < 0.25 ? { mx: 0, mz: 0, hop: false } : inside(S, p, A.x, A.z);
    }
    if (left < AH.warn - A.lead) S.ps.forEach(function (q) { if (ahh(S, q.i) && gap(p, q) < bd) { bd = gap(p, q); hot = q; } });
    if (hot && bd < reach(S) + 0.5) {
      if (A.pin && bd > 0.9 && bd < 2.1 && !p.air && p.cd <= 0 && left > AH.bang + 0.45) return go(p, hot.x, hot.z, true);
      if (p.air) return go(p, hot.x, hot.z);
      best = -99; for (i = 0; i < 16; i++) { a = i * Math.PI / 8; m = Math.max(0.3, (left - AH.bang) * 3); x = p.x + Math.cos(a) * m; z = p.z + Math.sin(a) * m; if (Math.abs(x) > S.half - 0.2 || z < 0.2 || z > DEEP - 0.2) continue; d = Math.hypot(x - hot.x, z - hot.z); if (skill >= POND.pro) S.ps.forEach(function (q) { if (q !== p && ahh(S, q.i)) d = Math.min(d, Math.hypot(x - q.x, z - q.z)); }); v = Math.min(d, reach(S) + 0.35) * 2 + (room(x, z) ? 1 : 0); if (v > best) { best = v; A.x = x; A.z = z; } }
      return go(p, A.x, A.z);
    }
    if (A.t <= 0) {
      A.t = 0.5 + S.rand() * 0.6; best = -99;
      for (i = 0; i < 10; i++) { z = 0.5 + S.rand() * (DEEP - 1); x = mid(z) + (S.rand() * 2 - 1) * half / project(0, 0, z).s; if (Math.abs(x) > S.half - 0.4) continue; v = -crowd(x, z) * (0.3 + skill) - Math.hypot(x - p.x, z - p.z) * 0.25 - z * 0.1; if (v > best) { best = v; A.x = x; A.z = z; } }
    }
    return Math.hypot(A.x - p.x, A.z - p.z) < 0.3 ? { mx: 0, mz: 0, hop: false } : inside(S, p, A.x, A.z);
  }
  // ---- Biggest Fan: everybody secretly wants a photo with somebody, in a ring, and only their own screen says who. Two players take turns: whoever has themselves is only chased
  var FANS = { near: 1.05, wide: 0.66, got: 100, safe: 50, keen: 1.3, nosy: 1.8 };
  function idol(S, i) { return slot(S, i); }
  function fanOf(S, i) { for (var k = 0; k < S.n; k++) if (k !== i && idol(S, k) === i) return k; return -1; }
  function pair(S) { S.ps.forEach(function (p) { p.held = 0; });
    var r = rng(S.seed + S.shot * 131 + 7), n = S.n, o = [], was = S.shot ? S.hold : -1, t = 0, i, k, a; if (n < 3) { k = (S.seed + S.shot) & 1; S.hold = 0; put(S, k, 1 - k); put(S, 1 - k, 1 - k); return; }
    for (i = 0; i < n; i++) o.push(i);
    do { for (i = n - 1; i > 0; i--) { k = Math.floor(r() * (i + 1)); a = o[i]; o[i] = o[k]; o[k] = a; } S.hold = 0; o.forEach(function (q, m) { put(S, q, o[(m + 1) % n]); }); }
    while (was >= 0 && ++t < 30 && o.some(function (q) { return (was >> 3 * q & 7) === idol(S, q); }));      // somebody new every time
  }
  function keen(S, i) { var f = fanOf(S, i); return f >= 0 && !S.ps[i].off && !S.ps[f].off && gap(S.ps[i], S.ps[f]) < FANS.keen; }   // hearts over them: their fan is close by. Everybody sees it, and nobody is told who
  // hang around your idol for too long and you are caught: no photo for you this time. `held` is how long, and stays full once caught
  function caught(S, i) { return S.ps[i].held >= FANS.nosy - 0.01; }
  function spot(S) {
    S.ps.forEach(function (p) {
      var q = S.ps[idol(S, p.i)]; if (q === p || p.off || caught(S, p.i)) return;
      if (gap(p, q) < FANS.keen && !q.off) { if (!lying(p)) p.held = Math.min(FANS.nosy, p.held + DT); } else p.held = Math.max(0, p.held - DT * 0.6);
      if (caught(S, p.i)) S.ev.push({ k: 'caught', p: p.i, q: q.i });
    });
  }
  function got(S, i, j) { var p = S.ps[i], q = S.ps[idol(S, i)]; return q !== p && upright(p) && !caught(S, i) && !q.off && gap(p, q) < FANS.near && (!j || j[i].see > 0.1 && j[q.i].see > 0.1); }
  // two families, one wedding photo. The picture is too small for everybody, and the family with more of its people in it wins
  var WED = { pull: 0.6, wide: 0.4, face: 0.5, win: 100, own: 50, draw: 50 };
  function guests(S) { var t = sides(S); S.ps.forEach(function (p) { put(S, p.i, t[p.i]); }); }
  // how much of each family is in the picture: a family that is one short has less to get in
  function turnout(S, j) { var c = [0, 0], n = [0, 0], m = [9, 9]; S.ps.forEach(function (p) { var t = team(S, p.i); n[t]++; if (!p.off && j[p.i].see >= WED.face) { c[t]++; m[t] = Math.min(m[t], Math.abs(project(p.x, p.y, p.z).x - S.frame.x)); } }); return { c: c, n: n, v: [c[0] / n[0], c[1] / n[1]], m: m }; }
  function won(o) { var d = o.v[0] - o.v[1]; if (Math.abs(d) < 0.001) d = o.m[1] - o.m[0]; return d > 0 ? 0 : d < 0 ? 1 : -1; }     // level: whoever has somebody nearest the middle. Nobody at all: nobody wins
  // Panorama: keep up with the camera, in a gap where nobody is in front of you
  function tourist(S, p, skill, A, left) {
    var f = S.to, k, i, q, x, z, v, d, pr, px, foe = null, bd = 9, best = -99, half = f.w / 2 - 0.12;
    if (A.shot !== S.shot) { if (!(S.shot % PANO.n) || A.shot < 0) { A.wild = S.rand() < 0.3 + skill * 0.4; A.slow = S.rand() * (1 - skill) * 0.9; } A.shot = S.shot; A.t = Math.min(A.t, S.rand() * A.slow); }
    px = project(p.x, 0, p.z).x;
    if (A.wild && p.cd <= 0 && !p.air && !lying(p) && left > 0.15) {
      for (i = 0; i < S.n; i++) { q = S.ps[i]; if (q === p || q.off || lying(q) || q.safe || q.z > p.z + 0.2 || Math.abs(project(q.x, 0, q.z).x - px) > 0.7) continue; d = gap(p, q); if (d < bd) { bd = d; foe = q; } }
      if (foe && bd > 0.9 && bd < 1.6 && S.rand() < 0.01 + skill * 0.05) return go(p, foe.x, foe.z, true);
    }
    if (A.t <= 0) {
      A.t = 0.1 + S.rand() * (0.15 + A.slow * 0.5);
      for (k = 0; k < 6 + skill * 14; k++) {
        if (k) { z = S.rand() * DEEP; pr = project(0, 0, z).s; x = clamp((f.x + (S.rand() * 2 - 1) * half) / pr, -S.half, S.half); } else { x = p.x; z = p.z; pr = project(0, 0, z).s; }
        d = Math.sqrt((x - p.x) * (x - p.x) + (z - p.z) * (z - p.z)); v = -Math.max(0, d - left * 3) * 2 - d * 0.12 - z * 0.05; px = x * pr;
        if (Math.abs(px - f.x) > f.w / 2 - 0.05) v -= 2;
        for (i = 0; i < S.n; i++) { q = S.ps[i]; if (q === p || q.off) continue; pr = Math.abs(project(q.x, 0, q.z).x - px); if (q.z < z && pr < 0.85) v -= (1 - pr) * (z - q.z < 1.5 ? 1.2 : 0.4); if (gap({ x: x, z: z }, q) < 0.95) v -= 0.5; }
        if (v > best) { best = v; A.x = x; A.z = z; }
      }
    }
    return go(p, A.x, A.z, false);
  }
  // Bad Photographer, in front of the camera: be where the picture is going, with nobody in front of you, and stand still for a smile when it lets you
  function chaser(S, p, skill, A, left) {
    var f = S.frame, w = f.w / 2 - 0.3, r = reel(S), i, k, q, x, z, v, d, pr, px, foe = null, bd = 9, best = -99;
    if (A.shot !== S.shot) { A.shot = S.shot; A.wild = S.rand() < 0.2 + skill * 0.4; A.t = S.rand() * (1 - skill) * 0.8; }
    if (A.t <= 0) { A.t = S.n === 2 ? 0.14 + S.rand() * 0.3 + (1 - skill) * 0.2 : 0.08 + S.rand() * 0.1 + (1 - skill) * 0.45; A.fx = clamp(f.x + speed(S) * (S.n === 2 ? 0.12 + 0.2 * skill : 0.45 * skill), -r, r); A.go = true; }
    px = project(p.x, 0, p.z).x;
    if (A.wild && p.cd <= 0 && !p.air && !lying(p) && left < 3 && left > 0.2) {
      for (i = 0; i < S.n; i++) { q = S.ps[i]; if (q === p || q.off || lying(q) || q.safe || q.z > p.z + 0.2 || Math.abs(project(q.x, 0, q.z).x - A.fx) > w) continue; d = gap(p, q); if (d < bd) { bd = d; foe = q; } }
      if (foe && bd > 0.9 && bd < 1.6 && S.rand() < 0.005 + skill * 0.03) return go(p, foe.x, foe.z, true);
    }
    if (A.go) {
      A.go = false;
      for (k = 0; k < 5 + skill * 14; k++) {
        if (k) { z = 0.1 + S.rand() * (DEEP - 0.4); pr = scaleAt(z); x = clamp((A.fx + (S.rand() * 2 - 1) * w) / pr, 0.35 - S.half, S.half - 0.35); } else { x = p.x; z = p.z; pr = scaleAt(z); }
        px = x * pr; v = -Math.hypot(x - p.x, z - p.z) * 0.35 - z * 0.05 - Math.max(0, Math.abs(px - A.fx) - w) * 3 - Math.abs(px - A.fx) * 0.25 * skill;
        for (i = 0; i < S.n; i++) { q = S.ps[i]; if (q === p || q.off) continue; d = Math.abs(project(q.x, 0, q.z).x - px); if (q.z < z && d < 0.8) v -= (1 - d) * 1.3 * (0.3 + skill * 0.7); if (gap({ x: x, z: z }, q) < 0.95) v -= 0.5; }
        if (v > best) { best = v; A.x = x; A.z = z; }
      }
    }
    return Math.hypot(A.x - p.x, A.z - p.z) < 0.15 ? STAY : go(p, A.x, A.z);
  }
  // and behind it: swing it to one end, let them all get up speed, and turn round, sometimes halfway. The good ones never stop to think, and press when plenty of them are out
  function cutter(S, p, skill, A, left) {
    var r = reel(S), x = S.frame.x, out = 0;
    if (A.shot !== S.shot) { A.shot = S.shot; A.rest = S.rand() * (1 - skill); A.dir = x > 0 ? -1 : 1; A.far = r; A.look = 0; A.press = 9; }
    if (S.ph !== 'go') return STAY; A.look -= DT; A.rest -= DT; if (A.press < 9 && (A.press -= DT) <= 0) return { mx: A.dir, mz: 0, hop: true };      // a finger takes a moment too
    if (x * A.dir > A.far - 0.03) { A.dir = -A.dir; A.far = S.rand() < CAM.feint ? r * S.rand() : r; if (S.rand() < 0.75 - 0.8 * skill) A.rest = S.rand() * 1.4; }
    if (S.len * (1 - CAM.wait) - left > -0.2 && A.look <= 0 && A.press === 9) {
      A.look = 0.04 + (1 - skill) * 0.4; judge(S.ps, S.frame, S.props).forEach(function (o, i) { if (i !== p.i && o.see < CAM.out) out++; });
      if (out && out >= (S.n - 1) * (CAM.a + CAM.b * clamp((left - 0.4) / (S.len * (1 - CAM.wait)), 0, 1)) * (0.5 + 0.5 * skill)) A.press = 0.12 + (1 - skill) * 0.4;
    }
    return { mx: A.rest > 0 ? 0 : A.dir, mz: 0, hop: false };
  }
  function kin(S, p, skill, A, left) {
    var f = S.to, half = f.w * 0.5 - 0.3, me = team(S, p.i), i, k, q, a, x, z, v, best = -99, pr, px, foe = null, bd = 9, d;
    if (A.shot !== S.shot) { A.shot = S.shot; A.t = 0; A.x = p.x; A.z = p.z; A.wild = S.rand() < 0.35 + skill * 0.5; }
    function mid(z) { return clamp(f.x / project(0, 0, z).s, -S.half, S.half); }
    A.t -= DT;
    // knock one of the others out of the picture, from the middle outwards
    if (A.wild && p.cd <= 0 && !p.air && !lying(p)) {
      for (i = 0; i < S.n; i++) { q = S.ps[i]; if (q === p || q.off || team(S, i) === me || lying(q) || q.safe || Math.abs(project(q.x, 0, q.z).x - f.x) > half + 0.3) continue; d = gap(p, q); if (d < bd) { bd = d; foe = q; } }
      if (foe && bd > 0.95 && bd < 1.7 && left > 0.25 && S.rand() < (0.02 + skill * 0.12) * (left < 1.4 ? 2 : 1)) return go(p, foe.x, foe.z, true);
    }
    if (A.t <= 0) {
      A.t = 0.45 - skill * 0.3;
      for (i = 0; i < 14; i++) {
        z = i ? 0.5 + S.rand() * (DEEP - 1) : p.z; x = i ? mid(z) + (S.rand() * 2 - 1) * half * 1.1 : p.x; pr = project(x, 0, z); px = pr.x; v = -Math.hypot(x - p.x, z - p.z) * 0.18 - Math.max(0, Math.abs(px - f.x) - half) * 4 - Math.abs(px - f.x) * (0.3 + skill * WED.pull) + (i ? 0 : 0.1);
        for (k = 0; k < S.n; k++) {
          q = S.ps[k]; if (q === p || q.off) continue; d = Math.abs(project(q.x, 0, q.z).x - px); if (Math.hypot(q.x - x, q.z - z) < 0.95) v -= 0.5; if (d > 0.75) continue; d = 1 - d / 0.75;
          if (q.z < z) v -= d * 1.1 * skill * (lying(q) ? 0.3 : 1); else if (Math.abs(project(q.x, 0, q.z).x - f.x) < half + 0.3) v += d * (team(S, k) === me ? -0.8 : 0.9) * skill;
        }
        if (v > best) { best = v; A.x = x; A.z = z; }
      }
    }
    return Math.hypot(A.x - p.x, A.z - p.z) < 0.2 ? { mx: 0, mz: 0, hop: false } : inside(S, p, A.x, A.z);
  }
  function groupie(S, p, skill, A, left) {
    var q = S.ps[idol(S, p.i)], f = S.to, cx = clamp(f.x / project(0, 0, 2).s, -S.half, S.half), w = f.w * 0.36, hot = keen(S, p.i), bad = null, bv = 14, d, x, z, o;
    if (A.shot !== S.shot) { A.shot = S.shot; A.wise = S.rand() < 0.4 + skill * 0.6; A.sus = []; A.lead = 0.3 + (1 - skill) * 1.1 * S.rand(); if (skill >= POND.pro) A.lead = 1; A.pin = S.rand() < skill * 1.7 - 0.62; A.t = 0; }
    S.ps.forEach(function (b) {              // my hearts are showing: who is near? Not showing: whoever is near me is not my fan
      if (b === p || b.off || b === q && S.n > 2) return; d = gap(p, b) < FANS.keen;
      A.sus[b.i] = clamp((A.sus[b.i] || 0) + (hot ? d ? 1 : -2 : d ? -2 : 0), -20, 40); if (!lying(b) && A.sus[b.i] > bv && gap(p, b) < 2.4) { bv = A.sus[b.i]; bad = b; }
    });
    if (!A.wise || skill >= POND.pro) bad = null;      // and a good one does not waste the photo guessing who is after them
    if (A.t <= 0) { A.t = 0.3 - 0.2 * skill + S.rand() * 0.1; o = away(S, p); A.x = o.x; A.z = o.z; }
    if (A.pin && q !== p && !caught(S, p.i) && left < 2.6) {      // the good ones: creep up to a hop away, land on your idol so they stay put, then stand beside them
      d = gap(p, q); if (lying(q) || left < 0.75) return d < 0.75 ? go(p, p.x, p.z, false) : inside(S, p, q.x + q.vx * 0.12, q.z + q.vz * 0.12, false);
      if (left < 1.55 && d > 1.2 && d < 2.4 && !p.cd) return inside(S, p, q.x + q.vx * 0.5, q.z + q.vz * 0.5, true);
      if (d > 1.7) return inside(S, p, q.x, q.z, false);
      if (d < 1.45) return inside(S, p, 2 * p.x - q.x, 2 * p.z - q.z, false);
    }
    if (bad && left < 1.8 && left > 0.7 && gap(p, bad) < 1.8 && !p.cd) return inside(S, p, bad.x + bad.vx * 0.3, bad.z + bad.vz * 0.3, true);   // got you: nobody flat gets a photo
    if (q === p || caught(S, p.i) || left > gap(p, q) / 3.2 + A.lead) {                                     // not yet: in the picture, away from them and not near mine
      x = clamp(A.x, cx - w, cx + w); z = A.z; o = bad || (A.wise || p.held > 0.9) && q !== p && gap(p, q) < FANS.keen + 0.2 && q;
      if (o) { d = Math.max(gap(p, o), 0.3); x = clamp(p.x + (p.x - o.x) / d, cx - w, cx + w); z = p.z + (p.z - o.z) / d; }
      return inside(S, p, x, z, false);
    }
    d = gap(p, q); if (d < 0.8 && left > 0.1) return go(p, p.x, p.z, false);
    return inside(S, p, q.x + q.vx * 0.15, q.z + q.vz * 0.15, d > 0.7 && d < 1.5 && left > 0.7 && left < 1 && !lying(q) && A.bold > 0.35);
  }
  function snap(S) {
    // coming down on your own stool from a dodge, a tenth of a second late: near enough. And nobody floats above theirs in the photo
    if (S.kind === 'stools') S.ps.forEach(function (p) { if (p.duck && p.vy < 0 && p.y < 1.3 && !S.ps.some(function (q) { return q.sit && q.seat === p.claim; }) && S.props[p.claim] && gap(p, S.props[p.claim]) < 0.62) seat(S, p, p.claim); if (p.sit) p.y = SEAT; });
    var ps = S.kind === 'seesaw' ? S.ps.map(function (p) { return raised(S, p); }) : S.ps, j = judge(ps, S.frame, S.props), up = j.filter(function (v) { return v.see >= SEE.seen; }).length, star = S.kind === 'class' ? onStar(S) : -1, tall = 0; if (S.kind === 'pile') S.ps.forEach(function (p) { tall = Math.max(tall, slot(S, p.i)); }); if (S.kind === 'pie') S.ps.forEach(function (p) { tall = Math.max(tall, pied(S, p.i)); }); if (S.kind === 'ducks') S.ps.forEach(function (p) { tall = Math.max(tall, brings(S, p.i)); }); if (S.kind === 'scarf') S.ps.forEach(function (p) { tall = Math.max(tall, tripped(S, p.i)); }); if (S.kind === 'hats') S.ps.forEach(function (p) { if (!p.off) tall = Math.max(tall, slot(S, p.i)); }); var rows = S.ps.map(function (p, i) {
      var v = j[i].see < 0.1 ? 0 : j[i].see, pts = 0, st = false, q = v * (0.5 + 0.5 * p.smile);
      if (S.kind === 'hide') { st = !p.off && v < 0.2; pts = p.off || v > 0.8 ? 0 : st ? 150 : Math.round(135 * (1 - v)); }
      else if (S.kind === 'orders') { st = obeyed(S, p); pts = st ? 100 + Math.round(50 * v) : 0; }
      else if (S.kind === 'selfie') { st = S.hold === i; pts = Math.round((st ? 150 : 70) * q); }
      else if (S.kind === 'cake') { j[i].by = froze(p) ? -1 : 99; q = slot(S, i); st = j[i].by < 0 && q > 1; pts = j[i].by < 0 ? (q >> 1) * 50 + (q & 1) * 20 : 0; }           // by 99: caught
      else if (S.kind === 'stools') { st = p.sit; j[i].by = -1; pts = st ? 100 + Math.round(100 * S.shot / Math.max(1, S.shots - 1)) : 0; }
      else if (S.kind === 'pie') { var n = pied(S, i); j[i].by = p.goo > 0 ? p.by : -1; q = n; st = n > 0 && n === tall; pts = (p.goo > 0 ? 0 : Math.round(v * 60)) + n * 50; }
      else if (S.kind === 'ball') { q = slot(S, i); j[i].by = q & 1; n = !p.off && home(S, p) && (q & 1) !== spoilt(S); st = n && front(S) === i; pts = n ? 100 + (st ? BALL.edge : 0) : 0; }     // by: which team
      else if (S.kind === 'scarf') { n = tripped(S, i); q = n; j[i].by = mate(S, i); st = n > 0 && n === tall; pts = (upright(p) && v > 0.1 ? SCARF.up : 0) + n * SCARF.per; }     // by: who they were tied to
      else if (S.kind === 'ducks') { n = brings(S, i); q = n; j[i].by = n; st = n > 0 && n === tall; pts = (upright(p) && v > 0.1 ? POND.up : 0) + n * POND.per; }     // by: how many they brought
      else if (S.kind === 'seesaw') { q = v; pts = p.off || v < SEE.seen ? 0 : Math.round(v * (SEE.all + SEE.few * (S.n - up) / (S.n - 1))); st = pts > 0 && up === 1; j[i].by = up; }       // by: how many were up there
      else if (S.kind === 'sneeze') { var hs = slot(S, i); q = v; if (hs & 1) { n = blown(S); pts = n ? n * AH.each[S.n] : hs & 2 && !p.off ? AH.miss[S.n] : 0; st = n > 1 || n > 0 && S.n < 3; } else { n = v > 0.1 && !p.off && !(hs & 2) ? 1 : 0; pts = n * AH.dry + (hs & 4 ? AH.stop[S.n] : 0); st = !!(hs & 4); } j[i].by = -1; }
      else if (S.kind === 'wedding') { var tn = turnout(S, j), wn = won(tn); j[i].by = team(S, i); q = !p.off && v >= WED.face; st = q && wn === j[i].by; pts = wn === j[i].by ? WED.win + (q ? WED.own : 0) : wn < 0 && q ? WED.draw : 0; }     // by: which family
      else if (S.kind === 'camera' && S.hold === i) { n = j.filter(function (o, k) { return k !== i && o.see < CAM.out; }).length; q = n; j[i].by = -1; st = n === S.n - 1; pts = n ? n * CAM.pay[S.n] : CAM.tried[S.n]; }
      else if (S.kind === 'pano') { n = copies(S, i); q = !p.off && v >= PANO.face; if (q) n++; j[i].by = n; pts = q ? PANO.win * n : 0; st = q && n === PANO.n; }     // by: how many of you so far
      else if (S.kind === 'fans') { n = got(S, i, j) ? 1 : 0; var fn = fanOf(S, i), sf = v > 0.1 && !p.off && fn >= 0 && !got(S, fn, j); q = v; j[i].by = fn; st = n > 0 && (sf || fn < 0); pts = n * FANS.got + (sf ? FANS.safe : 0); }     // by: whose idol they were
      else if (S.kind === 'pile') { q = slot(S, i); st = q > 0 && q === tall; j[i].by = p.load; pts = q * 60 + p.load * 25 + (st ? 40 : 0); }                                            // by: how many they carry
      else if (S.kind === 'hats') { n = p.off ? 0 : slot(S, i); q = n; j[i].by = n; st = n > 0 && n === tall; pts = n * HATS.per + (st ? HATS.top : 0); }     // by: how many hats
      else if (S.kind === 'who') { var me = culprit(S), at0 = culpritAt(S); q = p.smile; j[i].by = me;     // by: who it was, n for the dog
        if (me === i) { n = S.ps.filter(function (o) { return o !== p && fumed(S, o, p); }).length; st = n > 0 && n >= Math.ceil((S.n - 1) / 2); pts = Math.round(Math.min(WHO.most, WHO.head[S.n] * n) + WHO.calm * v * (0.5 + 0.5 * p.smile)); }
        else if (fumed(S, p, at0)) pts = Math.round(WHO.stink * v); else { n = company(S, p); pts = Math.round(v * (WHO.clear + WHO.smiley * p.smile) + (n && v > 0.1 ? WHO.friend : 0)); st = n && v > 0.6 && p.smile > 0.8; } }
      else if (S.kind === 'mirror') { var of = cast(S), c = 0, m = 0; n = of[i]; if (n >= 0) { q = likeness(S, i); pts = Math.round(MIRROR.pay * q); } else { S.ps.forEach(function (o, k) { if (of[k] === i) { c += likeness(S, k); m++; } }); q = m ? 1 - c / m : 0; pts = Math.round(MIRROR.pay * q); } j[i].by = n; st = pts >= MIRROR.pay * 0.75; }     // by: whose reflection they were, -1 for a real one
      else { st = i === star && v > 0; pts = S.kind === 'camera' && v < CAM.out ? 0 : Math.round((S.kind === 'camera' ? CAM.front : 100) * q) * (st ? 2 : 1); if (S.kind === 'camera' && !p.off) pts = Math.max(pts, CAM.least[S.n]); }
      pts *= S.dbl; p.sum += pts; p.st.best = Math.max(p.st.best, pts); if (!pts) p.st.none++; if (st) p.st.star++; return { see: v, out: j[i].out, by: j[i].by, smile: p.smile, star: st, pts: pts };
    });
    if (S.kind === 'who') { var hound = dog(S, S.len); S.props = S.props.filter(function (b) { return b.k !== 15; }).concat([{ x: hound.x, z: hound.z, k: 15, down: hound.face }]); }     // the dog is in the photo too
    S.pics.push({ kind: S.kind, order: S.order, hold: S.hold, frame: copyF(S.frame), star: S.star, props: S.props.filter(function (b) { return b.x < GONE; }).map(function (b) { var q = b.k === 6 ? pieAt(b) : b; return { x: q.x, z: q.z, k: b.k, down: b.down }; }), at: ps.map(pose), rows: rows });
    S.ph = 'show'; S.t = S.kind === 'pano' && (S.shot + 1) % PANO.n ? PANO.click : KINDS[S.kind].show; S.ev.push({ k: 'snap', n: S.shot });
  }
  function pose(p) { return { x: p.x, y: p.y, z: p.z, flat: p.flat, down: p.down, side: p.side, off: p.off, smile: p.smile, held: p.held, ouch: p.ouch, face: p.face, air: p.air, vx: p.vx }; }

  // ------------------------------------------------------------------ bots. They see what a player sees and use the same thumb and button.
  // skill 0 to 1: how often they look, how good the spots they notice are, how well they time it. bold: how much they'd rather shove than look for a gap.
  var STAY = { mx: 0, mz: 0, hop: false };
  function go(p, x, z, hop) { var dx = x - p.x, dz = z - p.z, d = Math.max(Math.hypot(dx, dz), 0.35); return { mx: dx / d, mz: dz / d, hop: !!hop }; }
  // the pie bots never aim for a place near the drop, and get away from people towards the open side, not off the edge
  function inside(S, p, x, z, hop) { return go(p, clamp(x, -S.half + 0.55, S.half - 0.55), clamp(z, 0.35, DEEP - 0.35), hop); }
  function away(S, p, holders) {
    var i, a, x, z, v, best = -99, bx = p.x, bz = p.z;
    for (i = 0; i < 9; i++) {
      a = i * Math.PI / 4; x = clamp(p.x + (i < 8 ? Math.cos(a) * 1.3 : 0), -S.half + 0.6, S.half - 0.6); z = clamp(p.z + (i < 8 ? Math.sin(a) * 1.3 : 0), 0.4, DEEP - 0.4); v = i < 8 ? 0 : 0.15;
      S.ps.forEach(function (q) { if (q === p || q.off || holders && !(slot(S, q.i) & 1)) return; v -= 1 / Math.max(0.3, Math.hypot(q.x - x, q.z - z)); }); if (v > best) { best = v; bx = x; bz = z; }
    }
    return Math.hypot(bx - p.x, bz - p.z) < 0.2 ? STAY : go(p, bx, bz);
  }
  function thrower(S, p, skill, A, left) {
    var has = slot(S, p.i) & 1, T = carts(S), i, b, at, d, dx, dz, best, top, v, foe = null, far = 99, spare;
    if (A.shot !== S.shot) { A.shot = S.shot; A.keep = S.rand() < skill ? 0.35 + S.rand() * (few(S, PIE).goo - 0.6) : 9; A.near = 1.1 + S.rand() * 1.3; if (skill >= POND.pro) { A.keep = 1.6; A.near = 2.2; } A.mark = -1; A.side = S.rand() < 0.5 ? 1 : -1; A.t = S.rand() * (0.9 - 0.8 * skill); A.dodge = 0; }
    // one is coming: hop over it, the better ones more often. With a pie in hand all you can do is step aside
    for (i = T; i < S.props.length; i++) {
      b = S.props[i]; if (b.x >= GONE || b.by === p.i || A.seen === b) continue; at = pieAt(b); dx = p.x - at.x; dz = p.z - at.z; d = Math.hypot(dx, dz);
      if (d < 1.5 && Math.cos(Math.atan2(dz, dx) - b.down * Math.PI) > 0.85) { A.seen = b; if ((!has || !PIE.shield) && S.rand() < 0.1 + 0.8 * skill) { if (!has) return { mx: 0, mz: 0, hop: true }; A.dodge = 0.3; A.dx = -dz; A.dz = dx; if (Math.abs(p.x + A.dx) > S.half - 0.5 || p.z + A.dz < 0.2 || p.z + A.dz > DEEP - 0.2) { A.dx *= -1; A.dz *= -1; } } }
    }
    if (A.dodge > 0) { A.dodge -= DT; return inside(S, p, p.x + A.dx, p.z + A.dz); }
    if (A.t > 0) return STAY;
    S.ps.forEach(function (q) { if (q === p || q.off || !(slot(S, q.i) & 1)) return; d = gap(p, q); if (d < far) { far = d; foe = q; } });
    if (!has) {
      // somebody close has one: hop into them for it, or keep away once it's nearly time
      if (foe && far < 1.35 && !p.cd && Math.abs(foe.x) < S.half - 0.4 && S.rand() < (skill >= POND.pro ? 0.5 : 0.02 + 0.1 * skill)) return go(p, foe.x, foe.z, true);
      best = null; top = 99; for (i = 0; i < T; i++) { b = S.props[i]; v = gap(p, b) + (b.down ? (1 - skill * 0.5) * 1.5 * (1 - (b.age || 0) / restock(S)) + 0.3 : 0) + (i === A.cart ? -0.3 : 0); S.ps.forEach(function (q) { if (q !== p && !q.off && !(slot(S, q.i) & 1) && gap(q, b) < gap(p, b)) v += skill * 0.8; }); if (v < top) { top = v; best = b; A.cart = i; } }
      if (foe && far < 1.8 && left < 1.2 && skill > 0.5 && gap(p, best) > left * F.run) return away(S, p, true);
      return gap(p, best) < PIE.get * 0.7 ? STAY : inside(S, p, best.x, best.z);
    }
    // with one: the good ones throw it if they can fetch another in time, or else save it for the end. They go for somebody who can't jump, and keep away from anybody who could barge them
    top = 99; best = null; S.ps.forEach(function (q) { if (q === p || q.off) return; v = gap(p, q) + (q.goo > left ? q.by === p.i ? 6 : 1.5 : 0) + (q.air ? skill * 2 : 0) + (PIE.shield ? slot(S, q.i) & 1 ? skill * 2.5 : q.cd > 0.2 ? -skill : 0 : slot(S, q.i) & 1 || q.cd > 0.25 ? -skill * 1.5 : 0) + (q.i === A.mark ? -0.4 : 0); if (v < top) { top = v; best = q; } }); if (!best) return STAY; A.mark = best.i;
    spare = left > restock(S) + (S.ps.length < 4 ? 0.8 + Math.min(A.keep, 0.8) : 1.6 + Math.min(A.keep, 2)); d = gap(p, best);
    if (S.ph === 'go' && (left < A.keep || spare) && (d < A.near || left < 0.5) && !p.cd && !(best.air && skill > 0.5 && left > 0.3)) return inside(S, p, best.x + (S.rand() - 0.5) * (1 - skill) * 2, best.z, true);
    if (left > A.keep && !spare) return away(S, p);
    return d > 1 ? inside(S, p, best.x, best.z) : inside(S, p, p.x + (p.x - best.x), p.z + A.side * 0.4);
  }
  // in the wind the good ones choose a place for where they will end up, not for where they are
  // Bad Mirror: the real one runs about, stops, turns back and hops, and saves the worst of it for just before the flash
  // the real one can't know when the mirror will snap, so a good one never stops turning: short legs, mostly back the way they came
  function slippery(S, p, skill, A) {
    var w = MIRROR.wall, a, x, z;
    if (A.shot !== S.shot) { A.shot = S.shot; A.t = 0; A.pause = 0; A.x = p.x; A.z = p.z; }
    if (A.t <= 0) {
      A.t = 0.25 + S.rand() * (1.35 - skill); A.pause = S.rand() < 0.35 - 0.2 * skill ? 1 : 0; if (S.rand() < skill * 0.18) A.hop = 0.1;
      a = S.rand() < skill * 0.6 && Math.hypot(p.vx, p.vz) > 1 ? Math.atan2(-p.vz, -p.vx) + (S.rand() - 0.5) * 2 : S.rand() * 6.283;
      x = p.x + Math.cos(a) * 1.8; z = p.z + Math.sin(a) * 1.8; if (x < -S.half || x > -w) x = p.x * 2 - x; if (z < 0.2 || z > DEEP - 0.2) z = p.z * 2 - z;
      A.x = clamp(x, -S.half, -w); A.z = clamp(z, 0.2, DEEP - 0.2);
    }
    if (A.pause && A.t > 0.001) return { mx: 0, mz: 0, hop: A.hop > 0 };
    return Math.hypot(A.x - p.x, A.z - p.z) > 0.18 ? go(p, A.x, A.z, A.hop > 0) : { mx: 0, mz: 0, hop: A.hop > 0 };
  }
  // the reflection sees the real one a moment late (more over the internet: S.lag, for the tests), and a good one runs to where they are going, not where they were
  function copycat(S, p, skill, A, left) {
    var q = S.ps[cast(S)[p.i]], late = Math.round((0.32 - 0.2 * skill + (S.lag && S.lag[p.i] || 0)) * HZ), s, o, x, z, vx, vz, turn, c, sn, n, d, k;
    if (A.shot !== S.shot) { A.shot = S.shot; A.h = []; A.nap = 0; A.took = A.every = 0; A.up = false; }
    A.h.push([q.x, q.z, q.vx, q.vz, q.air]); if (A.h.length > 60) A.h.shift(); n = Math.max(0, A.h.length - 1 - late); s = A.h[n];
    if (A.nap > 0) { A.nap -= DT; return STAY; } if (S.rand() < (1 - skill) * 0.006) A.nap = 0.3 + S.rand() * 0.5;       // lost in their own reflection
    // carry on the way they were going, and the way they were turning: round and round fools nobody
    o = A.h[Math.max(0, n - 6)]; turn = Math.hypot(s[2], s[3]) > 1 && Math.hypot(o[2], o[3]) > 1 ? clamp(Math.atan2(o[2] * s[3] - o[3] * s[2], o[2] * s[2] + o[3] * s[3]) / 6, -0.09, 0.09) : 0;
    x = s[0]; z = s[1]; vx = s[2]; vz = s[3]; c = Math.cos(turn); sn = Math.sin(turn); for (k = Math.round(skill * late); k > 0; k--) { x += vx * DT; z += vz * DT; d = vx * c - vz * sn; vz = vx * sn + vz * c; vx = d; }
    x = clamp(-x, MIRROR.wall, S.half) - p.x - p.vx * 0.05; z = clamp(z, 0.1, DEEP - 0.1) - p.z - p.vz * 0.05; d = Math.hypot(x, z);
    // hops: after one, a good one feels the rhythm and goes with the next
    if (s[4] && !A.up) { k = S.tick - late; if (p.cd <= 0 && S.rand() < 0.35 + 0.65 * skill) A.hop = 0.1; A.every = A.took && k - A.took < 130 ? k - A.took : 0; A.took = k; } A.up = s[4];
    if (A.every && S.tick === A.took + A.every && S.rand() < skill) A.hop = 0.1;
    x = x / 0.3 - (d < 1.2 ? vx * skill : 0) / F.run; z = z / 0.3 + (d < 1.2 ? vz * skill : 0) / F.run;
    k = Math.hypot(x, z); return { mx: k > 1 ? x / k : d > 0.07 ? x : 0, mz: k > 1 ? z / k : d > 0.07 ? z : 0, hop: A.hop > 0 };
  }
  // Who Was It? bots. An innocent one works it out from what anybody can see: where everybody was, where the dog was, and where the puffs came up. It never asks who it is.
  function remember(S) { if (!S.past) S.past = []; var d = dog(S); S.past.push(S.ps.map(function (p) { return [p.x, p.z, p.off ? 1 : 0]; }).concat([[d.x, d.z, 0]])); if (S.past.length > 150) S.past.shift(); }
  function ago(S, secs) { var l = S.past; return l[Math.max(0, l.length - 1 - Math.round(secs * HZ))]; }
  // one more puff to go on: how likely each of them is, after it
  function suspect(S, p, skill, A, b, lag) {
    // a sharp one thinks back to about when it must have been let out; anybody else looks at where people are now
    var back = skill > 0.35 ? puffAge(S, b) + WHO.late + WHO.later / 2 : 0, then = ago(S, back), all = 0, i, dx, dz, wide = 0.7 + 0.5 * (1 - skill), hazy = 0.8 + 1.6 * (1 - skill), ex, ez;
    for (i = 0; i <= S.n; i++) { if (i === p.i) continue; ex = (S.rand() - 0.5) * hazy; ez = (S.rand() - 0.5) * hazy; dx = then[i][0] + ex - b.x; dz = then[i][1] + ez - b.z; A.sus[i] *= then[i][2] ? 0.05 : 0.04 + Math.exp(-(dx * dx + dz * dz) / (2 * wide * wide)); all += A.sus[i]; }
    for (i = 0; i <= S.n; i++) A.sus[i] /= all || 1;
  }
  function lurker(S, p, skill, A, left) {
    var me = culprit(S) === p.i, lag = S.lag && S.lag[p.i] || 0, i, k, b;
    if (A.shot !== S.shot) { A.shot = S.shot; A.seen = 0; A.t = S.rand() * 0.3; A.x = p.x; A.z = p.z; A.sus = []; for (i = 0; i <= S.n; i++) A.sus.push(i === p.i ? 0 : i === S.n ? WHO.dog[S.n] : (1 - WHO.dog[S.n]) / (S.n - 1)); A.jumpy = S.rand(); }
    if (!S.past || !S.past.length) return STAY;
    // a puff that has come up: a sharp one nearly always sees it
    while (A.seen < S.props.length && S.props[A.seen].k === 14 && puffAge(S, S.props[A.seen]) >= lag + 0.1 * (1 - skill)) { b = S.props[A.seen++]; if (S.rand() < 0.45 + 0.55 * skill) suspect(S, p, skill, A, b, lag); }
    var now = ago(S, lag), next = me ? nextPuff(S) : null, soon = me && next !== null && next < WHO.warn * clamp(skill * 1.4, 0, 1);
    if (A.t <= 0 || soon && A.was !== 1 || pro(S, A, skill) && !me && left < 1.8 && A.t > 0.12) { A.t = 0.45 - 0.25 * skill + S.rand() * 0.2; A.was = soon ? 1 : 0; (me ? prowl2 : shelter)(S, p, skill, A, left, now, soon); }      // a good one looks again and again as the flash gets close
    var d = Math.hypot(A.x - p.x, A.z - p.z), hop = false;
    if (d < 0.16) return STAY;
    return go(p, A.x, A.z, hop);
  }
  // the places worth thinking about: beside everybody, a few anywhere, and where you were going
  function places(S, p, skill, A, now) {
    var l = [[A.x, A.z], [p.x, p.z]], i, a, m = 3 + Math.round(skill * 9);
    for (i = 0; i < S.n; i++) if (i !== p.i && !now[i][2]) { a = S.rand() * TAU; l.push([now[i][0] + Math.cos(a) * 1.02, now[i][1] + Math.sin(a) * 0.6]); l.push([now[i][0] + (p.x < now[i][0] ? -1 : 1) * 1.02, now[i][1]]); }
    for (i = 0; i < m; i++) l.push([(S.rand() * 2 - 1) * (S.half - 0.5), S.rand() * DEEP]);
    return l.map(function (q) { return [clamp(q[0], -S.half + 0.45, S.half - 0.45), clamp(q[1], 0.05, DEEP - 0.1)]; });
  }
  // an innocent one: away from whoever it looks like, and next to somebody it doesn't
  function shelter(S, p, skill, A, left, now) {
    var best = -1e9, late = clamp((5 - left) / 4, 0, 1), reach = Math.max(0.5, (left - 0.15) * 2.8);
    places(S, p, skill, A, now).forEach(function (q, k) {
      var x = q[0], z = q[1], d = Math.hypot(x - p.x, z - p.z), risk = 0, buddy = 0, crowd = 0, i, e; if (d > reach && k > 1) return;
      for (i = 0; i <= S.n; i++) { if (i === p.i || now[i][2]) continue; e = Math.hypot(now[i][0] - x, now[i][1] - z); risk += A.sus[i] * clamp((WHO.cloud + 0.35 - e) / 0.5, 0, 1); if (i < S.n) { if (e < WHO.company - 0.05 && e > 0.75) buddy = Math.max(buddy, 1); if (e < 0.9) crowd++; } }
      var v = -risk * (0.5 + 1.4 * late) * (0.2 + 0.8 * skill) * (pro(S, A, skill) ? 6 : 2.4) + buddy * (pro(S, A, skill) ? 1.2 : 0.55) - crowd * 0.25 - d * (0.06 + 0.3 * skill * (left < 1.6)) + (S.rand() - 0.5) * (0.6 - 0.5 * skill) + (k ? 0 : 0.1 + 0.3 * skill) + (k === 1 && left < 0.9 ? 0.5 * skill : 0);
      if (v > best) { best = v; A.x = x; A.z = z; }
    });
  }
  // the culprit: where the most people would be caught, without running at them until late, and let the next one out in company so that it could be anybody's
  function prowl2(S, p, skill, A, left, now, soon) {
    var best = -1e9, late = clamp((3.2 - left) / 2.2, 0, 1), reach = Math.max(0.5, (left - 0.1) * 3);
    places(S, p, skill, A, now).forEach(function (q, k) {
      var x = q[0], z = q[1], d = Math.hypot(x - p.x, z - p.z), got = 0, near = 0, buddy = 0, i, e; if (d > reach && k > 1) return;
      for (i = 0; i <= S.n; i++) { if (i === p.i || now[i][2]) continue; e = Math.hypot(now[i][0] - x, now[i][1] - z); if (e < WHO.company + 0.1) near++; if (i < S.n) { got += clamp((WHO.cloud + 0.1 - e) / 0.4, 0, 1); if (e < WHO.company) buddy = 1; } }
      var v = got / Math.max(1, S.n - 1) * (0.5 + 3 * late * skill) + (soon ? Math.min(2, near) * 0.7 * skill : 0) + buddy * 0.3 - d * 0.08 + (S.rand() - 0.5) * (0.7 - 0.55 * skill) + (k ? 0 : 0.1);
      if (v > best) { best = v; A.x = x; A.z = z; }
    });
  }
  function think(S, p, skill) {
    if (S.tw !== 'wind' && S.tw !== 'sea' || S.ph !== 'go' || p.off) return plan(S, p, skill); var k = clamp(skill * 1.25, 0, 1), d = drift(S, p) * k, g = blow(S, p) * k / F.run, to = S.to, star = S.star, o;
    // a good place in the picture is one to be carried to, so to them the picture is further upwind than it is
    if (S.kind === 'class' || S.kind === 'orders') { S.now = null; S.to = { x: to.x - d, y: to.y, w: to.w, h: to.h }; if (star) S.star = { x: star.x - d, z: star.z }; o = plan(S, p, skill); S.to = to; S.star = star; S.now = null; return o; }
    o = plan(S, p, skill); if (o.mx || o.mz || S.kind === 'hide' && g) return { mx: clamp(o.mx - g, -1, 1), mz: o.mz, hop: o.hop };     // after something: lean into it
    var way = S.tw === 'sea' ? (d < 0 ? -1 : 1) : fan(S); return k > 0.6 && (p.x + d) * way > S.half - 0.1 ? { mx: -way, mz: 0, hop: false } : o;                                        // about to be blown off
  }
  function plan(S, p, skill) {
    var A = p.ai; if (!A) A = p.ai = { t: S.rand() * 0.4, x: p.x, z: p.z, hop: 0, bold: S.rand(), late: 0.45 + S.rand() * 0.6, shot: -1 };
    var left = S.ph === 'go' ? S.t : 9, i, q, a, ex, e; A.t -= DT; A.hop = Math.max(0, A.hop - DT);
    if (S.kind === 'who') return lurker(S, p, skill, A, left); if (S.kind === 'mirror') return cast(S)[p.i] < 0 ? slippery(S, p, skill, A) : copycat(S, p, skill, A, left); if (S.kind === 'ducks') return herder(S, p, skill, A, left); if (S.kind === 'fans') return groupie(S, p, skill, A, left); if (S.kind === 'wedding') return kin(S, p, skill, A, left); if (S.kind === 'pano') return tourist(S, p, skill, A, left); if (S.kind === 'camera') return S.hold === p.i ? cutter(S, p, skill, A, left) : chaser(S, p, skill, A, left); if (S.kind === 'sneeze') return sniffle(S, p, skill, A, left); if (S.kind === 'seesaw') return rider(S, p, skill, A, left); if (S.kind === 'orders') return obey(S, p, skill, A, left); if (S.kind === 'scarf') return tangler(S, p, skill, A, left); if (S.kind === 'cake') return thief(S, p, skill, A); if (S.kind === 'stools') return sitter(S, p, skill, A, left); if (S.kind === 'pile') return climber(S, p, skill, A, left); if (S.kind === 'pie') return thrower(S, p, skill, A, left); if (S.kind === 'ball') return booter(S, p, skill, A, left); if (S.kind === 'hats') return hatter(S, p, skill, A, left);
    // the less skill, the more often they daydream: they wander about and only notice the camera when it is nearly too late, or not at all
    if (A.shot !== S.shot) { A.shot = S.shot; A.dream = S.rand() < 0.62 - 0.75 * skill ? S.rand() * 2.6 - 0.6 : 9; A.wx = (S.rand() * 2 - 1) * (S.half - 0.6); A.wz = 0.4 + S.rand() * (DEEP - 0.8); }
    if (left > A.dream) return Math.hypot(A.wx - p.x, A.wz - p.z) > 0.25 && S.tick % 90 < 55 ? go(p, A.wx, A.wz) : STAY;
    if (S.kind === 'selfie') return selfie(S, p, skill, A, left);
    if (A.t <= 0) { A.t = (0.6 - 0.35 * skill + S.rand() * 0.25) * (S.kind === 'hide' && left < 2 ? 0.45 : 1); pick(S, p, A, skill, left); }
    var d = Math.hypot(A.x - p.x, A.z - p.z), hide = S.kind === 'hide';
    if (left < A.late && d < 0.7 && (!hide || skill < 0.35) || d < (hide ? 0.06 : 0.13)) { if (!hide && p.held > F.tired * 0.8 && left > 1.2) return { mx: S.rand() < 0.5 ? 1 : -1, mz: 0, hop: false }; return STAY; }      // rest the cheeks
    // somebody else has the good place: hop at them, if there is time to get up and smile again. From close it's a barge, from further off you land on their head
    if (left < 3.6 && left > (hide ? 0.4 : 0.9) && !A.hop && !p.air && p.down <= 0 && !p.cd) {
      if (!S.now || S.tick - S.now.at > 8) { S.now = judge(S.ps, S.to, S.props); S.now.at = S.tick; }
      var good = function (i) { return hide ? 1 - S.now[i].see : S.now[i].see; }, mine = good(p.i), top = 0.25; q = null;
      for (i = 0; i < S.n; i++) { a = S.ps[i]; if (a === p || a.off || a.safe) continue; e = Math.hypot(a.x - p.x, a.z - p.z); ex = good(i) * (S.star && Math.hypot(a.x - S.star.x, a.z - S.star.z) < STAR ? 1.6 : 1) - mine - (e > 2.2 ? 9 : 0); if (ex > top) { top = ex; q = a; } }
      if (q && S.rand() < (0.01 + 0.05 * A.bold) * (0.3 + skill) * (hide ? 0.6 : 1)) { A.hop = 3 - 1.5 * A.bold; A.x = q.x; A.z = q.z; A.t = 0.7; return go(p, q.x, q.z, true); }
    }
    return go(p, A.x, A.z);
  }
  function pick(S, p, A, skill, left) {
    var hide = S.kind === 'hide', best = -1e9, i, k, q, n = 3 + Math.round(skill * 9), kx = p.x, kz = p.z, reach = Math.max(0.6, left * 2.6), f = S.to, w = f.w / 2 - 0.2, wx = p.x, wz = p.z, wy = p.y, os = S.ps.map(outline), cs = S.props.map(cutout), st = S.star || { x: 0, z: 9 };
    for (i = 0; i < n; i++) {
      var x, z; if (i === 0) { x = A.x; z = A.z; } else if (hide && i <= S.props.length) { q = S.props[i - 1]; if (q.down) continue; x = q.x + (S.rand() - 0.5) * 0.2; z = q.z + 0.88 + S.rand() * 0.15; } else if (hide) { q = S.ps[Math.floor(S.rand() * S.n)]; if (q === p) continue; x = q.x + (S.rand() - 0.5) * 0.3; z = q.z + 0.7 + S.rand() * 0.3; }
      else if (i === 1) { x = st.x; z = st.z; } else { x = f.x + (S.rand() * 2 - 1) * w; z = i % 2 ? S.rand() * DEEP : st.z + S.rand() * 1.6 - 1; }
      x = clamp(x, -S.half + 0.3, S.half - 0.3); z = clamp(z, 0, DEEP); var dist = Math.hypot(x - wx, z - wz), crowd = 0; if (dist > reach && i) continue;
      p.x = x; p.z = z; p.y = 0; os[p.i] = outline(p); var see = look(S.ps, os, p.i, f, S.props, cs).see; for (k = 0; k < S.n; k++) { q = S.ps[k]; if (q !== p && !q.off) crowd += Math.max(0, 1 - Math.hypot(q.x - x, q.z - z)); }
      var v = (hide ? 1 - see : see * (Math.hypot(x - st.x, z - st.z) < STAR * 0.6 ? 1.85 : 1)) - crowd * (0.3 - 0.25 * A.bold) - dist * 0.07 + (S.rand() - 0.5) * (0.7 - 0.6 * skill) + (i ? 0 : 0.12); if (v > best) { best = v; kx = x; kz = z; }
    }
    p.x = wx; p.z = wz; p.y = wy; A.x = kx; A.z = kz;
  }
  function obey(S, p, skill, A, left) {
    var i, q, d, bx = 0, bz = 0, n = 0, h = S.half, L, act = '', far = false; if (A.shot !== S.shot) { A.shot = S.shot; A.deaf = S.rand() < 0.3 - 0.25 * skill; A.slow = 0.9 + S.rand() * (1.1 - 0.7 * skill); A.at = 0.12 + S.rand() * (0.55 - 0.3 * skill); A.x = p.x; A.z = p.z; A.r = S.rand(); A.t = 0; A.late = 0.35 + S.rand() * (0.9 - 0.65 * skill); A.half = S.rand() < 0.45 - 0.45 * skill; }
    if (S.ph !== 'go' || S.len - S.t < A.slow) { if (A.t <= 0) { A.t = 0.8 + S.rand(); A.x = clamp(p.x + S.rand() * 2 - 1, -h + 0.6, h - 0.6); A.z = clamp(p.z + S.rand() * 2 - 1, 0.4, DEEP - 0.4); } return S.rand() < 0.5 && Math.hypot(A.x - p.x, A.z - p.z) > 0.3 ? go(p, A.x, A.z) : STAY; }
    if (A.deaf) return Math.hypot(A.x - p.x, A.z - p.z) > 0.2 ? go(p, A.x, A.z) : STAY;
    L = asks(S, A.half ? 99 : S.t + A.late); if (A.half && L.length > 1) L = [L[A.r < 0.5 ? 0 : 1]];    // a slow one misses the change of mind, or does half of what was asked
    L.forEach(function (o) {
      switch (o) {
        case 'left': case 'right': bx = (o === 'left' ? -1 : 1) * h * (0.45 + 0.35 * A.r); bz = p.z; far = true; break;
        case 'front': bx = p.x; bz = 0.2 + 0.5 * A.r; far = true; break; case 'back': bx = p.x; bz = DEEP - 0.2 - 0.5 * A.r; far = true; break;
        case 'star': bx = S.star.x; bz = S.star.z; far = true; break;
        case 'huddle': S.ps.forEach(function (q) { if (q !== p && !q.off) { d = 1 / (0.4 + Math.hypot(q.x - p.x, q.z - p.z)); bx += q.x * d; bz += q.z * d; n += d; } }); bx /= n || 1; bz /= n || 1; far = near(S, p, 1.08) < 2; break;
        case 'spread': for (i = 0; i < S.n; i++) { q = S.ps[i]; d = Math.hypot(q.x - p.x, q.z - p.z); if (q !== p && !q.off && d < 1.6) { bx += (p.x - q.x) / (d + 0.1); bz += (p.z - q.z) / (d + 0.1); n++; } } far = n > 0; bx = clamp(p.x + bx, -h + 0.3, h - 0.3); bz = clamp(p.z + bz, 0.1, DEEP - 0.1); break;
        default: act = o;
      }
    });
    if (act === 'jump' && left < A.at + 0.2) return { mx: 0, mz: 0, hop: !p.air };
    if (far && Math.hypot(bx - p.x, bz - p.z) >= 0.25) return go(p, bx, bz, !A.hop && left > 0.6 && S.rand() < 0.012 * A.bold && (A.hop = 2));
    if (act === 'nosmile') return { mx: Math.sin(S.tick * 0.13 + p.i) * 0.6, mz: 0, hop: false };
    if ((act === 'grin' && left > 1.3 + 0.9 * A.r) || (act === 'freeze' && left > A.at + 0.3)) return { mx: Math.sin(S.tick * 0.09 + p.i * 2) * 0.7, mz: Math.cos(S.tick * 0.07 + p.i) * 0.5, hop: false };    // too early and the smile goes stale
    return STAY;
  }
  var SNATCH = { from: 0.55, all: 0.9, go: 3, stop: 0.5, near: 2.4, by: 0.7 };
  function selfie(S, p, skill, A, left) {
    var h = S.hold >= 0 ? S.ps[S.hold] : null, i, q, d, e, bx, bz; if (!h) return S.phone ? go(p, S.phone.x, S.phone.z) : STAY;
    if (h === p) {                            // run from whoever is closest, then stop in time to smile
      if (left < 0.75 + 0.3 * (1 - skill)) return STAY; if (A.t <= 0) { A.t = 0.3 + S.rand() * 0.2; var top = -9; for (i = 0; i < 10; i++) { bx = (S.rand() * 2 - 1) * (S.half - 0.5); bz = 0.2 + S.rand() * (DEEP - 0.4); e = 9; for (var k = 0; k < S.n; k++) { q = S.ps[k]; if (q !== p && !q.off) e = Math.min(e, Math.hypot(q.x - bx, q.z - bz)); } e -= Math.hypot(bx - p.x, bz - p.z) * 0.25 + S.rand() * (1 - skill); if (e > top) { top = e; A.x = bx; A.z = bz; } } } return go(p, A.x, A.z);
    }
    d = Math.hypot(h.x - p.x, h.z - p.z);
    if (pro(S, A, skill) && left > SNATCH.stop) {   // the good ones hang on the holder's shoulder and jump in the last three seconds, when there is little time to take it back
      if (left < SNATCH.go && d < SNATCH.near && !p.cd) return go(p, h.x + h.vx * 0.25, h.z + h.vz * 0.25, true); return d > SNATCH.by + 0.15 ? go(p, h.x, h.z) : d < SNATCH.by - 0.15 ? go(p, p.x * 2 - h.x, p.z * 2 - h.z) : STAY;
    }
    if (left > 0.9 || A.bold > 0.7 && left > 0.3) { if (d < 2 && d > 0.6 && !A.hop && !p.cd && S.rand() < (0.012 + 0.05 * A.bold) * (0.3 + skill)) { A.hop = 3.4 - 1.4 * A.bold; return go(p, h.x + h.vx * 0.25, h.z + h.vz * 0.25, true); } if (A.bold > 0.35) return d > 1.25 ? go(p, h.x, h.z) : go(p, h.x + (p.i % 2 ? 1 : -1), h.z + 0.3); }
    bx = h.x + (p.i % 2 ? 0.8 : -0.8) * (0.7 + 0.5 * (p.i % 3) / 2); bz = clamp(h.z + (p.i % 3 - 1) * 0.6, 0, DEEP); return left < 0.8 && d < 1.7 || Math.hypot(bx - p.x, bz - p.z) < 0.2 ? STAY : go(p, bx, bz);
  }

  // they don't know when she wakes: they see the eye, and it takes them a moment
  function thief(S, p, skill, A) {
    if (A.shot !== S.shot) { A.shot = S.shot; A.seen = 0; A.react = 0.2 + 0.3 * (1 - skill) + S.rand() * 0.2 + (S.rand() < 0.42 - 0.4 * skill ? 0.45 : 0); A.side = S.rand() < 0.5 ? 1 : 2; A.lazy = S.rand() * (1.6 - skill); A.r = S.rand() * 2 - 1; }
    var n = nap(S), v = slot(S, p.i), b, i, q, d; A.seen = n.eye > 0 ? A.seen + DT : 0; if (S.ph !== 'go' || A.seen > A.react || S.len - S.t < A.lazy || v >= 6) return STAY;
    if (v & 1) { b = S.props[gap(p, S.props[1]) + (A.side === 2 ? 0.8 : 0) < gap(p, S.props[2]) + (A.side === 1 ? 0.8 : 0) ? 1 : 2]; return go(p, b.x, b.z); }
    if (A.bold > 0.45 && !p.cd && !A.hop) for (i = 0; i < S.n; i++) { q = S.ps[i]; d = Math.hypot(q.x - p.x, q.z - p.z); if (q !== p && slot(S, i) & 1 && !q.off && !q.safe && d < 1.8 && d > 0.9 && S.rand() < 0.05 * A.bold) { A.hop = 2.5; return go(p, q.x + q.vx * 0.25, q.z + q.vz * 0.25, true); } }
    if (!cakeLeft(S)) return nick(S, p, skill, A, v); b = S.props[0]; d = gap(p, b); return go(p, b.x + (d > 1.6 ? A.r * 0.9 : 0), b.z - (d > 1.6 ? 0.4 : 0));
  }
  // the plate is empty: go for the fullest basket near by, or keep out of the way with your own
  function nick(S, p, skill, A, v) {
    var i, q, d, w, best = null, top = 0, near = null, nd = 2.2;
    if (A.nap !== S.shot) { A.nap = S.shot; A.keen = S.rand() < 0.35 + 0.6 * skill; A.wait = 0.2 + S.rand() * (1.1 - skill); }
    if ((A.wait -= DT) > 0) return STAY;
    for (i = 0; i < S.n; i++) { q = S.ps[i]; if (q === p || q.off) continue; d = gap(p, q); if (d < nd && slot(S, i) < 6) { nd = d; near = q; } w = (slot(S, i) >> 1) + (slot(S, i) & 1) - d * (0.5 - 0.3 * skill); if (slot(S, i) && !q.safe && w > top - 9 * !best) { top = w; best = q; } }
    if (v > 1 && near && S.rand() < skill) return go(p, clamp(p.x + (p.x - near.x) * 2, -WIDE / 2 + 0.6, WIDE / 2 - 0.6), clamp(p.z + (p.z - near.z) * 2, 0.6, DEEP - 0.6));
    if (!best || !A.keen) return STAY; d = gap(p, best);
    return go(p, best.x + best.vx * 0.25, best.z + best.vz * 0.25, !p.cd && d < 1.7 && d > 0.8 && S.rand() < 0.04 + 0.12 * skill);
  }
  function sitter(S, p, skill, A, left) {
    var best = 9, j, i, b, d, o;
    if (A.shot !== S.shot) { A.shot = S.shot; A.wait = 0.15 + S.rand() * (1 - 0.7 * skill); A.x = p.x * 0.5; A.z = DEEP / 2 + (S.rand() - 0.5) * 2; A.goal = -1; A.t = 0; A.duck = S.rand() < skill ? 0.58 + 0.4 * S.rand() : 0; A.late = 0.8 + (2 + 5 * skill) * S.rand(); }
    if (p.sit) { if (p.cd || S.ph !== 'go') return STAY; for (i = 0; i < S.n; i++) { o = S.ps[i]; if (o === p || !o.air || o.used || o.duck || A.saw === o.st.hops * 8 + i || gap(p, o) > 2.1 || (p.x - o.x) * o.vx + (p.z - o.z) * o.vz < 1) continue; A.saw = o.st.hops * 8 + i; if (left > 0.75 - 0.2 * skill && S.rand() < 0.65 * skill) return { mx: 0, mz: 0, hop: true }; }
      // the last rush is coming: up they go, to be down again just before the flash
      if (left < A.duck && left > 0.57) for (i = 0; i < S.n; i++) { o = S.ps[i]; if (o !== p && !o.sit && !o.off && o.down <= 0 && gap(p, o) < 2) return { mx: 0, mz: 0, hop: true }; }
      return S.rand() < (1 - skill) * 0.0025 ? { mx: 0, mz: 0, hop: true } : STAY; }
    if (p.duck || S.ph !== 'go' || S.len - S.t < A.wait) return STAY;
    if (A.t <= 0) { A.t = 0.25 + S.rand() * 0.4 * (1.2 - skill); A.goal = -1; for (j = 0; j < S.props.length; j++) { b = S.props[j]; if (S.len - S.t < lands(j) - 0.7) continue; o = null; for (i = 0; i < S.n; i++) if ((S.ps[i].sit || S.ps[i].duck) && S.ps[i].seat === j) o = S.ps[i]; d = gap(p, b) + (o ? 1.4 - A.bold : 0) + S.rand() * (1 - skill) + (o && o.safe ? 2 : 0); if (d < best) { best = d; A.goal = j; A.foe = o; } } }
    if (A.goal < 0 || !S.props[A.goal]) return Math.hypot(A.x - p.x, A.z - p.z) > 0.3 ? go(p, A.x, A.z) : STAY; b = S.props[A.goal]; d = gap(p, b); if (above(S, A.goal) && d < 0.95) return d < 0.75 ? go(p, 2 * p.x - b.x, 2 * p.z - b.z) : STAY;   // not under it
    // a taken stool: get close, and jump at them, some at once and some later. An opening takes them a moment to see (about 0.2 s for the best, 0.6 to 0.7 s for the bots in a quick game): any faster and nobody can hold a stool, however well they play
    if (A.foe && (A.foe.sit || A.foe.duck)) { if (left > A.late) return d > 1.5 ? go(p, b.x, b.z) : d < 1.1 ? go(p, 2 * p.x - b.x, 2 * p.z - b.z) : STAY; if (d < 1.9 && d > 0.7 && !p.cd && !A.foe.safe && !A.foe.duck && A.foe.snug < 0.12 + 0.4 * (1 - skill) && S.rand() < 0.01 + 0.09 * skill * skill) return go(p, b.x, b.z, true); } return go(p, b.x, b.z);
  }
  // the best trick of a round is not for every bot: they decide afresh for each photo, and the better they are, the more often they do it
  function pro(S, A, skill) { if (A.pros !== S.shot) { A.pros = S.shot; A.pro = S.rand() < (skill - SNATCH.from) / (SNATCH.all - SNATCH.from); } return A.pro; }
  function climber(S, p, skill, A, left) {
    if (A.shot !== S.shot) { A.shot = S.shot; A.base = S.n === 2 ? S.shot < S.shots - 1 && (S.shot + S.seed + p.i) % 2 > 0 && S.rand() >= skill - 0.5 : S.rand() < 0.3; A.wait = S.rand() * (1.4 - skill); A.leap = 0; A.quit = S.rand() < 0.2 ? 0.4 + S.rand() * 1.6 : 0; A.r = S.rand() < 0.5 ? -1 : 1; if (skill >= POND.pro && S.n > 2) { A.base = false; A.wait = 0; } }      // a good one never stands about offering to carry, but with two of them they take turns, or the other never gets up at all
    if (S.ph !== 'go' || S.len - S.t < A.wait || p.air) return p.air && A.up ? go(p, A.up.x, A.up.z) : STAY; var me = slot(S, p.i), i, q, d, best = null, top = 9;
    if (S.n === 2 && !me) { q = S.ps[1 - p.i]; if (!q.air || q.off) A.leap = 0; else { if (!A.leap) A.leap = S.rand() < skill - 0.3 ? 1 : -1; if (A.leap > 0 && !A.base && left > 0.6 && Math.hypot(q.x - p.x, q.z - p.z) < 1.5) return go(p, 2 * p.x - q.x, 2 * p.z - q.z); } }      // and, one against one, gets out from under now and then: the better, the oftener
    if (p.load) return left < A.quit && !me ? { mx: A.r, mz: 0, hop: false } : STAY; if (A.base && !me && (left > 2.5 || S.n === 2)) return Math.abs(p.x) > S.half - 0.8 ? go(p, 0, p.z) : STAY; if (left < 1 && (me || left < 0.75)) return STAY;
    if (A.t <= 0 || !A.up) { A.t = 0.5 + S.rand() * 0.5; for (i = 0; i < S.n; i++) { q = S.ps[i]; if (q === p || q.off || q.air || q.down > 0 || q.on === p.i || Math.abs(q.y - p.y) > 0.4 || q.load) continue; d = Math.hypot(q.x - p.x, q.z - p.z) + S.rand() * (1 - skill) * 1.5; if (me && d > 1.5) continue; if (d < top) { top = d; best = q; } } A.up = best; }
    q = A.up; if (!q || q.off || q.down > 0 || q.load || Math.abs(q.y - p.y) > 0.4) { A.up = null; return STAY; } d = Math.hypot(q.x - p.x, q.z - p.z);
    if (me && d > 1.5) return STAY; if (d < 1.35 && d > 0.6) return p.cd ? STAY : go(p, q.x, q.z, true); return go(p, q.x, q.z);
  }

  // ------------------------------------------------------------------ one line of text for the others
  // get to the far side of somebody from whoever you are tied to, and the scarf goes through them. Hop over anybody else's
  function tangler(S, p, skill, A, left) {
    var i, h, q = knot(S, p.i), id = Math.min(p.i, mate(S, p.i)), best = null, run = null, hop = false, d, e;
    if (A.shot !== S.shot) { A.shot = S.shot; A.t = 0; A.mark = -1; A.look = 0; } if (p.tied > 0) return { mx: 0, mz: 0, hop: (S.tick + p.i * 7) % 20 < 3 + 9 * skill };
    A.look = Math.max(0, (A.look || 0) - DT);
    for (i = 0; i < S.n; i++) if (mate(S, i) >= i && i !== id && strung(S, i) && (h = sweep(S, i, p)) && h.v > 0.4 && h.d < 1.1) { if ((h.d - few(S, SCARF).hit) / h.v < 0.2) { if (!A.look) { A.look = 0.5; A.duck = S.rand() < 0.15 + 0.8 * skill; } hop = hop || A.duck; } if (h.d < 0.9) run = h; }
    if (hop && left > 0.62) return { mx: clamp((A.x - p.x) * 2, -1, 1), mz: clamp((A.z - p.z) * 2, -1, 1), hop: true };
    if (run && left < 0.75 && A.duck) return { mx: run.nx, mz: run.nz, hop: false };                           // no time to come down again: run
    if (A.t <= 0) {
      A.t = 0.5 - 0.4 * skill + S.rand() * 0.15; var bd = 9;
      S.ps.forEach(function (c) { if (c === p || c === q || lying(c) || c.safe > Math.max(0.3, left - 0.2)) return; var k = Math.hypot(c.x - p.x, c.z - p.z) + Math.hypot(c.x - q.x, c.z - q.z) + (c.i === A.mark ? -0.5 : 0) - (c.nap > SCARF.nap ? 1 : 0) + S.rand() * 1.5 * (1 - skill); if (k < bd) { bd = k; best = c; } });
      if (best && S.rand() < 0.35 + 0.65 * skill) {
        A.mark = best.i; d = Math.hypot(best.x - q.x, best.z - q.z) || 0.01; var ux = (best.x - q.x) / d, uz = (best.z - q.z) / d, s = (p.x - q.x) * -uz + (p.z - q.z) * ux, u = (p.x - q.x) * ux + (p.z - q.z) * uz, side = s > 0 ? 1 : -1, ext = u < d + 0.2 ? 0.75 : -0.35;       // round them, then across
        A.x = best.x + best.vx * 0.2 * skill + ux * 0.55 - uz * side * ext; A.z = best.z + best.vz * 0.2 * skill + uz * 0.55 + ux * side * ext;
      } else { A.mark = -1; A.x = p.x + (S.rand() * 2 - 1) * 1.6; A.z = p.z + (S.rand() * 2 - 1) * 1.6; }
      d = Math.hypot(A.x - q.x, A.z - q.z) || 0.01; if (d < SCARF.apart) { A.x = q.x + (A.x - q.x) / d * SCARF.apart; A.z = q.z + (A.z - q.z) / d * SCARF.apart; }      // a slack scarf catches nobody, and nobody can see it
      A.x = clamp(A.x, 0.45 - S.half, S.half - 0.45); A.z = clamp(A.z, 0.25, DEEP - 0.25);
    }
    d = A.x - p.x; e = A.z - p.z; h = Math.hypot(d, e); return h < 0.12 ? { mx: 0, mz: 0, hop: false } : { mx: d / h, mz: e / h, hop: false };
  }
  function booter(S, p, skill, A, left) {
    var b = S.props[0], t = team(S, p.i), dir = t ? -1 : 1, mid = middle(S), near = BALL.r + R * 0.8, i, edge = S.half - 0.15, ours = 0, me = 0;
    if (A.shot !== S.shot) { A.shot = S.shot; A.gone = 0; A.wise = S.rand() < skill; A.t = 0; }
    if (A.t <= 0) {
      A.t = 0.42 - 0.36 * skill + S.rand() * 0.12; var l = 0.45 * skill; A.x = clamp(b.x + (b.vx || 0) * l, BALL.wall - S.half, S.half - BALL.wall); A.z = clamp(b.z + (b.vz || 0) * l, 0.5, DEEP - 0.5);
      if (S.rand() < 0.22 - 0.22 * skill) A.gone = 0.5; A.first = true;
      for (i = 0; i < S.n; i++) if (team(S, i) === t) { var q = S.ps[i]; if (i < p.i) me++; ours++; if (q !== p && !q.off && q.flat <= 0 && Math.hypot(q.x - A.x, q.z - A.z) < Math.hypot(p.x - A.x, p.z - A.z) - 0.1) A.first = false; }
      A.hx = mid - dir * (A.wise ? 0.35 : 0.4 + A.bold * (edge - 0.5 + dir * mid)); A.hz = ours < 2 || !A.wise ? A.z : DEEP * (me + 0.5) / ours * 0.6 + A.z * 0.4;
    }
    if (A.gone > 0) { A.gone -= DT; return STAY; }
    var here = (A.x - mid) * dir < 0.5, d = Math.hypot(b.x - p.x, b.z - p.z), post = Math.hypot(A.hx - p.x, A.hz - p.z) > 0.3 ? go(p, A.hx, A.hz) : STAY;
    // the ball is over there and time is nearly up: toe the line. The better they are, the sooner they go and the closer they dare to stand
    if (!here && home(S, p) && left < 0.5 + 1.1 * skill) { if (A.edge !== S.shot) { A.edge = S.shot; A.ex = mid - dir * (0.08 + (1 - skill) * 0.5 * (0.4 + 0.6 * Math.abs(A.bold || 0))); } return Math.abs(p.x - A.ex) > 0.06 ? go(p, A.ex, p.z) : STAY; }
    if (left < 0.45 && !home(S, p) && A.wise) return post;                     // back over the line for the photo
    if (!here || (!A.first && A.wise && !(skill >= POND.pro && left < 2.5))) return !A.wise && A.first && left > 1 ? go(p, A.x, A.z) : post;
    return go(p, A.x - dir * 0.3, A.z, !A.hop && d < near + 0.45 && S.rand() < 0.05 + 0.3 * skill && (A.hop = 0.35) > 0);
  }
  // pick the best of: a hat on the floor, somebody's to knock off. With the most on and the flash near, keep away. The good ones hop over whoever comes at them
  function hatter(S, p, skill, A, left) {
    var me = slot(S, p.i), run = F.run * (1 - HATS.slow * me), i, b, q, d, v, top = 0, t = null, most = 0, k;
    if (A.shot !== S.shot) { A.shot = S.shot; A.t = S.rand() * (0.7 - 0.6 * skill); A.x = p.x; A.z = p.z; A.foe = -1; A.late = 1 + S.rand() * 1.2; A.seen = -1; }
    A.t -= DT; if (S.ph !== 'go') return STAY;
    for (i = 0; i < S.n; i++) if (i !== p.i) most = Math.max(most, slot(S, i));
    // somebody coming fast, and hats to lose
    if (me && !p.air && !p.cd && !p.mine) for (i = 0; i < S.n; i++) {
      q = S.ps[i]; if (q === p || q.off || q.down > 0) continue; d = gap(p, q); if (d > 1.5 || d < 0.9) continue; v = (q.vx * (p.x - q.x) + q.vz * (p.z - q.z)) / d; k = i + S.shot * 8 + q.st.hops * 64;
      if (v > 1.8 && A.seen !== S.tick >> 5) { A.seen = S.tick >> 5; if (S.rand() < skill * 0.65) return { mx: 0, mz: 0, hop: true }; }
    }
    if (me >= 2 && me >= most && left < A.late && skill > 0.35) return away(S, p);
    if (A.t <= 0) {
      A.t = 0.55 - 0.4 * skill + S.rand() * 0.2; A.foe = -1;
      for (i = 0; i < S.props.length && me < HATS.max; i++) {
        b = S.props[i]; d = gap(p, b); v = 1.15 / (0.3 + d / run + (b.k === 13 ? 0.2 : 0)); for (k = 0; k < S.n; k++) { q = S.ps[k]; if (q !== p && !q.off && q.down <= 0 && gap(q, b) < d - 0.2) { v *= 1 - 0.55 * skill; break; } }
        v *= 1 + (S.rand() - 0.5) * (1 - skill) * 1.8; if (v > top) { top = v; t = b; }
      }
      for (i = 0; i < S.n; i++) {
        q = S.ps[i]; k = slot(S, i); if (q === p || !k || q.off || q.down > 0 || q.mine > 0.3) continue; d = gap(p, q);
        v = (0.7 + 0.2 * Math.min(4, k)) * (k > me ? 1.25 : 1) / (0.45 + d / run + (run < F.run * (1 - HATS.slow * k) ? 0.6 : 0)); v *= 1 + (S.rand() - 0.5) * (1 - skill) * 1.8; if (v > top) { top = v; t = q; A.foe = i; }
      }
      if (t) { A.x = t.x; A.z = t.z; } else { A.x = (S.rand() * 2 - 1) * (S.half - 0.6); A.z = 0.4 + S.rand() * (DEEP - 0.8); }
    }
    if (A.foe >= 0) {
      q = S.ps[A.foe]; if (!slot(S, A.foe) || q.mine > 0.3) { A.t = 0; A.foe = -1; return STAY; } d = gap(p, q);
      if (d < 1.55 && d > 0.95 && !p.cd && !p.air && !q.air && S.rand() < 0.008 + 0.035 * skill) return go(p, q.x + q.vx * 0.2 * skill, q.z + q.vz * 0.2 * skill, true);
      return inside(S, p, q.x + q.vx * 0.3 * skill, q.z + q.vz * 0.3 * skill);
    }
    return Math.hypot(A.x - p.x, A.z - p.z) < 0.15 ? STAY : inside(S, p, A.x, A.z);
  }
  function n36(v) { return Math.round(v).toString(36); }
  function f36(s) { var v = parseInt(s, 36); return v > -1e10 && v < 1e10 ? v : 0; }
  function pack(S) {
    var f = S.frame, t = S.to, st = S.star || { x: 0, z: -1 }, ph = S.phone || { x: 0, z: -1 };
    return [[NAMES.indexOf(S.kind), S.seed, S.tick, PHASES.indexOf(S.ph), S.t * 100, S.len * 100, S.shot, S.shots, S.n, TWISTS.indexOf(S.tw), S.dbl, f.x * 100, f.y * 100, f.w * 100, f.h * 100, t.x * 100, t.y * 100, t.w * 100, t.h * 100, st.x * 100, st.z * 100, ORDERS.indexOf(S.order), S.hold, ph.x * 100, ph.z * 100].map(n36).join(','),
      S.ps.map(function (p) { return [p.x * 100, p.y * 100, p.z * 100, p.vx * 20, p.vy * 20, p.vz * 20, p.flat * 100, p.down * 100, p.side, p.off * 100, p.smile * 50, p.held * 20, p.ouch * 50, (p.air ? 1 : 0) + (p.used ? 2 : 0) + (Math.hypot(p.mx, p.mz) < 0.12 ? 4 : 0) + (p.face > 0 ? 8 : 0), p.cd * 50, p.safe * 20, p.sum, p.calm * 20].map(n36).join(','); }).join(';'),
      S.props.map(function (b) { return [b.x * 100, b.z * 100, b.k, b.k === 6 ? b.down * 100 : b.down].map(n36).join(','); }).join(';')].join('|');
  }
  // null for anything that isn't a round: it comes from another phone
  function unpack(s) {
    var a = String(s || '').split('|'); if (a.length !== 3) return null; var h = a[0].split(',').map(f36), l = a[1].split(';'); if (h.length !== 25 || !NAMES[h[0]] || !PHASES[h[3]] || h[8] < 2 || h[8] > 8 || l.length !== h[8]) return null;
    function lim(v, m) { return clamp(v, -m, m) / 100; } function box(i) { return { x: lim(h[i], 900), y: lim(h[i + 1], 900), w: clamp(h[i + 2] / 100, 0.5, 9), h: clamp(h[i + 3] / 100, 0.5, 9) }; }
    var q, S = { kind: NAMES[h[0]], seed: h[1] >>> 0, tick: Math.max(0, h[2]), ph: PHASES[h[3]], t: clamp(h[4] / 100, -1, 30), len: clamp(h[5] / 100, 0, 30), shot: clamp(h[6], 0, 20), shots: clamp(h[7], 1, 20), n: h[8], tw: TWISTS[h[9]] || '', dbl: h[10] === 2 ? 2 : 1, frame: box(11), to: box(15), star: h[20] < 0 ? null : { x: lim(h[19], 900), z: lim(h[20], 900) }, order: ORDERS[h[21]] || '', hold: BITS[NAMES[h[0]]] ? clamp(h[22], 0, Math.pow(8, h[8]) - 1) : h[22] >= 0 && h[22] < h[8] ? h[22] : -1, phone: NAMES[h[0]] !== 'selfie' || h[24] < 0 ? null : { x: lim(h[23], 900), z: lim(h[24], 900) }, ps: [], ev: [], pics: [], bots: [], half: halfFor(h[8], NAMES[h[0]]), said: [], held: 0, props: [] };
    S.f = feel(S.tw, S.kind); S.rand = rng(S.seed + S.tick);
    l.forEach(function (q, i) { var v = (q + ',0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0').split(',').map(f36), p = body(i, lim(v[0], 900), lim(v[2], 900)), b = v[13] | 0; p.y = clamp(v[1] / 100, 0, 9); p.vx = clamp(v[3] / 20, -20, 20); p.vy = clamp(v[4] / 20, -20, 20); p.vz = clamp(v[5] / 20, -20, 20); p.flat = clamp(v[6] / 100, 0, 9); p.down = clamp(v[7] / 100, 0, 9); p.side = v[8] < 0 ? -1 : 1; p.off = clamp(v[9] / 100, 0, 9); p.smile = clamp(v[10] / 50, 0, 1); p.held = clamp(v[11] / 20, 0, 99); p.ouch = clamp(v[12] / 50, 0, 9); p.air = !!(b & 1); p.used = !!(b & 2); p.mx = b & 4 ? 0 : 1; p.face = b & 8 ? 1 : -1; p.cd = clamp(v[14] / 50, 0, 9); p.safe = clamp(v[15] / 20, 0, 9); p.sum = v[16] | 0; p.calm = (v[17] | 0) / 20; S.ps.push(p); });
    if (a[2]) a[2].split(';').slice(0, 12).forEach(function (q) { var v = (q + ',0,0,0').split(',').map(f36); S.props.push({ x: lim(v[0], 900), z: lim(v[1], 900), k: clamp(v[2], 0, 15), down: v[2] === 14 ? clamp(v[3], 0, WHO.puffs - 1) : v[2] === 15 ? clamp(v[3], -1, 1) : v[2] > 11 ? clamp(v[3], 0, HATS.styles - 1) : v[2] === 6 ? lim(v[3], 100) : v[2] === 9 ? clamp(v[3], 0, S.n) : v[2] === 11 ? clamp(v[3], 0, 2) : clamp(v[3], -1, 1) }); });
    if (S.kind === 'cake' && (S.props.length !== 3 || S.props[0].k !== 3)) return null; if (S.kind === 'pie') for (q = 0; q < carts(S); q++) if (!S.props[q] || S.props[q].k !== 4) return null;   // no trolleys, no round
    if (S.kind === 'seesaw' && (S.props.length !== 2 || S.props[0].k !== 10 || S.props[1].k !== 11)) return null; if (S.kind === 'seesaw') { S.sway = 0; S.nap = S.props[1].down ? 0 : SEE.nap0; }        // neither is sent, and whoever takes over as host has to start from something
    if (S.kind === 'ball' && (S.props.length !== 1 || S.props[0].k !== 7)) return null;   // nor without its ball
    if (S.kind === 'scarf') { q = 0; if (S.ps.some(function (p, i) { var m = mate(S, i); if (m === i) q++; return m >= S.n || mate(S, m) !== i; }) || S.props.length !== q) return null; S.props.forEach(function (b) { b.k = 8; }); }   // nor with nobody on the other end
    if (S.kind === 'fans' && S.ps.some(function (p, i) { return idol(S, i) >= S.n; })) return null;   // nor with somebody whose idol isn't in the show
    if (S.order.indexOf('star') === 0 && !S.star) return null; if (S.kind === 'camera' && S.hold < 0) return null;       // nor without a photographer
    if (S.kind === 'who') { if (S.props.some(function (b) { return b.k < 14; })) return null; S.past = []; }
    if (S.kind === 'hats' && S.props.some(function (b) { return b.k < 12; })) return null;
    if (S.kind === 'stools') S.ps.forEach(function (p) { if (slot(S, p.i)) S.props.forEach(function (b, j) { if (!p.sit && gap(p, b) < 0.5) { p.sit = true; p.seat = j; p.g = SEAT; p.push = -GRIP; } }); });
    if (S.kind === 'pile') S.ps.forEach(function (p) { if (slot(S, p.i) && !p.air) { q = under(S, p); if (q) { p.on = q.i; p.ox = q.x; p.oz = q.z; p.push = -GRIP; } } }); return S;
  }
  // Bad Photographer on the photographer's own phone: the picture turns the moment they do. The runner's picture is this one a little later, so it has to be somewhere this one has been
  // in the last half second or so; whatever it is out by is closed gently. The press goes to the runner as a hop
  function swing(S, p, a) {
    var e = S.eye, f = S.frame, x = f.x, r = reel(S), lo, hi; p.off = 1; if (!e || e.k !== S.shot) e = S.eye = { k: S.shot, x: x, v: 0, l: [x], hop: true };
    thumb(p, a); if (p.hop && !e.hop && ready(S)) S.ev.push({ k: 'hop', p: p.i }); e.hop = p.hop;
    e.v += (p.mx * CAM.top - e.v) * Math.min(1, CAM.grip * DT); e.x += e.v * DT; if (Math.abs(e.x) > r) { e.x = clamp(e.x, -r, r); e.v = 0; }
    e.l.push(e.x); if (e.l.length > 40) e.l.shift(); lo = Math.min.apply(null, e.l); hi = Math.max.apply(null, e.l); x = (x > hi ? x - hi : x < lo ? x - lo : 0) * 0.12; if (x) { e.x += x; e.l = e.l.map(function (v) { return v + x; }); }
  }
  // the picture as the photographer's own phone shows it, until the photo is taken
  function sight(S, i) { if (behind(S, i) && S.eye && S.eye.k === S.shot && (S.ph === 'go' || S.ph === 'ready')) S.frame.x = S.eye.x; }
  // one person's own thumb, on their own phone, among the others as this phone draws them. Nobody else is changed: what happens to them is for the phone running the match to say
  function solo(S, i, input) {
    var p = S.ps[i], k, q, b; S.ev.length = 0; if (behind(S, i)) { swing(S, p, input); return; } if (p.off) { p.off = Math.max(0.02, p.off - DT); return; } thumb(p, input); if (S.kind === 'pie') lob(S, p); move(S, p); if (S.kind === 'mirror') pane(S, p); // off the stage: only the runner says when you are back, and where
    for (k = 0; k < S.n; k++) {
      q = S.ps[k]; if (q === p || q.off) continue; if (S.kind === 'mirror' && twins(S, p, q)) continue; var dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 0.01, min = R * 2 * 0.96; if (d >= min || p.duck || p.y > q.y + high(q) || q.y > p.y + high(p)) continue; q.sit = S.kind === 'stools' && slot(S, k) > 0; if (S.kind === 'pile' && (p.air && p.vy > 0 || q.air && q.vy > 0 || Math.abs(p.y - q.y) > 0.8)) continue;
      if (p.air && !q.air && p.y > 0.45 && S.kind !== 'pile') { if (p.vy > 0) continue; if (p.y < 1 && !p.used && !q.safe) { p.used = true; p.vy = 3.8; continue; } } if (q.air && q.y > 0.45) continue;
      var nx = dx / d, nz = dz / d, w = mass(q) / (mass(p) + mass(q)), rv = p.vx * nx + p.vz * nz - q.vx * nx - q.vz * nz, past = S.kind === 'mirror' && !p.air && !q.air, o = (min - d) * (past ? MIRROR.squeeze : 1); p.x -= nx * o * w * 0.8; p.z -= nz * o * w * 0.8; if (rv <= 0 || past) continue;
      if (p.air && !p.used && rv > 1.8) { p.used = true; p.vx *= 0.35; p.vz *= 0.35; } else { p.vx -= nx * rv * F.push * w * 1.2; p.vz -= nz * rv * F.push * w * 1.2; }
    }
    for (k = 0; k < S.props.length; k++) { b = S.props[k]; dx = p.x - b.x; dz = p.z - b.z; d = Math.hypot(dx, dz) || 0.01; min = R + ROOM[b.k]; if (b.k < 5 && (!b.down || b.k === 4) && d < min && !(b.k < 3 && p.air && p.y > 0.3)) { p.x += dx / d * (min - d); p.z += dz / d * (min - d); } }
    b = S.kind === 'ball' && S.props[0]; if (b && !b.down && p.y < 0.5) { dx = p.x - b.x; dz = p.z - b.z; d = Math.hypot(dx, dz) || 0.01; min = BALL.r + R * 0.8; if (d < min) { p.x += dx / d * (min - d) * 0.35; p.z += dz / d * (min - d) * 0.35; } }
    p.z = clamp(p.z, 0, DEEP); if (S.kind === 'seesaw') { narrow(p); aboard(S, p); } smile(S, p); w = slot(S, i);
    // on a stool, or up on somebody: this phone's guess is good for a third of a second, then it is what the runner says
    if (S.kind === 'cake') p.load = w & 1; else if (S.kind === 'stools') {
      // after a dodge you are back on your stool here a moment before the runner says so (p.home), unless it says you were knocked off
      if (p.duck && p.vy < 0 && p.y < 1 && S.props.some(function (b) { return gap(p, b) < 0.62; })) { p.air = false; p.vy = p.duck = 0; p.home = 0.6; p.push = -GRIP; } else p.home = p.air || p.down > 0 || p.flat > 0 ? 0 : Math.max(0, (p.home || 0) - DT);
      // stolen in the middle of a hop: you are down on it now, or your own phone wouldn't let you dodge until the hop is over
      if (w && !p.was && p.air && !p.duck && S.props.some(function (b) { return gap(p, b) < 1.1; })) { p.air = false; p.vx = p.vy = p.vz = 0; }
      if (w && !p.was) { if (!p.home) { p.push = -GRIP; p.cd = Math.min(p.cd, 0.2); } p.home = 0; } p.was = w; p.sit = (w > 0 || p.home > 0) && !p.air && p.down <= 0 && p.flat <= 0 && !pushing(p); if (!p.sit) p.home = 0; p.g = 0; if (p.sit) S.props.forEach(function (b) { if (gap(p, b) < 0.7) sit(p, b); }); }
    else if (S.kind === 'pile') {
      for (k = 0; k < S.n; k++) if (k !== i) S.ps[k].on = -1; ride(S, p); p.load = S.ps.some(function (q) { return q !== p && !q.off && !q.air && slot(S, q.i) > w && q.y > p.y + 0.6 && Math.hypot(q.x - p.x, q.z - p.z) < 0.66; }) ? 1 : 0; p.lie = !p.air && p.on >= 0 !== w > 0 ? (p.lie || 0) + DT : 0; if (p.lie > 0.35) { p.lie = 0; if (!w) { p.on = -1; p.air = p.used = true; p.vy = 0; } else { b = null; min = 1.5; for (k = 0; k < S.n; k++) { q = S.ps[k]; d = Math.hypot(q.x - p.x, q.z - p.z); if (k !== i && !q.off && !q.air && slot(S, k) === w - 1 && d < min) { min = d; b = q; } } if (b) { p.on = b.i; p.x = p.ox = b.x; p.z = p.oz = b.z; p.y = b.y + head(b); } } }
    }
  }

  G.SQ = { WHO: WHO, culprit: culprit, culpritAt: culpritAt, puffAt: puffAt, lateOf: lateOf, puffAge: puffAge, nextPuff: nextPuff, dog: dog, fumed: fumed, company: company, since: since, MIRROR: MIRROR, cast: cast, likeness: likeness, HATS: HATS, spared: function (S) { return HATS.lock + guard(S); }, hatOn: hatOn, CAM: CAM, sight: sight, ready: ready, whose: whose, behind: behind, speed: speed, reel: reel, steer: steer, missed: missed, WED: WED, PANO: PANO, turnout: turnout, won: won, SEE: SEE, height: height, raised: raised, AH: AH, reach: reach, itchy: itchy, ahh: ahh, FANS: FANS, idol: idol, fanOf: fanOf, got: got, keen: keen, caught: caught, POND: POND, line: line, brings: brings, SCARF: SCARF, mate: mate, knot: knot, strung: strung, tripped: tripped, catcher: catcher, upright: upright, BALL: BALL, team: team, home: home, middle: middle, spoilt: spoilt, front: front, WIND: WIND, fan: fan, place: place, gust: gust, heel: heel, SEA: SEA, HZ: HZ, DT: DT, R: R, DEEP: DEEP, RISE: RISE, F: F, TALL: TALL, WIDE: WIDE, PEAR: PEAR, FACE: FACE, CUT: CUT, STAR: STAR, SEAT: SEAT, HEAD: HEAD, PIE: PIE, GONE: GONE, WALK: POND.walk, pieAt: pieAt, target: target, pied: pied, restock: restock, WAKE: WAKE, BITS: BITS, slot: slot, nap: nap, above: above, lands: lands, froze: froze, cakeLeft: cakeLeft, KINDS: KINDS, NAMES: NAMES, ORDERS: ORDERS, TWISTS: TWISTS, clamp: clamp, rng: rng, project: project, scaleAt: scaleAt, outline: outline, faceAt: faceAt, inBody: inBody, cutout: cutout, judge: judge, look: look, newRound: newRound, step: step, think: think, told: told, asks: asks, does: does, CHANGE: CHANGE, obeyed: obeyed, onStar: onStar, snap: snap, stats: stats, pack: pack, unpack: unpack, solo: solo };
  if (typeof module === 'object' && module.exports) module.exports = G.SQ;
})(typeof window === 'object' ? window : globalThis);
