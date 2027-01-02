/*
 * keepsave.js: a game left open in an older tab never wipes what a newer one saved.
 *
 * Games read their save once, keep it in memory and write the whole thing back, so an old tab that was only closed used to put
 * its old copy over everything a newer tab had earned. Now the tab the player used last is the only one that can save: a game's
 * writes from any other tab do nothing, and when the player comes back to that tab it opens again from the newer save.
 * Two saves are never mixed. In a page that is alone nothing is different.
 *
 * stats.js loads it in every game; Flood Crew, which doesn't have stats.js, loads it itself. It only acts in the games in OWN:
 * the folder, and how the names of that game's storage keys start (Warzone and Ironveil share one save, so they count as one game). See _docs/site/keepsave.md. Tests: _tests/keepsave.test.js.
 *
 * It also says so when progress isn't being saved (the browser's storage is full, or blocked), in every game that loads it: games carry on
 * without a word when a save fails, and the player only found out the next day.
 */
(function () {
  'use strict';
  if (window.BackRoomSaveNote) return;
  var T = {
    "Your progress isn't being saved: this browser's storage is full.": 'Tu progreso no se está guardando: el almacenamiento de este navegador está lleno.',
    "Your progress isn't being saved: this browser is blocking storage.": 'Tu progreso no se está guardando: este navegador bloquea el almacenamiento.'
  }, SAYS = Object.keys(T), EXTRA = /ghost|cache|replay|preview|:(bak|old|unread|seen|tab)(:|$)/i;   // EXTRA: no progress in it, and a game does without when there's no room
  // SITE: what the site's own scripts keep (names, pictures, chat, lists they looked up), which a game's page writes too. Only a game's own save counts.
  var SITE = /^(ais|aisle|ascoding11-\w+|autores|avatar|backroom|badges|br|bra|br-perks|brtabs|cosmetics|crown|elo|event|fbk|firebase|flex|gameshop|keybinds|lang|layout|lb|lbs|look|m|nametile|ol|party|ping|ranked|replay|sb|school|season|sv|theme|tycoon|tycoonads|tycoonlooks|tycoons|tycoonshop|wallet)(:|$)/;
  var me = window.BackRoomSaveNote = { said: '' }, L = null, P, get, set, lost = {};              // lost: what didn't go in, by key, until something does
  function say(s) {                                           // once for each page, over the game, and it never takes a tap
    if (me.said) return; me.said = s;
    try { window.BackRoomLang.add(T); s = window.BackRoomLang.t(s); } catch (e) {}
    try {
      var el = document.createElement('div'); el.id = 'savenote'; el.setAttribute('role', 'status'); el.textContent = s;
      el.style.cssText = 'position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:2147483000;width:max-content;max-width:min(92vw,460px);' +
        'box-sizing:border-box;padding:10px 16px;border-radius:14px;background:rgba(10,14,28,.94);color:#fff;font:600 14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;' +
        'text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.35);border:1px solid rgba(255,214,107,.7);pointer-events:none';
      (document.body || document.documentElement).appendChild(el); setTimeout(function () { el.remove(); }, 8000);
    } catch (e) {}
  }
  try { L = window.localStorage; P = Storage.prototype; get = P.getItem; set = P.setItem; } catch (e) {}
  if (!L) return say(SAYS[1]);
  P.setItem = function (k, v) {
    try { set.apply(this, arguments); if (this === L) delete lost[k]; } catch (e) {
      // a game may make room and try again, so look a moment later whether anything went in after all (one look for each key, however often the game tries)
      if (this === L && !EXTRA.test(k) && !SITE.test(k)) try { var first = !(k in lost); lost[k] = String(v); if (first) setTimeout(function () { if (k in lost && get.call(L, k) !== lost[k]) say(SAYS[0]); delete lost[k]; }, 1500); } catch (e2) {}
      throw e;                                                // the game finds out just as before
    }
  };
})();
(function () {
  'use strict';
  if (window.BackRoomKeep) return;
  var OWN = {
    '2048': 'g48:', 'asteroid-run': 'asteroid-run:', beatvault: 'beatvault:', blacktie: 'blacktie:', blitzline: 'blitzline:', blockstorm: 'blockstorm_', crosswind: 'crosswind:', drift: 'drift:', ebbwork: 'ebbwork:',
    escapade: 'escapade:', fairwild: 'fairwild:', fastbreak: 'fastbreak:', flipline: 'flipline:', glidepuck: 'glidepuck:', gridpop: 'gridpop:', groundbreaker: 'groundbreaker:', halfsky: 'halfsky:', hemlock: 'hemlock:',
    'hush-pools': 'hushpools:', ironveil: 'ironveil:', 'keyed-up': 'keyedup:', ironwing: 'ironwing:', longhunt: 'longhunt:', longspur: 'longspur:', 'melon-merge': 'melon-merge:', paddock: 'paddock:', pitchside: 'pitchside:',
    rampline: 'rampline:', rimshot: 'rimshot:', ringout: 'ringout:', roadhop: 'roadhop:', rollaway: 'rollaway:', 'say-squish': 'saysquish:', sandspike: 'sandspike:', skate: 'skate:', ski: 'powderflip:', slickwater: 'slickwater:', smooshery: 'smooshery:',
    spire: 'spire:', stormrig: 'stormrig:', surf: 'greenroom:', swaphop: 'swaphop:', threeline: 'threeline:', thunderwake: 'thunderwake:', 'tread-duel': 'tread-duel:', 'turbo-trail': 'turbotrail:', turf: 'turf:', updraft: 'updraft:', warzone: 'ironveil:', windrow: 'windrow:',
    ninefold: ['ninefold:', 'daily:ninefold']
  };
  var here = (/\/([a-z0-9-]+)\/(?:index\.html)?$/.exec(location.pathname) || [])[1] || '';
  if (!Object.prototype.hasOwnProperty.call(OWN, here)) return;
  var L, P, get, set, del;
  try { L = window.localStorage; P = Storage.prototype; get = P.getItem; set = P.setItem; del = P.removeItem; if (!L) return; } catch (e) { return; }   // storage is blocked: nothing to keep

  var MINE = [].concat(OWN[here]), OWNER = 'backroom:tab:' + MINE[0].replace(/[:_]$/, ''), alone = window.top === window, me = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);   // OWNER holds '<tab> <when it last saved>'
  var wait = {};                                              // what the game tried to save while another tab was in use: it goes in after all if that tab saved nothing
  var known = {}, off = false, going = false, late = false;                 // known: this game's keys as this page last read or wrote them; off: the guard can't work, so it stays out of the way
  function own(k) { return MINE.some(function (s) { return k.indexOf(s) === 0; }) && !/:preview$/.test(k); }
  function stored() { var o = {}; for (var i = 0; i < L.length; i++) { var k = L.key(i); if (k !== null && own(k)) o[k] = get.call(L, k); } return o; }
  function who() { var o = get.call(L, OWNER); return o === null ? null : o.split(' ')[0]; }
  function note(t) { try { set.call(L, OWNER, me + ' ' + t); } catch (e) {} }
  function changed() {                                        // by another page. a name alone doesn't count: a party puts the player's own back while its game runs
    if (late) return true;
    var now = stored(), k; for (k in now) if (now[k] !== known[k] && !/name$/.test(k)) return true;
    for (k in known) if (!(k in now) && !/name$/.test(k)) return true; return false;
  }
  function hidden() { return document.visibilityState === 'hidden'; }
  function ours() { var o = who(); return o === null || o === me; }
  function take() { note(0); off = who() !== me; }   // no room even for this: every tab saves, as before
  // may this page write k now? Not when another tab was used since, nor, in the background, over something another page put there (an account's saves coming in)
  function may(k) { return off || (ours() && !(hidden() && get.call(L, k) !== (k in known ? known[k] : null))); }
  // the player is here: open again if another tab saved since, else this is the tab that saves. a game inside the Back Room's page only looks at other
  // tabs of the game, never at what the page around it stores, so nobody is taken out of a party's match
  function back() {
    if (going || hidden()) return;
    var o = who(); if ((alone || (o !== null && o !== me)) && changed()) { if (late) take(); going = true; location.reload(); } else if (o !== me) { take(); var w = wait; wait = {}; for (var k in w) try { if (w[k] === null) L.removeItem(k); else L.setItem(k, w[k]); } catch (e) {} }
  }

  known = stored();
  // this script comes in after the game has read its save: if another tab saved between this page's start and now, the game may hold an old copy.
  // (the page that was in this same tab before, which saves as it closes, doesn't count)
  try {
    var last = (get.call(L, OWNER) || '').split(' '), T = window.sessionStorage, was = get.call(T, 'backroom:tab');   // (written as it closes, so a duplicated tab isn't taken for the same one)
    window.addEventListener('pagehide', function () { try { set.call(T, 'backroom:tab', me); } catch (e) {} });
    late = +last[1] > Date.now() - performance.now() && last[0] !== was;
  } catch (e) {}
  P.setItem = function (k, v) {
    k = String(k); if (this !== L || !own(k)) return set.apply(this, arguments);
    v = String(v); if (going || !may(k)) { wait[k] = v; return; }
    set.call(L, k, v); known[k] = v; if (!off) note(Date.now());
  };
  P.removeItem = function (k) {
    k = String(k); if (this !== L || !own(k)) return del.apply(this, arguments);
    if (going || !may(k)) { wait[k] = null; return; }
    del.call(L, k); delete known[k];
  };
  if (!hidden()) { if (late) back(); else take(); }
  document.addEventListener('visibilitychange', back);
  window.addEventListener('focus', back); window.addEventListener('pageshow', back);
  ['pointerdown', 'keydown'].forEach(function (t) { window.addEventListener(t, function () { if (!off && !ours()) back(); }, true); });   // two windows side by side
  window.BackRoomKeep = { games: OWN };
})();
