/* =====================================================================
   loadscreen.js: the loading screen for the Back Room's big games.
   Plain JavaScript, no dependencies, small on purpose: it has to be on screen before three.js arrives.
   Only for a game that makes people wait (about two seconds or more on a school laptop); a quick game is better without.

   Put both lines at the very start of <body>, after lang.js and the game's preview gate, before the game's scripts:
     <script src="../loadscreen.js"></script>
     <script>LoadScreen.open({
       game: 'hemlock',                    // the game's folder; also where its own keys are saved (keybinds:<game>)
       name: 'Starving Trials',
       line: 'Last one standing',          // optional, a few words under the name
       art: 'load.webp', spot: '50% 40%',  // the game's own picture, and what stays in view when it is cropped (phones: spotUp)
       tiny: 'data:image/webp;base64,...', // the same picture 24 pixels wide, on screen until the real one is here
       kb: 760,                            // about how much is downloaded before the game can start (compressed, in KB)
       say: 'Fetching the forest',         // the line while that downloads
       steps: 3,                           // how many step() calls follow the download
       keys: [['W A S D', 'Move', 'up left down right'], ['Space', 'Jump', 'jump'], ['Left_click', 'Hit']],
       touch: [['Left stick', 'Move'], ['Hit', 'Swing']],
       tips: ['One useful thing about this game.'],
       look: 'poster',                     // where things sit: 'poster' (words low on the left) or 'card' (a card of its own)
       // (the page's own words and marks are all named ls-..., #ls .ls-name and so on, so a game's styles never meet them)
       css: '#ls{--ls-hot:#e0863a;--ls-big:Cinzel,serif}',   // the game's own colours and type (every --ls- name is below)
       es: { 'Last one standing': 'El último en pie' }       // Spanish for the words above (kept apart from the game's own; without one, the game's is used)
     });</script>

   keys: [what is on the keys, what it does, keybinds.js action ids in the same order (optional)]. Keys are split at spaces,
   an underscore is a space inside one key. With ids, a key the player has changed is shown instead of the one written here.

   While the game starts:
     LoadScreen.part(0.4)              how much of the stage on screen is done, where the game knows (a file's own progress)
     LoadScreen.step('Growing trees')  the stage before is finished, this one begins
     LoadScreen.done()                 ready. It waits for the game's first frames behind it (about a fifth of a second), then lifts.
                                       Returns a promise that ends when the player has the game.
     LoadScreen.fail('Why')            stops and says so, with Try again
   The second wait (a mission, a map):
     await LoadScreen.again({ line: 'Harbour', art: 'places/harbour.webp', steps: 2 })   // anything left out is as before
     ... build it, with step() as above ...
     await LoadScreen.done({ press: true })      // press: a Play button instead of lifting by itself, for a game that would
                                                 // otherwise drop people straight into play

   The bar never guesses. Its first part is the download, filled by the bytes that have really arrived; then one part for
   each step. A step nobody can measure is a stripe that moves until the step is over, not a number.
   A script that fails to arrive, a start that breaks and a download that has stopped all end in a message and a button.
   ===================================================================== */
