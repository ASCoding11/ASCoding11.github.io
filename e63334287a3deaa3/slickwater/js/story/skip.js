/*
 * Leaving a scene early. While a scene holds you, Space (A on a pad, Skip on a phone) stops it: the world stands still and a plain slide says the important part in
 * a few lines. The same key goes on. A scene with a question in it goes on to the question, so nobody misses a choice.
 *
 * The slide's lines are written in the scene itself (js/story/lines), a ! in front, the Spanish under it:
 *   ! The vault gets power for one minute a night, at ten past four.
 *     > La bóveda recibe luz un minuto cada noche, a las cuatro y diez.
 * They belong to the part they stand in: from the start, or the last question, to the next one or the end. Two or three at most, and what you need to know to play on.
 * A part without any is simply skipped when it is short, and shows its last lines when it is long.
 * The same slide can stand in a scene on purpose, to say who is who before it starts: the scene has a [do …] after its ! lines that calls T.card (mission 1). It says
 * those lines, goes on at the key or by itself, and the scene is then watched as usual. A skip after it doesn't show them again.
 * Everything the scene does ([do], [set], [save], what comes after it) is still done, in its order, behind the dark (RP.Talk.rush).
 *
 *   RP.Talk.short()     skip now -> false when there is nothing to skip     RP.Talk.slide()   is the slide up
 *   RP.Talk.card()      the slide's lines up to here, before the scene goes on
 *   RP.settings.scenes  'full' (you watch, and may skip) or 'short' (the slide comes by itself)
 *   RP.G.still          the world stands still while it is read (js/main.js)
 */
(function () {
  'use strict';
  var T = RP.Talk, K = RP.Story, G = RP.G, LONG = 6, st = null, el = null, seen = null, part = 0;
  function t(s) { return RP.t(s); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function make() {
    if (el || typeof document === 'undefined' || !document.body || !document.body.appendChild) return;
    el = document.createElement('div'); el.id = 'slide'; el.setAttribute('data-noi18n', ''); el.setAttribute('data-no-ad-refresh', ''); el.setAttribute('role', 'status'); el.innerHTML = '<div><h2></h2><section></section><p></p></div>'; document.body.appendChild(el);
    if (el.addEventListener) el.addEventListener('pointerdown', function (e) { e.preventDefault(); if (st && st.read && st.t > 0.25) read(); });
  }
  // three lines at most: the scene's own, or, of a long one without any, the last that were said
  function words(a) { return a.sums.length ? a.sums.slice(-4).map(function (l) { return '<p>' + esc(t(l.en)) + '</p>'; }) : a.L.slice(-3).map(function (l) { return '<p><b class="' + l.who + '">' + esc(t(T.NAMES[l.who] || l.who)) + '</b> ' + esc(t(l.en)) + '</p>'; }); }
  function show(a) {
    make(); st.read = true; st.t = 0; G.still = true; if (!el) return; var d = el.firstChild, mm = K.now || RP.Run.cur; d.children[0].textContent = mm && mm.def && mm.def.title ? t(mm.def.title) : '';
    d.children[1].innerHTML = words(a).join(''); foot(); el.classList.remove('go'); el.classList.add('on'); if (document.body.classList) document.body.classList.add('slid');
  }
  var dev = ''; function foot() { dev = RP.In.lastDevice; el.firstChild.children[2].innerHTML = RP.touch ? esc(t('Tap to go on')) : (RP.HUD && RP.HUD.keyCap ? RP.HUD.keyCap('jump') : '') + esc(t('Go on')); }
  function go() { st.read = false; G.still = false; if (el) el.classList.add('go'); }
  function read() { if (!st.card) return go(); st.r.sums = null; done(); }   // (a card on purpose: back into the scene, not past it)
  function done() { st = null; G.still = false; if (el) el.classList.remove('on'); if (typeof document !== 'undefined' && document.body && document.body.classList) document.body.classList.remove('slid'); }
  function worth(a) { return a.sums.length > 0 || a.L.length >= LONG; }
  T.slide = function () { return !!(st && st.read); };
  T.short = function () {
    var r = T.run, a; if (st || !r || !r.prio || !T.scene()) return false; a = T.ahead(r); if (!a.L.length) { T.skip(); return true; }   // (the question itself is being asked: on to the answers)
    st = { r: r, mm: K.now, idle: 0, t: 0 }; T.mute(); if (worth(a) && (a.sums.length || !r.told)) show(a); return true;
  };
  T.card = function () {
    var r = T.run, n = 0; if (T.fast || st || !r || !r.sums || !T.scene() || RP.settings.scenes === 'short') return; r.sums.forEach(function (l) { n += t(l.en).length; });
    st = { r: r, mm: K.now, idle: 0, t: 0, card: 1.5 + n / 13 }; r.told = true; T.hold = 0.6; show({ sums: r.sums, L: [] });      // (time to read it without hurry, and a breath before the first line)
  };
  // every step, before the scene has its own (js/talk.js). true: it has none this time
  T.leaving = function () {
    var r = T.run, a;
    if (!st) {
      if (!r || !r.prio || !T.scene()) return false; if (RP.In && RP.In.take && RP.In.take('jump')) return T.short();
      if (RP.settings.scenes === 'short' && (seen !== r || part !== (r.part || 0)) && T.now) { seen = r; part = r.part || 0; if (worth(T.ahead(r))) return T.short(); } return false;
    }
    if (st.read) return true; if (!K.locked || T.choice || G.over || K.now !== st.mm) { done(); return false; }
    if (K.black && K.black() || RP.HUD && RP.HUD.fading && RP.HUD.fading()) { st.idle = 0; return true; }   // (a cut is on its way: what comes after it waits for it)
    if (!r) { st.idle += 1 / 60; if (st.idle > 0.7) done(); return false; } st.idle = 0;
    if (r !== st.r) { st.r = r; a = T.ahead(r); if (worth(a)) { T.mute(); show(a); return true; } }   // (the next scene of the same cut: its own slide, not back into the picture for a moment)
    if (T.rush(r)) done(); return true;
  };
  RP.sys.add('skip', { order: 84, start: function () { if (st) done(); seen = null; }, clear: function () { if (st) done(); seen = null; },
    frame: function (dt, sdt, on) {
      if (!st || !st.read) return; if (!on || T.run !== st.r || !K.locked) { done(); return; } if (G.paused || G.loading) return; st.t += dt; if (el && dev !== RP.In.lastDevice) foot(); var I = RP.In, k = I.take('jump') || I.take('interact') || I.take('fire') || I.take('enter'); I.clearEdges(); if (k && st.t > 0.25 || st.t > st.card) read();
    } });
})();
