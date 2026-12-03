/* Quizstream's quiz layer, loaded by Slipstream (../slipstream/index.html) only when it is opened with ?quiz=1
 * (see README: Quizstream). Slipstream hands this file a few of its own functions (G) and calls back:
 *   QUIZ.frame(dt)        every frame
 *   QUIZ.key(e)           every key press (true: the key was an answer, 1 to 4)
 *   QUIZ.results(pos, t)  when the results screen opens
 *   QUIZ.auto             true while a bot should drive the player's car (a question is on screen)
 *   QUIZ.car(c, m, dt)    every frame for every car in a race: draws the car's era and makes other people's cars ghosts
 * The questions, the player's name and the room come from the Quizstream page this game is framed in
 * (parent.QuizstreamHost); opened on its own, a few sample questions are used.
 *
 * The rules: a question appears every few seconds of racing. While it is up a bot drives the car, a little slower than
 * usual, so there is time to read. A right answer evolves the car one era (ERAS below: a 1950s racer, today's car, then
 * three future cars ending with a rocket-powered flying car)
 * (quiz mode has no boost, so the era is the only extra speed); a wrong answer or running out of time takes it back one era and shows the right answer. The era
 * is the car's `qe`; `qv` and `qa` are that era's top speed and acceleration as a share of today's (over 1 for the
 * future cars), which Slipstream's
 * physics multiplies in. Everyone starts each race in the 1950s car. Questions answered wrong come back sooner.
 *
 * Quiz races have no bots, and other people's cars are ghosts: Slipstream skips car-to-car contact, and this file
 * draws them see-through. Each car's era travels with its position (Slipstream packs it into spare bits), so everyone
 * sees everyone else's car as it is. The shapes are built here from Slipstream's own helpers the first time they are
 * needed; today's car is Slipstream's own model.
 */
