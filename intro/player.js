/*
 * The intro film's player (see intro/ in README.md).
 *
 * The film is a video: film-wide.mp4 (2 to 1, for ordinary screens) and film-tall.mp4 (9 to 16, for a phone held
 * upright). Each carries its own soundtrack: the narrator, the music and the effects. This file puts the video
 * over the page with the names of the places, the narrator's lines as text, the closing title, and the Sound and
 * Skip buttons. The words are drawn by the page, not baked into the picture, so they stay sharp at any size.
 *
 *   ASIntro.play({ sound, patience, onEnding, onDone })   a promise of why it ended:
 *       'end' it played through · 'skip' Skip or Esc · 'slow' it never got going · 'fail' this browser can't play it
 *     sound      true when play() is called from inside a click or tap: the film then starts with its sound on.
 *                A browser won't let a page make noise by itself, so without a tap it starts silent and the Sound
 *                button turns it on. (A real video, unlike the browser's speaking voice the film used before, is
 *                heard on an iPhone whose silent switch is on.)
 *     patience   seconds to wait for the video to start before giving up and opening the page
 *     onEnding   called as the film starts to fade out · onDone   called when it is gone from the page
 *
 * Turning the sound off is remembered (localStorage as:intro:mute). Nothing here runs until play() is called.
 * How the video itself is made: CREDITS.md and the README.
 */
