/* Quizstream's quiz layer, loaded by Slipstream (../slipstream/index.html) only when it is opened with ?quiz=1
 * (see README: Quizstream). Slipstream hands this file a few of its own functions (G) and calls back:
 *   QUIZ.frame(dt)        every frame
 *   QUIZ.key(e)           every key press (true: the key was an answer, 1 to 4)
 *   QUIZ.results(pos, t)  when the results screen opens
 *   QUIZ.auto             true while a bot should drive the player's car (a question is on screen)
 * The questions, the player's name and the room come from the Quizstream page this game is framed in
 * (parent.QuizstreamHost); opened on its own, a few sample questions are used.
 *
 * The rules: a question appears every few seconds of racing. While it is up a bot drives the car, a little slower than
 * the pack, so there is time to read. A right answer raises the boost level by one (0 to 5) and refills the ERS; a wrong
 * answer or running out of time lowers it by one and shows the right answer. The boost level is the car's `qb`, which
 * Slipstream's physics turns into a faster, harder boost. Questions answered wrong come back sooner.
 */
window.SlipstreamQuiz = function (G) {
  'use strict';
  var $ = G.$, MAX = 5;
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
  var tag = document.createElement('span'); tag.className = 'tag'; tag.id = 'qzTag'; tag.textContent = 'QUIZ 0';
  $('tags').appendChild(tag);
  function small() { document.body.classList.toggle('qz-small', innerWidth < 980 || innerHeight < 560); }
  addEventListener('resize', small); small();

  // ---------- the menu, pause and results screens ----------
  var note = document.createElement('p'); note.id = 'qzNote'; note.setAttribute('data-noi18n', '');
  note.innerHTML = '<b>Quizstream</b> · ' + G.esc(SET.title || 'Question set') + ' · ' + SET.q.length + ' question' + (SET.q.length === 1 ? '' : 's') +
    '<br>Answer during the race: every right answer makes your boost stronger. Quiz races don’t count for the leaderboards.';
  var kick = $('menu').querySelector('.kick'); kick.parentNode.insertBefore(note, kick.nextSibling);
  function exitBtn(row) {
    if (!HOST || !HOST.exit || !row) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ghost qzExit'; b.textContent = '← Class board';
    b.setAttribute('data-noi18n', '');
    b.onclick = function () { try { G.toMenu(); } catch (e) {} HOST.exit(); };
    row.appendChild(b);
  }
  exitBtn($('resume').parentNode); exitBtn($('toMenu').parentNode); exitBtn($('practice').parentNode); exitBtn($('lbLeave').parentNode);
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
    tag.textContent = 'QUIZ ' + lvl; tag.classList.toggle('on', lvl > 0);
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
      race.ok++; tot.ok++; setLevel(lvl + 1);
      asking.refill = true;   // the ERS is topped up as the wheel is handed back (close)
      msg.textContent = lvl >= MAX ? 'Correct! Boost level ' + lvl + ', the top level. ERS refilled.' : 'Correct! Boost level ' + lvl + '. ERS refilled.';
      msg.className = 'ok';
      G.beep(880, .12, .18); setTimeout(function () { G.beep(1320, .2, .18); }, 110);
      show = 1.1;
    } else {
      race.no++; tot.no++; setLevel(lvl - 1);
      queue.splice(Math.min(4, queue.length), 0, asking.qi);
      msg.textContent = (i < 0 ? 'Out of time. ' : 'Not quite. ') + 'The answer is shown in green. Boost level ' + lvl + '.';
      msg.className = 'no';
      G.beep(180, .25, .18);
      show = 3;
    }
    send();
  }
  function close() { if (asking && asking.refill && cur && cur.me) cur.me.ers = 1; asking = null; api.auto = false; open(false); }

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
    if (R !== cur) {   // a new race: everyone starts from boost level 0
      cur = R; race = { ok: 0, no: 0 }; best = 0; wait = FIRST; show = 0; if (asking) close(); setLevel(0); res.textContent = '';
    }
    if (me.fin) { if (asking) close(); me.qb = 0; return; }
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
    // the car: no quiz boost and a gentler pace while the bot has the wheel, the level's boost otherwise
    me.qb = api.auto ? 0 : lvl;
    me.vcap = api.auto ? .86 : 0;
  };

  api.results = function (pos, time) {
    if (asking) close();
    if (cur && cur.me) { cur.me.qb = 0; }
    var n = race.ok + race.no;
    res.textContent = n ? 'Questions: ' + race.ok + ' of ' + n + ' right · best boost level ' + best : 'No questions answered this race.';
    if (cur && !cur.counted && pos) {
      cur.counted = true; tot.rc++;
      if (!tot.bp || pos < tot.bp) tot.bp = pos;
      send({ pos: pos, time: time });
    }
  };

  // ---------- start: skip the menu ----------
  // The Quizstream page already asked for the name and how to race, so go straight to the grid.
  if (HOST) {
    try {
      if (HOST.name) { $('name').value = HOST.name; $('name').dispatchEvent(new Event('change')); }
      if (HOST.room) { $('room').value = HOST.room; G.joinPrivate(); }
      else G.practiceLobby();
    } catch (e) { console.error(e); }
  }
  return api;
};