window.SlipstreamQuiz = function (G) {
  'use strict';
  var $ = G.$;
  // y: the short name (the HUD tag, the board), n: what the messages call it,
  // v: top speed and a: acceleration, each as a share of today's car
  var ERAS = [
    { y: '1950s', n: 'the 1950s front-engine racer', v: .58, a: .50 },
    { y: '1960s', n: 'the 1960s rear-engine cigar', v: .65, a: .58 },
    { y: '1970s', n: 'the 1970s wedge with wings', v: .72, a: .67 },
    { y: '1980s', n: 'the 1980s turbo car', v: .79, a: .76 },
    { y: '1990s', n: 'the 1990s V10 car', v: .86, a: .85 },
    { y: '2000s', n: 'the 2000s winglet car', v: .93, a: .93 },
    { y: 'Today', n: 'today’s F1 car', v: 1, a: 1 },
    { y: '2040s', n: 'the 2040s electric streamliner', v: 1.07, a: 1.12 },
    { y: '2070s', n: 'the 2070s hover racer', v: 1.15, a: 1.25 },
    { y: 'Rocket', n: 'the rocket-powered flying car', v: 1.24, a: 1.4 }
  ];
  var MAX = ERAS.length - 1, TODAY = 6;
  var HOST = null;
  try { if (parent !== window && parent.QuizstreamHost) HOST = parent.QuizstreamHost; } catch (e) {}
  var SAMPLE = { title: 'Sample questions', secs: 20, q: [
    { q: 'Which word is a noun?', a: ['river', 'quickly', 'bright', 'under'] },
    { q: 'Which sentence uses "their" correctly?', a: ['They forgot their coats.', 'Their going to be late.', 'The coats are over their.', 'Their is no time left.'] },
    { q: 'What is a synonym for "happy"?', a: ['joyful', 'weary', 'timid', 'stern'] },
    { q: 'A comparison that uses "like" or "as" is called a…', a: ['simile', 'metaphor', 'hyperbole', 'pun'] },
    { q: 'Which word is an adverb?', a: ['slowly', 'slow', 'slowness', 'slowed'] }
  ] };
  var SET = (HOST && HOST.set && HOST.set.q && HOST.set.q.length) ? HOST.set : SAMPLE;
  var SECS = Math.max(8, Math.min(60, +SET.secs || 20)), GAP = 9, FIRST = 5;

  // ---------- look ----------
  var css = document.createElement('style');
  css.textContent =
    '#qzCard{position:absolute;left:50%;top:58px;transform:translateX(-50%);width:min(560px,calc(100% - 28px));z-index:6;pointer-events:auto;' +
      'background:var(--panel-2);border:1px solid var(--line);border-radius:16px;padding:12px 14px 14px;box-shadow:0 20px 60px rgba(0,0,0,.55);font-family:var(--f)}' +
    '#qzCard[hidden],#qzShade[hidden]{display:none}' +
    '#qzShade{position:absolute;inset:0;z-index:5;background:rgba(5,7,11,.74);display:none}' +
    '#qzTop{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:900;letter-spacing:.1em;color:var(--ink-2)}' +
    '#qzTop b{color:#1b1500;background:var(--yellow);border-radius:4px;padding:1px 6px}' +
    '#qzTop span{margin-left:auto;font-variant-numeric:tabular-nums}' +
    '#qzBar{height:5px;border-radius:3px;background:rgba(255,255,255,.12);margin:8px 0 10px;overflow:hidden}' +
    '#qzBar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#3fd2ff,#2fd36b);transform-origin:0 50%}' +
    '#qzQ{font-size:19px;font-weight:700;line-height:1.25;margin:0 0 10px;overflow-wrap:anywhere}' +
    '#qzA{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
    '#qzA button{display:flex;align-items:center;gap:9px;text-align:left;min-height:46px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);' +
      'background:rgba(255,255,255,.07);font-weight:600;font-size:15px;line-height:1.2;cursor:pointer;overflow-wrap:anywhere;touch-action:manipulation}' +
    '#qzA button:hover{background:rgba(255,255,255,.15)}' +
    '#qzA button kbd{flex:none;width:22px;height:22px;border-radius:6px;background:rgba(255,255,255,.14);display:grid;place-items:center;font:900 12px var(--f)}' +
    '#qzA button.ok{background:rgba(47,211,107,.28);border-color:var(--green)}' +
    '#qzA button.no{background:rgba(255,42,54,.25);border-color:var(--red)}' +
    '#qzA button:disabled{opacity:1;cursor:default}' +
    '#qzA button.dim{opacity:.45}' +
    '#qzMsg{margin:10px 0 0;font-size:14px;font-weight:700;min-height:18px}' +
    '#qzMsg.ok{color:#8df0b4}#qzMsg.no{color:#ffb3b8}' +
    '#qzTag{background:rgba(255,255,255,.1);white-space:nowrap}#qzTag.on{background:var(--purple);color:#fff}' +
    '#qzNote{margin:0 0 12px;padding:8px 10px;border-radius:10px;background:rgba(176,107,255,.16);border:1px solid rgba(176,107,255,.45);font-size:13px;line-height:1.35}' +
    '.qzExit{margin-left:auto}' +
    '#qzRes{margin:6px 0 0;font-weight:700;color:var(--yellow)}' +
    /* small windows and touch screens: the card becomes a dialog over a dimmed race, so it never sits on the HUD or the touch controls */
    'body.touch #qzShade,body.qz-small #qzShade{display:block}' +
    'body.touch #qzCard,body.qz-small #qzCard{top:50%;transform:translate(-50%,-50%);max-height:calc(100% - 16px);overflow:auto}' +
    '@media (max-height:430px){#qzCard{padding:8px 12px 10px}#qzQ{font-size:16px;margin-bottom:7px}#qzA button{min-height:40px;font-size:14px;padding:6px 9px}#qzBar{margin:6px 0 7px}#qzMsg{margin-top:6px}}' +
    '@media (max-width:480px){#qzA{grid-template-columns:1fr}}';
  document.head.appendChild(css);

  var stage = $('hud').parentNode;
  var shade = document.createElement('div'); shade.id = 'qzShade'; shade.hidden = true;
  var card = document.createElement('div'); card.id = 'qzCard'; card.hidden = true;
  card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Question'); card.setAttribute('data-noi18n', '');
  card.innerHTML = '<div id="qzTop"><b>QUESTION</b><em style="font-style:normal">AUTOPILOT ON</em><span id="qzLeft"></span></div>' +
    '<div id="qzBar"><i></i></div><p id="qzQ"></p><div id="qzA"></div><p id="qzMsg"></p>';
  stage.appendChild(shade); stage.appendChild(card);
  var tag = document.createElement('span'); tag.className = 'tag'; tag.id = 'qzTag'; tag.textContent = 'CAR ' + ERAS[0].y.toUpperCase();
  $('tags').appendChild(tag);
  function small() { document.body.classList.toggle('qz-small', innerWidth < 980 || innerHeight < 560); }
  addEventListener('resize', small); small();

  // ---------- the menu, pause and results screens ----------
  var note = document.createElement('p'); note.id = 'qzNote'; note.setAttribute('data-noi18n', '');
  note.innerHTML = '<b>Quizstream</b> · ' + G.esc(SET.title || 'Question set') + ' · ' + SET.q.length + ' question' + (SET.q.length === 1 ? '' : 's') +
    '<br>Answer during the race: every right answer evolves your car, from a 1950s racer through today’s car to a rocket-powered flying car, and each new car is faster. ' +
    'No bots: the other cars are ghosts you can drive through. Quiz races don’t count for the leaderboards.';
  var kick = $('menu').querySelector('.kick'); kick.parentNode.insertBefore(note, kick.nextSibling);
  function exitBtn(row) {
    if (!HOST || !HOST.exit || !row) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ghost qzExit'; b.textContent = '← Class board';
    b.setAttribute('data-noi18n', '');
    b.onclick = function () { try { G.toMenu(); } catch (e) {} HOST.exit(); };
    row.appendChild(b);
  }
  exitBtn($('resume').parentNode); exitBtn($('toMenu').parentNode); exitBtn($('joinRoom').parentNode); exitBtn($('lbLeave').parentNode);
  var res = document.createElement('p'); res.id = 'qzRes'; res.setAttribute('data-noi18n', '');
  $('resSub').parentNode.appendChild(res);

  // ---------- questions ----------
  // The order is shuffled once and walked round; a question answered wrong is put back four places ahead.
  var queue = [];
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function refill() { queue = shuffle(SET.q.map(function (_, i) { return i; })); }
  function next() { if (!queue.length) refill(); return queue.shift(); }

  var api = { auto: false }, cur = null, lvl = 0, best = 0, wait = FIRST, left = 0, show = 0, asking = null;
  var race = { ok: 0, no: 0 }, tot = { ok: 0, no: 0, rc: 0, bp: 0, lv: 0 };

  function send(extra) {
    if (!HOST || !HOST.progress) return;
    var o = { ok: tot.ok, no: tot.no, rc: tot.rc, bp: tot.bp, lv: tot.lv };
    if (extra) for (var k in extra) o[k] = extra[k];
    try { HOST.progress(o); } catch (e) {}
  }
  function setLevel(n) {
    lvl = Math.max(0, Math.min(MAX, n));
    if (lvl > best) best = lvl;
    if (lvl > tot.lv) tot.lv = lvl;
    tag.textContent = 'CAR ' + ERAS[lvl].y.toUpperCase(); tag.classList.toggle('on', lvl > 0);
  }
  function open(on) {
    card.hidden = !on; shade.hidden = !on;
    $('touch').style.visibility = on ? 'hidden' : '';
  }
  function ask() {
    var qi = next(), q = SET.q[qi];
    var opts = shuffle(q.a.slice(0, 4).map(function (t, i) { return { t: t, right: i === 0 }; }));
    asking = { qi: qi, opts: opts };
    left = SECS; api.auto = true;
    $('qzQ').textContent = q.q;
    var box = $('qzA'); box.innerHTML = '';
    opts.forEach(function (o, i) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-no-ad-refresh', '');
      var k = document.createElement('kbd'); k.textContent = i + 1;
      var s = document.createElement('span'); s.textContent = o.t;
      b.appendChild(k); b.appendChild(s);
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); answer(i); });
      b.addEventListener('click', function () { answer(i); });   // keyboard and screen readers
      box.appendChild(b);
    });
    $('qzMsg').textContent = ''; $('qzMsg').className = '';
    card.querySelector('em').textContent = 'AUTOPILOT ON';
    open(true);
  }
  // i: the button picked, or -1 when the time ran out
  function answer(i) {
    if (!asking || asking.done) return;
    asking.done = true;
    var right = i >= 0 && asking.opts[i].right, btns = $('qzA').children, me = cur && cur.me;
    for (var b = 0; b < btns.length; b++) {
      btns[b].disabled = true;
      if (asking.opts[b].right) btns[b].classList.add('ok');
      else if (b === i) btns[b].classList.add('no');
      else btns[b].classList.add('dim');
    }
    var msg = $('qzMsg');
    if (right) {
      var was = lvl;
      race.ok++; tot.ok++; setLevel(lvl + 1);
      msg.textContent = was >= MAX ? 'Correct! You already have ' + ERAS[MAX].n + ', the fastest.' :
        'Correct! Your car evolves: ' + ERAS[lvl].n + (lvl >= MAX ? ', the fastest.' : '.');
      if (lvl > was) G.banner('<b>' + (lvl >= MAX ? 'ROCKET CAR' : lvl === TODAY ? 'TODAY’S CAR' : ERAS[lvl].y) + '</b> · your car evolved', 2200);
      msg.className = 'ok';
      G.beep(880, .12, .18); setTimeout(function () { G.beep(1320, .2, .18); }, 110);
      show = 1.1;
    } else {
      var had = lvl;
      race.no++; tot.no++; setLevel(lvl - 1);
      queue.splice(Math.min(4, queue.length), 0, asking.qi);
      msg.textContent = (i < 0 ? 'Out of time. ' : 'Not quite. ') + 'The answer is shown in green.' + (lvl < had ? ' Back to ' + ERAS[lvl].n + '.' : '');
      msg.className = 'no';
      G.beep(180, .25, .18);
      show = 3;
    }
    send();
  }
  function close() { asking = null; api.auto = false; open(false); }

  api.key = function (e) {
    if (!asking || asking.done || card.hidden || e.repeat) return false;
    var m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
    if (!m || +m[1] > asking.opts.length) return false;
    e.preventDefault(); answer(+m[1] - 1);
    return true;
  };

  api.frame = function (dt) {
    var R = G.race, me = R && !R.attract ? R.me : null;
    tag.hidden = !me;
    if (!me || G.state !== 'race') { if (asking) close(); return; }
    if (R !== cur) {   // a new race: everyone starts in the 1950s car
      cur = R; race = { ok: 0, no: 0 }; best = 0; wait = FIRST; show = 0; if (asking) close(); setLevel(0); res.textContent = '';
    }
    me.qe = lvl; me.qv = ERAS[lvl].v; me.qa = ERAS[lvl].a;
    if (me.fin) { if (asking) close(); return; }
    if (G.paused || G.raceT() < 0) return;
    if (asking) {
      if (!asking.done) {
        left -= dt;
        card.querySelector('#qzBar i').style.transform = 'scaleX(' + Math.max(0, left / SECS).toFixed(3) + ')';
        $('qzLeft').textContent = Math.max(0, Math.ceil(left)) + ' s';
        if (left <= 0) answer(-1);
      } else {
        show -= dt;
        if (show <= 0) { close(); wait = GAP; }
      }
    } else {
      wait -= dt;
      if (wait <= 0) ask();
    }
    // a bot that gets the car stuck while it has the wheel is put back on the track, as Slipstream does for its own bots
    if (api.auto && me.stuck > 2.5) { me.stuck = 0; G.resetCar(me); }
    // a gentler pace while the bot has the wheel
    me.vcap = api.auto ? .86 : 0;
  };

  api.results = function (pos, time) {
    if (asking) close();
    var n = race.ok + race.no;
    res.textContent = n ? 'Questions: ' + race.ok + ' of ' + n + ' right · best car: ' + ERAS[best].n : 'No questions answered this race.';
    if (cur && !cur.counted && pos) {
      cur.counted = true; tot.rc++;
      if (!tot.bp || pos < tot.bp) tot.bp = pos;
      send({ pos: pos, time: time });
    }
  };

  // ---------- the cars: one shape per era, and ghosts ----------
  // Parts are [geometry, matrix or null, colour slot] like Slipstream's own car (CAR_GEO): slot 0 and 4 the team colour,
  // 1 the team's second colour, 2 carbon, 3 the camera pod's colour. x runs nose (+) to tail (-), y up, z across.
  // Each era also says where its wheels sit and how big they are (f, r: [x, z, radius, width]), where the helmet is, and
  // where the tail ends (for the rain light and the boost flame).
  var T3 = G.THREE, shapes = null, geo = {};
  function buildShapes() {
    var B = function (w, h, d) { return new T3.BoxGeometry(w, h, d); }, T = G.taperGeo, M = G.M4, S = [-1, 1];
    function wheel(r, w, rr) {
      var ty = new T3.CylinderGeometry(r, r, w, 16); ty.rotateX(Math.PI / 2);
      var rim = new T3.CylinderGeometry(rr, rr, w + .02, 10); rim.rotateX(Math.PI / 2);
      return G.mergeParts([[ty, null, 0], [rim, null, 1], [B(rr * 1.7, .05, w + .03), null, 2], [B(.05, rr * 1.7, w + .03), null, 2]]);
    }
    var E = [];
    // 0, the 1950s: engine in front, the driver sitting upright behind it, tall thin tyres, no wings
    (function () {
      var L = [
        [T(2.45, [.42, .62, .14], 2.2, [.32, .76, .3]), null, 1], [T(2.2, [.32, .76, .3], 1.1, [.26, .95, .42]), null, 4],
        [T(1.1, [.26, .95, .42], -.5, [.26, 1.0, .46]), null, 4], [T(-.5, [.26, 1.0, .46], -1.4, [.26, .9, .44]), null, 4],
        [T(-1.4, [.26, .9, .44], -2.45, [.4, .68, .16]), null, 4],
        [B(.05, .16, .24), M(2.47, .52, 0), 2], [B(.9, .04, .52), M(-.85, 1.0, 0), 2], [B(.05, .2, .6), M(-.38, 1.1, 0, 0, 0, -.35), 1],
        [B(2.5, .08, .08), M(-.3, .5, .5), 2], [B(.5, .1, .1), M(-1.75, .5, .5), 2],
        [B(.07, .07, 1.5), M(1.55, .44, 0), 2], [B(.07, .07, 1.5), M(-1.6, .46, 0), 2],
        [B(.5, .03, .5), M(.6, .985, 0), 1]
      ];
      E.push({ list: L, f: [1.55, .82, .43, .2], r: [-1.6, .82, .45, .24], rim: .3, hel: [-.85, 1.17], tail: [-2.45, .55], light: false });
    })();
    // 1, the 1960s: the engine moves behind the driver; a slim, low cigar with the driver lying back
    (function () {
      var L = [
        [T(2.75, [.3, .46, .13], 1.6, [.22, .6, .3]), null, 4], [T(1.6, [.22, .6, .3], -.5, [.22, .66, .37]), null, 4],
        [T(-.5, [.22, .74, .33], -2.0, [.3, .56, .2]), null, 4],
        [B(.05, .12, .2), M(2.77, .38, 0), 2], [B(.8, .03, .44), M(.05, .655, 0), 2], [B(.05, .2, .56), M(.5, .73, 0, 0, 0, -.6), 1],
        [B(.07, .34, .4), M(-.52, .86, 0), 2], [B(.55, .3, .36), M(-2.2, .42, 0), 2],
        [B(.07, .06, 1.5), M(1.8, .4, 0), 2], [B(.07, .06, 1.5), M(-1.8, .42, 0), 2],
        [T(2.74, [.462, .478, .05], 1.6, [.602, .618, .08]), null, 1], [T(1.6, [.602, .618, .08], .5, [.632, .648, .08]), null, 1]
      ];
      S.forEach(function (s) { L.push([B(1.0, .07, .07), M(-2.3, .66, s * .12), 2]); });
      E.push({ list: L, f: [1.8, .78, .34, .24], r: [-1.8, .8, .37, .34], rim: .2, hel: [-.12, .8], tail: [-2.8, .6], light: false });
    })();
    // 2, the 1970s: a wedge nose, a tall airbox over the driver, the first wings and huge rear tyres
    (function () {
      var L = [
        [T(2.8, [.15, .22, .46], 1.2, [.15, .54, .5]), null, 4], [T(1.2, [.15, .54, .5], -.4, [.15, .62, .5]), null, 4],
        [T(-.4, [.2, .62, .3], -2.1, [.26, .5, .2]), null, 2],
        [T(-.15, [.62, 1.4, .17], -1.1, [.6, 1.18, .11]), null, 0], [B(.04, .24, .22), M(-.14, 1.24, 0), 2],
        [B(.75, .03, .4), M(.25, .625, 0), 2],
        [B(.45, .05, 1.5), M(2.85, .2, 0), 1], [B(.6, .06, 1.5), M(-2.65, 1.02, 0), 1], [B(.08, .5, .08), M(-2.5, .74, 0), 2],
        [B(.07, .06, 1.5), M(1.85, .36, 0), 2], [B(.07, .06, 1.4), M(-1.85, .42, 0), 2]
      ];
      S.forEach(function (s) {
        L.push([B(1.7, .36, .4), M(-.35, .34, s * .74), 1], [B(.04, .3, .34), M(.52, .34, s * .74), 2],
          [B(.45, .14, .04), M(2.85, .24, s * .76), 0], [B(.75, .42, .04), M(-2.65, .9, s * .76), 0]);
      });
      E.push({ list: L, f: [1.85, .8, .32, .3], r: [-1.85, .74, .41, .56], rim: .18, hel: [.2, .78], tail: [-2.95, .5], light: false });
    })();
    // 3, the 1980s: turbo power in a low, flat car with long sidepods and a big two-deck rear wing
    (function () {
      var L = [
        [T(2.95, [.14, .25, .12], 1.3, [.14, .47, .3]), null, 4], [T(1.3, [.14, .47, .3], .2, [.14, .6, .36]), null, 4],
        [T(.2, [.14, .72, .36], -2.25, [.2, .42, .2]), null, 4], [B(.22, .18, .22), M(-.1, .8, 0), 0],
        [B(.7, .03, .4), M(.6, .61, 0), 2],
        [B(.5, .05, 1.95), M(2.75, .16, 0), 1], [B(.5, .07, 1.5), M(-2.6, .97, 0), 1], [B(.4, .05, 1.5), M(-2.55, .7, 0), 1],
        [B(4.5, .06, 1.4), M(-.1, .11, 0), 2], [B(.5, .28, .34), M(-2.45, .32, 0), 2],
        [T(2.94, [.252, .268, .04], 1.3, [.472, .488, .1]), null, 1]
      ];
      S.forEach(function (s) {
        L.push([T(1.05, [.14, .42, .3, s * .66], -1.95, [.16, .4, .2, s * .58]), null, 1], [B(.04, .24, .5), M(1.07, .28, s * .66), 2],
          [B(.6, .22, .04), M(2.75, .22, s * .98), 0], [B(.8, .62, .04), M(-2.6, .76, s * .76), 0],
          [B(.85, .05, .07), M(1.8, .36, s * .45, 0, s * .35), 2]);
      });
      E.push({ list: L, f: [1.85, .82, .33, .34], r: [-1.75, .78, .37, .5], rim: .2, hel: [.6, .72], tail: [-2.95, .5], light: true });
    })();
    // 4, the 1990s: the nose starts to lift, the engine cover rises into an airbox, and the wings get narrower
    (function () {
      var L = [
        [T(3.05, [.28, .38, .1], 1.4, [.2, .6, .3]), null, 4], [T(1.4, [.2, .6, .3], .5, [.18, .7, .4]), null, 4],
        [T(.5, [.18, .74, .42], -.4, [.18, .76, .42]), null, 4], [T(-.4, [.18, 1.0, .36], -2.35, [.28, .5, .12]), null, 4],
        [B(.38, .34, .3), M(-.22, 1.0, 0), 0], [B(.04, .2, .2), M(-.02, 1.02, 0), 2], [B(.8, .03, .42), M(.2, .735, 0), 2],
        [B(.5, .05, 1.9), M(2.9, .17, 0), 1], [B(.28, .05, 1.8), M(2.8, .27, 0, 0, 0, .25), 1],
        [B(.45, .08, 1.3), M(-2.55, 1.0, 0), 1], [B(.32, .05, 1.3), M(-2.5, .8, 0), 1],
        [B(4.7, .07, 1.5), M(-.05, .13, 0), 2], [B(.8, .28, 1.2), M(-2.3, .3, 0), 2],
        [T(3.04, [.382, .398, .04], 1.4, [.602, .618, .09]), null, 1]
      ];
      S.forEach(function (s) {
        L.push([T(.6, [.18, .64, .27, s * .67], -1.9, [.2, .42, .15, s * .44]), null, 4], [T(.55, [.645, .675, .2, s * .67], -.9, [.52, .55, .14, s * .54]), null, 1],
          [B(.04, .36, .44), M(.615, .43, s * .67), 2], [B(.6, .26, .04), M(2.9, .23, s * .95), 2], [B(.75, .64, .05), M(-2.55, .8, s * .66), 0],
          [B(.12, .16, .04), M(2.9, .28, s * .12), 2], [B(.9, .05, .08), M(1.75, .38, s * .45, 0, s * .35), 2], [B(.8, .05, .08), M(-1.7, .42, s * .4, 0, -s * .3), 2]);
      });
      E.push({ list: L, f: [1.85, .86, .34, .36], r: [-1.72, .84, .37, .46], rim: .2, hel: [.12, .82], tail: [-2.95, .52], light: true });
    })();
    // 5, the 2000s: a high nose over a low front wing, winglets and chimneys everywhere, a tall narrow rear wing
    (function () {
      var L = [
        [T(3.08, [.36, .46, .09], 1.4, [.26, .62, .3]), null, 4], [T(1.4, [.2, .62, .32], .5, [.18, .7, .42]), null, 4],
        [T(.5, [.18, .74, .44], -.5, [.18, .76, .44]), null, 4], [T(-.5, [.18, .98, .38], -2.4, [.3, .5, .1]), null, 4],
        [B(.4, .36, .32), M(-.25, 1.04, 0), 0], [B(.04, .22, .22), M(-.04, 1.06, 0), 2], [T(-.45, [.9, 1.2, .14], -1.5, [.8, .86, .04]), null, 0],
        [B(.8, .03, .42), M(.18, .735, 0), 2],
        [B(.5, .05, 1.45), M(2.95, .14, 0), 1], [B(.3, .05, 1.4), M(2.85, .24, 0, 0, 0, .3), 1],
        [B(.42, .08, 1.02), M(-2.55, 1.1, 0), 1], [B(.3, .05, 1.02), M(-2.5, .92, 0), 1], [B(.4, .05, 1.0), M(-2.5, .48, 0), 2],
        [B(4.7, .07, 1.5), M(-.05, .13, 0), 2], [B(.9, .3, 1.2), M(-2.3, .3, 0), 2],
        [T(3.06, [.462, .478, .04], 1.4, [.622, .638, .09]), null, 1]
      ];
      S.forEach(function (s) {
        L.push([T(.55, [.2, .68, .27, s * .68], -1.95, [.22, .42, .15, s * .42]), null, 4], [T(.5, [.685, .715, .2, s * .68], -.9, [.535, .565, .14, s * .53]), null, 1],
          [B(.04, .36, .44), M(.565, .45, s * .68), 2], [B(.6, .3, .04), M(2.95, .2, s * .73), 2], [B(.75, .82, .05), M(-2.55, .86, s * .53), 0],
          [B(.1, .28, .04), M(2.95, .3, s * .1), 2], [B(.3, .04, .36), M(-1.0, .82, s * .6), 1], [B(.2, .3, .06), M(-.55, .84, s * .74), 0],
          [B(.7, .34, .04), M(.95, .32, s * .56, 0, s * .12), 2], [B(.09, .1, .2), M(.72, .8, s * .52), 0],
          [B(.9, .05, .08), M(1.75, .38, s * .45, 0, s * .35), 2], [B(.8, .05, .08), M(-1.7, .42, s * .4, 0, -s * .3), 2]);
      });
      E.push({ list: L, f: [1.85, .84, .33, .34], r: [-1.72, .82, .33, .4], rim: .2, hel: [.12, .83], tail: [-2.95, .55], light: true });
    })();
    E.push(null);   // 6, today: Slipstream's own car (NOW below)
    var Cyl = function (r0, r1, len, x, y, z) { var g = new T3.CylinderGeometry(r1, r0, len, 14); g.rotateZ(Math.PI / 2); g.translate(x, y, z); return g; };
    // 7, the 2040s: an electric streamliner with a closed canopy, the wheels inside pods, a shark fin and light strips
    (function () {
      var L = [
        [T(3.25, [.14, .3, .22], 1.6, [.12, .55, .5]), null, 4], [T(1.6, [.12, .55, .5], -1.2, [.12, .62, .55]), null, 4],
        [T(-1.2, [.12, .62, .55], -3.0, [.18, .5, .42]), null, 4],
        [T(1.35, [.55, .6, .2], .1, [.55, .96, .36]), null, 2], [T(.1, [.55, .96, .36], -1.1, [.6, .8, .28]), null, 2],
        [T(-.5, [.6, .9, .03], -2.85, [.5, 1.36, .03]), null, 0], [B(.4, .05, 1.9), M(-2.75, 1.3, 0), 1],
        [B(5.8, .05, 1.3), M(.1, .1, 0), 2], [B(.05, .06, 1.0), M(-3.0, .44, 0), 3], [B(.05, .04, .8), M(3.26, .24, 0), 3]
      ];
      S.forEach(function (s) {
        L.push([T(2.45, [.12, .5, .2, s * .88], 1.25, [.12, .64, .23, s * .88]), null, 0], [T(-1.2, [.12, .66, .24, s * .88], -2.45, [.12, .5, .2, s * .88]), null, 0],
          [B(.5, .06, .5), M(1.85, .36, s * .6), 2], [B(.5, .06, .5), M(-1.8, .38, s * .6), 2], [B(1.4, .03, .03), M(-.2, .56, s * .54), 3]);
      });
      E.push({ list: L, f: [1.85, .88, .32, .26], r: [-1.8, .88, .34, .3], rim: .2, hel: [.15, .78], tail: [-3.05, .45], light: true });
    })();
    // 8, the 2070s: a hover racer, no wheels, floating on four glowing pods
    (function () {
      var L = [
        [T(3.3, [.25, .32, .08], 1.4, [.18, .6, .55]), null, 4], [T(1.4, [.18, .6, .55], -1.6, [.18, .66, .62]), null, 4],
        [T(-1.6, [.18, .66, .62], -3.0, [.25, .5, .35]), null, 4],
        [T(1.6, [.58, .62, .15], .2, [.6, .98, .32]), null, 2], [T(.2, [.6, .98, .32], -1.2, [.62, .7, .25]), null, 2],
        [B(.05, .08, 1.1), M(-3.02, .44, 0), 3]
      ];
      S.forEach(function (s) {
        L.push([T(1.0, [.3, .38, .1, s * .75], -2.2, [.3, .36, .12, s * 1.25]), null, 1],
          [T(-1.6, [.62, .75, .03, s * .35], -2.9, [.55, 1.2, .03, s * .45]), null, 0]);
        [1.9, -1.8].forEach(function (x) {
          L.push([B(1.0, .22, .42), M(x, .2, s * 1.05), 0], [B(.86, .05, .34), M(x, .07, s * 1.05), 3], [B(.3, .06, .5), M(x, .3, s * .75), 2]);
        });
      });
      E.push({ list: L, hover: true, lift: .55, hel: [.35, .82], tail: [-3.05, .42], light: true });
    })();
    // 9, the rocket-powered flying car: swept wings, three rocket engines, flying above the track
    (function () {
      var L = [
        [T(3.6, [.35, .45, .06], 1.8, [.15, .7, .45]), null, 4], [T(1.8, [.15, .7, .45], -1.8, [.15, .75, .5]), null, 4],
        [T(-1.8, [.15, .75, .5], -2.8, [.2, .68, .42]), null, 4],
        [T(2.0, [.65, .7, .15], .6, [.68, 1.08, .3]), null, 2], [T(.6, [.68, 1.08, .3], -.6, [.7, .8, .25]), null, 2],
        [T(-1.5, [.75, .85, .03], -2.8, [.7, 1.6, .03]), null, 0], [B(1.2, .02, .14), M(2.6, .47, 0), 3],
        [Cyl(.28, .2, .5, -3.0, .45, 0), null, 2]
      ];
      S.forEach(function (s) {
        L.push([T(.6, [.38, .46, .4, s * .85], -1.8, [.38, .44, .9, s * 1.35]), null, 1], [B(.9, .55, .04), M(-1.55, .65, s * 2.22), 0],
          [B(.4, .04, .5), M(2.4, .42, s * .55), 1],
          [Cyl(.22, .24, 1.8, -1.95, .55, s * .6), null, 2], [Cyl(.32, .22, .4, -3.0, .55, s * .6), null, 3]);
      });
      E.push({ list: L, hover: true, lift: 2.3, rocket: true, hel: [.9, .86], tail: [-3.2, .45], light: true });
    })();
    return E.map(function (e) {
      if (!e) return null;
      return { body: G.mergeParts(e.list), wf: e.f && wheel(e.f[2], e.f[3], e.rim), wr: e.r && wheel(e.r[2], e.r[3], e.rim), f: e.f, r: e.r,
        hel: e.hel, tail: e.tail, light: e.light, hover: !!e.hover, lift: e.lift || 0, rocket: !!e.rocket };
    });
  }
  function bodyOf(e, team, odd) {
    var k = 'b' + e + '_' + team + '_' + odd, t = G.TEAMS[team];
    return geo[k] || (geo[k] = G.paintGeo(shapes[e].body, [G.paintCol(t.c), G.paintCol(t.c2), G.CARBON, G.POD[odd], G.paintCol(t.c)]));
  }
  function wheelOf(e, front) {
    var k = 'w' + e + '_' + front;
    return geo[k] || (geo[k] = G.paintGeo(front ? shapes[e].wf : shapes[e].wr, G.WHEEL_COLS));
  }
  // today's car is Slipstream's own: these are where makeCarMesh puts its parts
  var NOW = { f: [1.85, .88, .36], r: [-1.72, .86, .38], hel: [.12, .83], tail: [-2.95, .55], lift: 0 };
  function dress(c, m, e) {
    var odd = c.seat & 1, now = e === TODAY, sh = now ? NOW : (shapes || (shapes = buildShapes()))[e];
    m.body.geometry = now ? G.bodyGeo(c.team, odd) : bodyOf(e, c.team, odd);
    for (var i = 0; i < 4; i++) {
      m.wheels[i].visible = !sh.hover;
      if (sh.hover) continue;
      var front = i < 2, w = front ? sh.f : sh.r;
      m.wheels[i].geometry = now ? G.wheelGeo(front ? 1 : 0, odd) : wheelOf(e, front ? 1 : 0);
      m.allPiv[i].position.set(w[0], w[2], (i % 2 ? -1 : 1) * w[1]);
    }
    m.qzShape = sh;
    if (!sh.lift) { m.g.position.y = 0; m.sh.position.y = .04; }
    m.hel.position.set(sh.hel[0], sh.hel[1], 0);
    m.flap.visible = now;                                   // only today's car has a DRS flap to open
    m.light.visible = now || !!sh.light; m.light.position.set(sh.tail[0], sh.tail[1], 0);
    m.flame.position.set(sh.tail[0] - .03, sh.tail[1] - .05, 0);
  }
  var ghostMat = null;
  function ghost(m) {
    if (!ghostMat) {
      var mk = function (src, o) { var x = src.clone(); x.transparent = true; x.opacity = o; x.depthWrite = false; x.shared = true; return x; };
      ghostMat = { paint: mk(G.MAT.paint, .38), wheel: mk(G.MAT.wheel, .38), hel: mk(G.helmetMat('#ffffff'), .5) };
    }
    m.body.material = ghostMat.paint; m.hel.material = ghostMat.hel;
    for (var i = 0; i < 4; i++) m.wheels[i].material = ghostMat.wheel;
    if (m.flap.children[0]) m.flap.children[0].material = ghostMat.paint;
    m.sh.visible = false;
  }
  api.car = function (c, m, dt) {
    var R = G.race, mine = !!(R && R.me === c);
    var e = Math.max(0, Math.min(MAX, (mine ? lvl : c.qe) | 0));
    if (m.qzEra !== e) {
      dress(c, m, e);
      if (m.qzEra != null && e > m.qzEra) m.qzPop = 1;       // a little jump in size as the new car appears
      m.qzEra = e;
    }
    if (m.qzGhost == null) { m.qzGhost = !!(R && R.me && !mine); if (m.qzGhost) ghost(m); }
    if (m.qzPop > 0) { m.qzPop = Math.max(0, m.qzPop - dt * 2.2); m.g.scale.setScalar(1 + .28 * m.qzPop * m.qzPop); }
    // hover and flying cars: lift off smoothly, bob a little, keep the shadow on the ground; the rocket's flame is always lit
    var sh = m.qzShape || NOW, tgt = sh.lift || 0;
    m.qzLift = (m.qzLift || 0) + (tgt - (m.qzLift || 0)) * (1 - Math.exp(-dt * 3));
    if (m.qzLift > .005) {
      var bob = Math.sin(performance.now() / 380 + c.seat) * Math.min(.1, m.qzLift * .06);
      m.g.position.y = m.qzLift + bob; m.sh.position.y = .04 - m.g.position.y;
    } else { m.g.position.y = 0; m.sh.position.y = .04; }
    if (sh.rocket) { m.flame.visible = true; c.bvis = Math.max(c.bvis || 0, .55 + Math.min(.45, Math.abs(c.v) / 200)); }
  };
  api.eras = ERAS;

  // ---------- start: skip the menu ----------
  // The Quizstream page already asked for the name and how to race, so go straight to the grid.
  if (HOST) {
    try {
      if (HOST.name) { $('name').value = HOST.name; $('name').dispatchEvent(new Event('change')); }
      // Quizstream races are always in a room: no practice section in the menu (Leave or Menu leads back to rooms)
      var pr = $('practice'), sec = [pr.parentNode, $('lapsSeg').closest('.split'), $('trackSel')];
      var lab = $('trackSel').previousElementSibling; if (lab) { sec.push(lab); if (lab.previousElementSibling && lab.previousElementSibling.tagName === 'HR') sec.push(lab.previousElementSibling); }
      sec.forEach(function (el) { if (el) el.style.display = 'none'; });
      if (HOST.room) { $('room').value = HOST.room; G.joinPrivate(); }
      else G.practiceLobby();   // an older Quizstream page that still asks for a solo race
    } catch (e) { console.error(e); }
  }
  return api;
};