(function () {
  'use strict';
  var W = window, D = document;
  if (W.ASIntro) return;
  var BASE = ((D.currentScript && D.currentScript.src) || '').replace(/[^/]*$/, '') || '/intro/';
  var SITE = BASE.replace(/intro\/$/, '');
  var VER = '4';
  var END = 36.6;   // the picture has faded to black by here; the music rings on for a couple of seconds more
  // when each place's name is up (seconds into the film), and the colour of its rule
  var PLACES = [
    [0.65, 6.25, 'Hyde Park, Chicago', 'Harper Memorial Library', '#C0392B'],
    [7.65, 12.05, 'Hyde Park, Chicago', 'Rockefeller Chapel', '#C0392B'],
    [13.45, 18.85, 'Princeton, New Jersey', 'Nassau Hall', '#F58025'],
    [20.25, 25.25, 'Princeton, New Jersey', 'Blair Arch', '#F58025']
  ];
  // what the narrator says, shown as he says it
  var LINES = [
    [0.4, 6.25, 'In Chicago, grey stone towers catch the first light, and a phoenix takes to the sky.'],
    [7.3, 12.05, 'It climbs past the chapel tower, trailing fire.'],
    [13.3, 18.85, 'In Princeton, autumn has turned the old elms to gold, and a tiger is running.'],
    [19.9, 25.25, 'Up the steps, through the arch, and into the light.'],
    [26.4, 30.3, 'The tiger and the phoenix, racing for the same place.'],
    [31.2, 32.95, 'Together, they make one mark.']
  ];
  var CLOSING = 26.0, TITLE = 33.1;   // the logo shot: lines sit in the middle; then the site's name comes up

  var CSS = [
    '#as-intro{position:fixed;inset:0;z-index:2147483600;background:#08090B;color:#F1F2F4;overflow:hidden;display:flex;align-items:center;justify-content:center;font-family:"Inter Tight","IBM Plex Sans",system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased;opacity:1;transition:opacity .9s ease;user-select:none;-webkit-user-select:none;touch-action:none}',
    '#as-intro:focus{outline:none}',
    '#as-intro.out{opacity:0;pointer-events:none}',
    '#as-intro.quick{transition-duration:.4s}',
    '#as-intro .ai-stage{position:relative;flex:none;background:#000;overflow:hidden}',
    '#as-intro video{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover;background:#000;opacity:0;transition:opacity .5s ease;pointer-events:none}',
    '#as-intro.on video{opacity:1}',
    '#as-intro .ai-load{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;transition:opacity .45s ease}',
    '#as-intro.on .ai-load{opacity:0;pointer-events:none}',
    '#as-intro .ai-mark{width:min(34vw,150px);aspect-ratio:1314/1009;background:url(' + SITE + 'logo/as-logo-dark-mode.svg) center/contain no-repeat;animation:ai-breathe 2.4s ease-in-out infinite}',
    '@keyframes ai-breathe{0%,100%{opacity:.5;transform:scale(.985)}50%{opacity:1;transform:none}}',
    '#as-intro .ai-bar{width:min(40vw,180px);height:2px;background:#22262C;border-radius:2px;overflow:hidden}',
    '#as-intro .ai-bar i{display:block;height:100%;width:40%;background:linear-gradient(90deg,#800000,#F58025);animation:ai-slide 1.5s ease-in-out infinite}',
    '@keyframes ai-slide{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}',
    '#as-intro .ai-low{position:absolute;left:clamp(18px,4.2vw,64px);right:clamp(18px,4.2vw,64px);bottom:clamp(18px,7%,58px);pointer-events:none;display:flex;flex-direction:column;align-items:flex-start;text-shadow:0 1px 18px rgba(0,0,0,.55)}',
    '#as-intro .ai-cap{opacity:0;transform:translateY(8px);transition:opacity .7s ease,transform .9s cubic-bezier(.2,.7,.2,1)}',
    '#as-intro .ai-cap.show{opacity:1;transform:none}',
    '#as-intro .ai-cap small{display:flex;align-items:center;gap:10px;font:600 clamp(10px,1.05vw,13px)/1 "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.16em;text-transform:uppercase;color:rgba(241,242,244,.86)}',
    '#as-intro .ai-cap small::before{content:"";width:22px;height:2px;background:var(--ai-acc,#F58025)}',
    '#as-intro .ai-cap b{display:block;margin-top:9px;font:600 clamp(20px,2.7vw,40px)/1.05 "Inter Tight",system-ui,sans-serif;letter-spacing:-.02em}',
    // the narrator's line, under the name of the place (or by itself in the middle, in the closing shot)
    '#as-intro .ai-say{margin:clamp(8px,1.1vw,14px) 0 0;max-width:min(44ch,62%);min-height:1.4em;font:500 italic clamp(13px,1.38vw,20px)/1.4 "Inter Tight",system-ui,sans-serif;color:rgba(241,242,244,.94);opacity:0;transform:translateY(6px);transition:opacity .5s ease,transform .8s cubic-bezier(.2,.7,.2,1)}',
    '#as-intro .ai-say.show{opacity:1;transform:none}',
    '#as-intro.tall .ai-say{max-width:100%;font-size:clamp(14px,3.9vw,20px)}',
    '#as-intro.tall .ai-low{bottom:clamp(74px,11%,120px)}',   // clear of the buttons, which need the bottom corner on a phone
    '#as-intro .ai-low.mid{align-items:center;text-align:center}',
    '#as-intro .ai-low.mid .ai-cap{display:none}',
    '#as-intro .ai-low.mid .ai-say{max-width:min(40ch,86%)}',
    '@media (max-height:480px) and (orientation:landscape){#as-intro .ai-low.mid{bottom:72px}}',   // a phone on its side: the middle line sits above the buttons, not beside them
    '#as-intro .ai-title{position:absolute;left:0;right:0;bottom:clamp(16px,8.5%,80px);text-align:center;pointer-events:none;opacity:0;transform:translateY(10px);transition:opacity 1s ease,transform 1.2s cubic-bezier(.2,.7,.2,1)}',
    '#as-intro .ai-title.show{opacity:1;transform:none}',
    '#as-intro.tall .ai-title{bottom:auto;top:66%}',
    '#as-intro .ai-title b{display:block;font:700 clamp(34px,6.4vw,92px)/.95 "Inter Tight",system-ui,sans-serif;letter-spacing:-.045em}',
    '#as-intro .ai-title span{display:block;margin-top:clamp(8px,1.3vw,16px);font:500 clamp(12px,1.5vw,20px)/1.2 "Inter Tight",system-ui,sans-serif;letter-spacing:-.01em;color:#A2A8B0}',
    '#as-intro.tall .ai-title span{padding:0 18px}',
    '#as-intro .ai-ctl{position:absolute;right:max(clamp(12px,2.4vw,28px),env(safe-area-inset-right,0px));bottom:max(clamp(12px,2.4vw,24px),env(safe-area-inset-bottom,0px));z-index:3;display:flex;align-items:center;gap:8px}',
    '#as-intro .ai-btn{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(241,242,244,.28);background:rgba(8,9,11,.5);color:#F1F2F4;font:600 13px/1 "Inter Tight",system-ui,sans-serif;letter-spacing:.01em;cursor:pointer;display:inline-flex;align-items:center;gap:8px;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:background-color .16s,border-color .16s,opacity .4s}',
    '#as-intro .ai-btn:hover{background:rgba(241,242,244,.14);border-color:rgba(241,242,244,.6)}',
    '#as-intro .ai-btn:focus-visible{outline:2px solid #F58025;outline-offset:3px}',
    '#as-intro .ai-btn svg{width:16px;height:16px;flex:none}',
    '#as-intro .ai-snd .on,#as-intro .ai-snd.on .off{display:none}',
    '#as-intro .ai-snd.on .on{display:inline}',
    // silent because the browser insisted: the button asks to be pressed
    '#as-intro .ai-snd:not(.on){border-color:rgba(245,128,37,.85);background:rgba(128,0,0,.5)}',
    '#as-intro .ai-skip kbd{font:600 10px/1 "IBM Plex Mono",ui-monospace,monospace;padding:3px 5px;border-radius:4px;border:1px solid rgba(241,242,244,.3);color:rgba(241,242,244,.75)}',
    '@media (pointer:coarse){#as-intro .ai-skip kbd{display:none}}',
    '@media (prefers-reduced-motion:reduce){#as-intro .ai-mark,#as-intro .ai-bar i{animation:none}}'
  ].join('\n');

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  var running = null;

  function play(opts) {
    if (running) return running.promise;
    if (!D.body) return new Promise(function (ok) { D.addEventListener('DOMContentLoaded', function () { ok(play(opts)); }, { once: true }); });
    opts = opts || {};
    var st = running = { done: null };
    st.promise = new Promise(function (ok) { st.done = ok; });

    // a phone held upright gets the upright cut; everything else the wide one
    var kind = W.innerWidth < W.innerHeight ? 'tall' : 'wide';
    var quiet = false; try { quiet = localStorage.getItem('as:intro:mute') === '1'; } catch (e) {}

    // the cover goes up at once, before any of the video has arrived
    var style = D.createElement('style'); style.textContent = CSS; D.head.appendChild(style);
    var root = D.createElement('div'); root.id = 'as-intro'; root.className = kind === 'tall' ? 'tall' : ''; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'ASCoding intro film. Press Escape to skip.'); root.tabIndex = -1;
    root.innerHTML = '<div class="ai-stage"><video playsinline webkit-playsinline preload="auto" disablepictureinpicture disableremoteplayback aria-hidden="true" tabindex="-1"></video><div class="ai-low"><div class="ai-cap" aria-hidden="true"><small></small><b></b></div><p class="ai-say"></p></div><div class="ai-title" aria-hidden="true"><b>ASCoding</b><span>Engineering, games, productivity &amp; experiments.</span></div></div>' +
      '<div class="ai-load" aria-hidden="true"><div class="ai-mark"></div><div class="ai-bar"><i></i></div></div>' +
      '<div class="ai-ctl"><button type="button" class="ai-btn ai-snd" aria-pressed="false"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.2h2.3L8 3.4v9.2L4.8 9.8H2.5z"/><path class="on" d="M10.4 5.9a3 3 0 0 1 0 4.2M12.3 4.1a5.6 5.6 0 0 1 0 7.8"/><path class="off" d="m10.8 6.2 3.4 3.6m0-3.6-3.4 3.6"/></svg><span></span></button>' +
      '<button type="button" class="ai-btn ai-skip">Skip intro <kbd>Esc</kbd></button></div>';
    var stage = root.querySelector('.ai-stage'), video = root.querySelector('video'), low = root.querySelector('.ai-low'), cap = root.querySelector('.ai-cap'), sayEl = root.querySelector('.ai-say'), title = root.querySelector('.ai-title'), skip = root.querySelector('.ai-skip'), snd = root.querySelector('.ai-snd'), sndText = snd.querySelector('span');
    var hadFocus = D.activeElement, prevOverflow = D.documentElement.style.overflow; D.documentElement.style.overflow = 'hidden';
    var finished = false, started = false, raf = 0, watch = 0, heldByTab = false, curPlace = null, curLine = null;

    // the picture keeps its shape: bars above and below a wide film on an ordinary screen, and a sliver trimmed
    // from the edges rather than bars where the screen is nearly the film's own shape
    function layout() {
      var vw = W.innerWidth, vh = W.innerHeight, asp = vw / vh, a = kind === 'tall' ? clamp(asp, 0.5, 0.62) : clamp(asp, 2.0, 2.2), cw = vw, ch = Math.round(vw / a);
      if (ch > vh) { ch = vh; cw = Math.round(vh * a); }
      stage.style.width = cw + 'px'; stage.style.height = ch + 'px';
    }

    function showSound(on) { snd.classList.toggle('on', on); snd.setAttribute('aria-pressed', on ? 'true' : 'false'); sndText.textContent = on ? 'Sound on' : 'Turn sound on'; }
    // start, or carry on. With sound if the browser allows it; if it refuses (no tap behind this call), silently,
    // and the button offers the sound
    function go(sound) {
      video.muted = !sound; if (sound) video.removeAttribute('muted'); else video.setAttribute('muted', '');
      showSound(sound);
      var p; try { p = video.play(); } catch (e) { p = Promise.reject(e); }
      if (p && p.then) p.then(null, function (err) {
        if (finished || (err && err.name === 'AbortError')) return;   // (AbortError: paused again before it began, as when the tab is hidden)
        if (sound && err && err.name === 'NotAllowedError') go(false); else finish(err && err.name === 'NotAllowedError' ? 'slow' : 'fail');
      });
    }
    function setSound(on) {
      try { if (on) localStorage.removeItem('as:intro:mute'); else localStorage.setItem('as:intro:mute', '1'); } catch (e) {}
      // play() is called again here, inside the press itself: that is what lets an iPhone carry on with the sound on
      go(on);
    }

    function finish(why) {
      if (finished) return; finished = true;
      if (raf) cancelAnimationFrame(raf);
      clearInterval(watch);
      D.removeEventListener('keydown', onKey, true); D.removeEventListener('visibilitychange', onVis); W.removeEventListener('resize', layout);
      // played to the end: the last chord is left to ring out under the page as it appears. Otherwise, silence at once.
      var ring = why === 'end' && !video.paused && !video.ended && !video.muted;
      if (!ring) { try { video.pause(); } catch (e) {} }
      if (opts.onEnding) { try { opts.onEnding(why); } catch (e) {} }
      if (why !== 'end') root.classList.add('quick');
      root.classList.add('out');
      D.documentElement.style.overflow = prevOverflow;
      try { if (hadFocus && hadFocus !== D.body && hadFocus.focus) hadFocus.focus({ preventScroll: true }); else root.blur(); } catch (e) {}
      var gone = false;
      function remove() {
        if (gone) return; gone = true;
        try { video.pause(); video.removeAttribute('src'); video.load(); } catch (e) {}
        if (root.parentNode) root.parentNode.removeChild(root);
        if (style.parentNode) style.parentNode.removeChild(style);
        running = null;
        if (opts.onDone) { try { opts.onDone(why); } catch (e) {} }
        st.done(why);
      }
      if (ring) { video.addEventListener('ended', remove); video.addEventListener('pause', remove); setTimeout(remove, 3200); }
      else setTimeout(remove, why === 'end' ? 950 : 420);
    }

    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); finish('skip'); }
      else if (e.key === 'Tab') {   // the only things to tab to while the film is up
        e.preventDefault();
        var els = [skip, snd], at = els.indexOf(D.activeElement);
        els[(at + (e.shiftKey ? els.length - 1 : 1) + els.length) % els.length].focus();
      }
      else if ((e.key === 'm' || e.key === 'M') && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); setSound(video.muted); }
    }
    // a tab nobody is looking at doesn't keep talking
    function onVis() {
      if (finished) return;
      if (D.hidden) { if (!video.paused) { heldByTab = true; video.pause(); } }
      else if (heldByTab) { heldByTab = false; go(!video.muted); }
    }

    // the words, in step with the picture
    function tick() {
      if (finished) return;
      raf = requestAnimationFrame(tick);
      var t = video.currentTime, i, place = null, line = null;
      if (!started) { if (t > 0.05 && !video.paused) { started = true; root.classList.add('on'); } else return; }
      if (t >= END || video.ended) { finish('end'); return; }
      for (i = 0; i < PLACES.length; i++) if (t >= PLACES[i][0] && t < PLACES[i][1]) place = PLACES[i];
      for (i = 0; i < LINES.length; i++) if (t >= LINES[i][0] && t < LINES[i][1]) line = LINES[i];
      if (place !== curPlace) {
        curPlace = place;
        if (place) { cap.querySelector('small').textContent = place[2]; cap.querySelector('b').textContent = place[3]; cap.style.setProperty('--ai-acc', place[4]); }
        cap.classList.toggle('show', !!place);
      }
      if (line !== curLine) { curLine = line; if (line) sayEl.textContent = line[2]; sayEl.classList.toggle('show', !!line); }
      low.classList.toggle('mid', t >= CLOSING);
      title.classList.toggle('show', t >= TITLE);
    }

    skip.addEventListener('click', function () { finish('skip'); });
    snd.addEventListener('click', function () { setSound(video.muted); });
    video.addEventListener('playing', function () { if (!started) { started = true; root.classList.add('on'); } });
    video.addEventListener('error', function () { finish('fail'); });
    D.addEventListener('keydown', onKey, true); D.addEventListener('visibilitychange', onVis); W.addEventListener('resize', layout);

    D.body.appendChild(root);
    layout();
    try { root.focus({ preventScroll: true }); } catch (e) {}

    if (!video.canPlayType || !video.canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"')) { finish('fail'); return st.promise; }
    video.src = BASE + 'film-' + kind + '.mp4?v=' + VER;
    go(!!opts.sound && !quiet);
    raf = requestAnimationFrame(tick);

    // If it never starts, or stops arriving, the page opens instead. (Time in a hidden tab doesn't count.)
    var left = opts.patience || (opts.sound ? 30 : 12), lastT = -1, still = 0;
    watch = setInterval(function () {
      if (D.hidden || finished) return;
      if (!started) { left -= 0.5; if (left <= 0) finish('slow'); return; }
      if (video.currentTime !== lastT) { lastT = video.currentTime; still = 0; return; }
      still += 0.5;
      if (still === 1.5 && video.paused && !video.ended) go(!video.muted);   // something paused it (a phone call, the system): carry on
      if (still >= 10) finish('slow');
    }, 500);
    return st.promise;
  }

  W.ASIntro = { play: play, version: VER };
})();