(function () {
  'use strict';
  if (window.LoadScreen) return;
  var L = window.BackRoomLang, base = null, C = null, el = null, at = -1, frac = 0, idle = 0, broke = '', timer = 0, bytes = 0, from = 0, waiting = null, up = false;
  // files a game can do without: one of these failing never stops anyone playing
  var SPARE = /(stats|elo|gamechat|tracker|adrefresh|replay|cosmetics|wallet|captains|events|colyseus|netrelay|netrelay-config|locker|lockerkit|es)\.js|\/shop\/|fonts\.g/;
  // its Spanish is kept apart from the game's: the same English word may need another, shorter one on a button
  var ES = {
    'Loading': 'Cargando', 'Controls': 'Controles', 'Play': 'Jugar', 'Try again': 'Reintentar', 'Step {a} of {b}': 'Paso {a} de {b}', 'Ready': 'Listo',
    'Part of the game did not arrive. Check your connection, then try again.': 'Una parte del juego no llegó. Revisa tu conexión y vuelve a intentarlo.',
    'You are offline. Connect to the internet, then try again.': 'No tienes conexión. Conéctate a internet y vuelve a intentarlo.',
    'The game stopped while it was starting.': 'El juego se detuvo mientras arrancaba.',
    'Nothing has arrived for a while. It will carry on by itself if the connection comes back.': 'Hace rato que no llega nada. Seguirá solo si vuelve la conexión.',
    'Space': 'Espacio', 'Mouse': 'Mouse', 'Click': 'Clic', 'Left click': 'Clic izquierdo', 'Right click': 'Clic derecho', 'Left stick': 'Palanca izquierda', 'Drag': 'Arrastrar',
    'Ctrl': 'Ctrl', 'Shift': 'Shift', 'Tab': 'Tab', 'Esc': 'Esc', 'Alt': 'Alt'
  };
  function put(d) { for (var k in d) ES[k] = d[k]; }
  function T(s, v) { var es = L && L.lang === 'es' && ES[s]; if (!es && L) return L.t(s, v); return String(es || s).replace(/\{(\w+)\}/g, function (m, n) { return v && v[n] != null ? v[n] : m; }); }

  var CSS = '#ls{--ls-bg:#101216;--ls-ink:#f4f1ea;--ls-dim:rgba(244,241,234,.78);--ls-hot:#ffd166;--ls-track:rgba(255,255,255,.22);--ls-big:Georgia,serif;--ls-text:system-ui,sans-serif;--ls-size:clamp(40px,6.4vw,92px);' +
    '--ls-key:rgba(12,14,18,.55);--ls-key-ink:var(--ls-ink);--ls-key-line:rgba(255,255,255,.34);--ls-r:6px;--ls-shade:linear-gradient(90deg,rgba(8,10,14,.86) 0,rgba(8,10,14,.5) 42%,rgba(8,10,14,.12) 72%),linear-gradient(0deg,rgba(8,10,14,.82),rgba(8,10,14,0) 46%);' +
    'position:fixed;inset:0;z-index:2147483000;overflow:hidden;background:var(--ls-bg);color:var(--ls-ink);font:500 16px/1.35 var(--ls-text);text-align:left;-webkit-user-select:none;user-select:none;touch-action:none;transition:opacity .3s}' +
    '#ls.ls-off{opacity:0;pointer-events:none}#ls *{box-sizing:border-box;margin:0}' +
    '#ls .ls-art,#ls .ls-art img,#ls .ls-shade{position:absolute;inset:0;width:100%;height:100%}#ls .ls-art{background:center/cover no-repeat}#ls .ls-art img{object-fit:cover;opacity:0;transition:opacity .35s}#ls .ls-art img.ls-on{opacity:1}#ls .ls-shade{background:var(--ls-shade)}' +
    '#ls .ls-in{position:absolute;inset:0;padding:max(4vh,18px,env(safe-area-inset-top)) max(4.4vw,18px,env(safe-area-inset-right)) max(5vh,18px,env(safe-area-inset-bottom)) max(4.4vw,18px,env(safe-area-inset-left));display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr) auto;gap:3vh 5vw;align-items:end}' +
    '#ls .ls-id{grid-column:1;grid-row:1;align-self:end}#ls .ls-name{font:700 var(--ls-size)/.95 var(--ls-big);text-wrap:balance}#ls .ls-line{font-size:clamp(16px,1.5vw,21px);color:var(--ls-dim);margin-top:12px}' +
    '#ls .ls-ctl{grid-column:2;grid-row:1/3;max-height:100%;overflow:hidden}#ls .ls-ctl div{display:grid;grid-template-columns:auto auto;gap:9px 16px;align-items:center;justify-content:start;font-size:clamp(15px,1.25vw,18px)}#ls .ls-ctl p{display:flex;gap:4px;justify-content:flex-end;flex-wrap:wrap;max-width:210px}' +
    '#ls kbd{font:600 .86em/1 var(--ls-text);min-width:2.1em;padding:.5em .6em;text-align:center;border:1px solid var(--ls-key-line);border-radius:var(--ls-r);background:var(--ls-key);color:var(--ls-key-ink);white-space:nowrap}#ls .ls-ctl span{max-width:210px;text-shadow:var(--ls-shadow,0 1px 6px rgba(0,0,0,.6))}' +
    '#ls .ls-foot{grid-column:1;grid-row:2;width:min(560px,100%)}#ls .ls-tip{color:var(--ls-dim);font-size:clamp(15px,1.2vw,17px);margin-bottom:18px;max-width:46ch}' +
    '#ls .ls-say{display:flex;justify-content:space-between;gap:16px;font-weight:600}#ls .ls-say b{font-weight:600;font-variant-numeric:tabular-nums;color:var(--ls-dim);white-space:nowrap}' +
    '#ls .ls-bar{display:flex;gap:4px;height:6px;margin-top:9px}#ls .ls-bar i{position:relative;flex:1;overflow:hidden;background:var(--ls-track);border-radius:var(--ls-bar-r,1px)}#ls .ls-bar i:before{content:"";position:absolute;inset:0;background:var(--ls-hot);transform:scaleX(var(--k,0));transform-origin:0 0;transition:transform .2s linear}' +
    '#ls .ls-bar i.ls-go:after{content:"";position:absolute;inset:0;width:45%;background:var(--ls-hot);animation:lsgo 1.1s linear infinite}@keyframes lsgo{from{transform:translateX(-100%)}to{transform:translateX(230%)}}' +
    '#ls button{font:700 18px/1 var(--ls-text);color:var(--ls-btn-ink,#14161a);background:var(--ls-hot);border:0;border-radius:var(--ls-r);padding:15px 30px;min-height:48px;cursor:pointer;touch-action:manipulation}#ls button:focus-visible{outline:3px solid var(--ls-ink);outline-offset:3px}#ls .ls-act{display:none;align-items:center;gap:16px;margin-top:16px}#ls .ls-act p{max-width:38ch}#ls.ls-ask .ls-act{display:flex}#ls.ls-ready .ls-say,#ls.ls-ready .ls-bar,#ls.ls-bad .ls-say,#ls.ls-bad .ls-bar{display:none}' +
    // a card of its own, for a game whose menus are cards
    '#ls.ls-card .ls-in{inset:auto auto 0 0;top:0;width:min(470px,46vw);background:var(--ls-card);color:var(--ls-card-ink,var(--ls-ink));grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;align-content:start;align-items:start}#ls.ls-card .ls-id{grid-row:1;align-self:start}#ls.ls-card .ls-ctl{grid-column:1;grid-row:2;align-self:center}#ls.ls-card .ls-foot{grid-row:3}#ls.ls-card .ls-ctl span{text-shadow:none}#ls.ls-card .ls-shade{background:none}' +
    '@media (max-width:760px) and (orientation:portrait){#ls,#ls.ls-card{--ls-size:clamp(40px,13vw,64px)}#ls .ls-art,#ls.ls-card .ls-art{height:56%}#ls .ls-shade{background:linear-gradient(0deg,var(--ls-bg) 45%,transparent 72%)}#ls .ls-in,#ls.ls-card .ls-in{inset:0;width:auto;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto auto;gap:20px}#ls .ls-id,#ls.ls-card .ls-id{grid-row:1;align-self:end}#ls .ls-ctl,#ls.ls-card .ls-ctl{grid-column:1;grid-row:2;align-self:end}#ls .ls-foot,#ls.ls-card .ls-foot{grid-row:3}#ls.ls-card .ls-in{top:38%;height:auto}#ls.ls-card .ls-art{height:44%}#ls .ls-ctl p{max-width:44vw}#ls .ls-tip{margin-bottom:14px}}' +
    '@media (min-width:761px) and (max-height:700px){#ls .ls-ctl div{gap:6px 14px;font-size:15px}#ls.ls-card{--ls-size:clamp(38px,8vh,58px)}#ls.ls-card .ls-in{gap:2vh;padding-top:3vh;padding-bottom:3vh}#ls .ls-tip{margin-bottom:12px}}' +
    '@media (max-height:480px){#ls,#ls.ls-card{--ls-size:clamp(30px,5.6vw,48px)}#ls .ls-line{margin-top:6px;font-size:15px}#ls .ls-ctl div{gap:5px 12px;font-size:14px}#ls kbd{padding:.36em .55em}#ls .ls-tip{margin-bottom:10px;font-size:14px}#ls .ls-in{gap:12px 4vw;padding-top:max(14px,env(safe-area-inset-top));padding-bottom:max(16px,env(safe-area-inset-bottom))}#ls.ls-card .ls-in{width:min(560px,66vw)}#ls.ls-card .ls-tip{display:none}#ls .ls-act{margin-top:10px}#ls button{padding:12px 24px;min-height:44px}}' +
    '@media (prefers-reduced-motion:reduce){#ls,#ls .ls-art img,#ls .ls-bar i:before{transition:none}#ls .ls-bar i.ls-go:after{animation:none;width:100%;opacity:.4}}';

  var NAMES = { Escape: 'Esc', ShiftLeft: 'Shift', ControlLeft: 'Ctrl', AltLeft: 'Alt', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click',
    Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Backquote: '`' };
  function keyName(c) { return NAMES[c] || c.replace(/^(Key|Digit)/, '').replace(/([a-z])([A-Z0-9])/g, '$1 $2'); }
  function mk(tag, cls, kids) { var e = document.createElement(tag); if (cls) e.className = cls; (kids || []).forEach(function (k) { e.appendChild(k); }); return e; }
  function $(c) { return el.querySelector(c); }
  function touch() { return !!(window.matchMedia && matchMedia('(hover:none) and (pointer:coarse)').matches); }

  function words() {
    if (!el) return;
    $('.ls-name').textContent = C.name; $('.ls-line').textContent = C.line ? T(C.line) : ''; $('.ls-tip').textContent = C.tip ? T(C.tip) : '';
    var g = $('.ls-ctl div'), t = touch(), own = {}; g.textContent = '';
    try { own = (JSON.parse(localStorage.getItem('keybinds:' + (C.keysOf || C.game))) || {}).b || {}; } catch (e) {}
    ((t ? C.touch : C.keys) || []).forEach(function (r) {
      var ids = (r[2] || '').split(' '), p = mk('p');
      (t ? [r[0]] : r[0].split(' ')).forEach(function (k, i) {
        var mine = !t && ids[i] && own[ids[i]]; if (mine && !mine.length) return;
        var b = mk('kbd'), w = mine ? keyName(mine[0]) : k.replace(/_/g, ' '); b.textContent = w.length > 1 ? T(w) : w; p.appendChild(b);      // (one letter is a key, never a word: a game's compass turns W into O in Spanish)
      });
      var s = mk('span'); s.textContent = T(r[1]); g.appendChild(p); g.appendChild(s);
    });
    var bt = $('.ls-act button'); bt.textContent = T(waiting ? 'Play' : 'Try again');
    draw();
  }
  function draw() {
    if (!el) return; var B = $('.ls-bar').children, n = B.length, off = C.kb ? 0 : 1, i;      // (no download of its own: the first part is the first step)
    for (i = 0; i < n; i++) { var s = i + off, k = s < at ? 1 : s === at ? frac : 0; B[i].style.setProperty('--k', k); B[i].className = s === at && !k ? 'ls-go' : ''; }
    $('.ls-say span').textContent = T(C.now || 'Loading');
    $('.ls-say b').textContent = at < 1 ? (C.kb ? Math.floor(frac * 100) + '%' : '') : C.steps > 1 ? T('Step {a} of {b}', { a: Math.min(at, C.steps), b: C.steps }) : '';
  }
  function moved() { idle = 0; if (el && !broke && !waiting && el.classList.contains('ls-ask')) { el.classList.remove('ls-ask'); } }

  function show(cfg) {
    C = cfg; at = C.kb ? 0 : 1; frac = 0; idle = 0; broke = ''; waiting = null; up = true; C.now = C.say || 'Loading';
    if (C.tips && C.tips.length) C.tip = C.tips[Math.floor(Math.random() * C.tips.length)];
    if (el) el.remove();
    if (!document.getElementById('ls-css')) { var st = mk('style'); st.id = 'ls-css'; st.textContent = CSS; document.head.appendChild(st); }
    var own = document.getElementById('ls-own') || document.head.appendChild(mk('style')); own.id = 'ls-own'; own.textContent = C.css || '';
    var im = mk('img'), art = mk('div', 'ls-art', [im]), tall = window.innerHeight > window.innerWidth, bar = mk('div', 'ls-bar'), dl = C.kb ? 1 : 0, i;
    im.alt = ''; im.style.objectPosition = art.style.backgroundPosition = tall && C.spotUp || C.spot || '50% 50%'; if (C.tiny) art.style.backgroundImage = 'url(' + C.tiny + ')';
    im.onload = function () { im.className = 'ls-on'; }; if (C.art) im.src = C.art;
    for (i = 0; i < C.steps + dl; i++) { var s = mk('i'); if (dl && !i) s.style.flex = Math.max(2, C.steps * 1.4); bar.appendChild(s); }
    var btn = mk('button'); btn.type = 'button'; btn.onclick = function () { if (waiting) waiting(); else if (C.retry) C.retry(); else location.reload(); };
    el = mk('div', C.look === 'card' ? 'ls-card' : '', [art, mk('div', 'ls-shade'), mk('div', 'ls-in', [mk('div', 'ls-id', [mk('div', 'ls-name'), mk('div', 'ls-line')]), mk('div', 'ls-ctl', [mk('div')]),
      mk('div', 'ls-foot', [mk('p', 'ls-tip'), mk('div', 'ls-say', [mk('span'), mk('b')]), bar, mk('div', 'ls-act', [btn, mk('p')])])])]);
    el.id = 'ls'; el.setAttribute('data-noi18n', ''); $('.ls-say span').setAttribute('role', 'status');
    document.body.insertBefore(el, document.body.firstChild); words();
    clearInterval(timer); timer = setInterval(watch, 1000);
  }
  // resolves once what is on screen has really been painted (work that blocks the page can start after that)
  function painted() { return new Promise(function (r) { var d = 0, go = function () { if (!d) { d = 1; r(); } }; requestAnimationFrame(function () { setTimeout(go, 0); }); setTimeout(go, 100); }); }

  // once a second while the page is alive (a long build holds the page and this clock with it, so it never counts as stuck)
  function watch() {
    if (!up || waiting) return; idle++;
    if (broke && idle >= 4) return fail(broke);
    if (at < 1 && idle >= 15) ask(navigator.onLine === false ? 'You are offline. Connect to the internet, then try again.' : 'Nothing has arrived for a while. It will carry on by itself if the connection comes back.');
  }
  function ask(t) { if (!el) return; $('.ls-act p').textContent = T(t); $('.ls-act button').textContent = T('Try again'); el.classList.add('ls-ask'); }
  function fail(t) { if (!up || el.classList.contains('ls-bad')) return;      // (the first reason is the real one)
    clearInterval(timer); console.warn('loadscreen: ' + t); if (navigator.onLine === false) t = 'You are offline. Connect to the internet, then try again.'; broke = t || 'The game stopped while it was starting.'; waiting = null; ask(broke); el.classList.add('ls-bad'); $('.ls-act button').focus({ preventScroll: true }); }
  addEventListener('error', function (e) {
    if (!up) return; var s = e.target;
    if (s && s.tagName === 'SCRIPT') { if (!s.defer && !SPARE.test(s.src)) fail('Part of the game did not arrive. Check your connection, then try again.'); }
    else if (e.message && !broke) { broke = 'The game stopped while it was starting.'; idle = 0; }      // (only said if the start then goes no further)
  }, true);
  addEventListener('unhandledrejection', function () { if (up && !broke) { broke = 'The game stopped while it was starting.'; idle = 0; } });
  try {
    new PerformanceObserver(function (l) {
      l.getEntries().forEach(function (r) { if (r.startTime >= from) { bytes += r.encodedBodySize || 0; } });
      if (up) { moved(); if (at === 0) part(bytes / 1024 / C.kb); }
    }).observe({ type: 'resource', buffered: true });
  } catch (e) {}
  document.addEventListener('backroom:lang', words);

  function part(k) { if (!up || bad()) return; k = Math.max(0, Math.min(1, k)); if (k <= frac) return; frac = k; moved(); draw(); }
  function bad() { return !!el && el.classList.contains('ls-bad'); }      // (it has said the start failed: only done() takes that back)
  function step(t) { if (!up || bad()) return; at++; frac = 0; if (t) C.now = t; broke = ''; moved(); draw(); }
  function lift() { if (!up) return; up = false; waiting = null; clearInterval(timer); var e = el; el = null; e.classList.add('ls-off'); setTimeout(function () { e.remove(); }, 320); }
  // the game is drawing behind the screen: its first frame is often a slow one, so wait for a frame that comes quickly after
  // it, or a fifth of a second (on a computer where every frame is slow, more waiting shows nothing better)
  function smooth(then) {
    if (document.hidden) return then(); var t0 = performance.now(), last = 0, over = false, end = function () { if (!over) { over = true; then(); } };
    (function f() { requestAnimationFrame(function () { if (over) return; var t = performance.now(), quick = last && t - last < 90; last = t; if (quick || t - t0 > 200) end(); else f(); }); })();
    setTimeout(end, 1500);
  }

  window.LoadScreen = {
    open: function (cfg) { base = cfg; cfg.steps = cfg.steps || 0; put(cfg.es); show(Object.assign({}, cfg)); return painted(); },
    again: function (o) { o = o || {}; put(o.es); bytes = 0; from = performance.now(); show(Object.assign({}, base, { kb: 0, say: '', steps: 1 }, o)); return painted(); },
    part: part, step: step, painted: painted, fail: function (t) { fail(t); },
    done: function (o) {
      if (!up) return Promise.resolve(); at = 99; broke = ''; draw(); clearInterval(timer); var mine = el;
      return new Promise(function (res) {
        smooth(function () {
          if (mine !== el) return res(); if (!o || !o.press) { lift(); return res(); }
          var key = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (!e.repeat && waiting) waiting(); } };
          waiting = function () { removeEventListener('keydown', key, true); lift(); res(); }; addEventListener('keydown', key, true);
          $('.ls-act p').textContent = ''; el.classList.add('ls-ask', 'ls-ready'); words(); $('.ls-act button').focus({ preventScroll: true });
        });
      });
    },
    get up() { return up; },
    es: ES      // (for a game's own check that every word has its Spanish)
  };
})();
