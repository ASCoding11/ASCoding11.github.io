/*
 * Tycoon kit: the economy helpers shared by the Back Room's tycoon games (Idle Woodshop Tycoon, Idle Mine Tycoon, Idle Garage Tycoon).
 *
 *   <script src="../tycoon.js"></script>        before the game's own scripts; gives window.Tycoon
 *   const T = require('../tycoon.js')           the same object in node, for the games' tests
 *
 * It holds only maths and saving. Each game keeps its own state, numbers, save key and look; nothing here knows which
 * game is running, so one game's money can never reach another's.
 *
 * NUMBERS. fmt(n) writes 999, 1.25K, 3.4M, 12B, 1T, then 1aa, 1ab ... 1az, 1ba ... (each step x1000). sci = true on
 * Tycoon switches every game on the page to 1.23e15 style. NaN, Infinity and negatives (where they shouldn't be) are
 * shown as 0 and safe(n) turns them into 0, so a bad value never spreads. Plain JS numbers are exact to 2^53 and
 * reach 1.8e308, past where these games end, so no big-number library is needed; saves store them as plain JSON.
 *
 * UPGRADE COSTS. The cost of the next level when a thing is at level L is cost(c0, g, L) = c0 * g^(L-1)
 * (c0: the first upgrade's price, g: growth per level). Buying n at once costs bulk(c0, g, L, n), the sum of the next
 * n prices (c0*g^(L-1) * (g^n - 1) / (g - 1), or n times the price when g is 1). maxBuy(...) is the most levels the
 * cash covers, checked against bulk() so the price shown is always the price charged. qty(mode, ...) turns the buy
 * button's mode (1, 10, 25, 100, 'next' for the next milestone, 'max') into a level count, capped by maxLevel.
 *
 * MILESTONES. A list of levels like [10, 25, 50, 100, 200, 400, 800]; next(L, list) is the next one above L,
 * passed(L, list) how many are at or below L (so a x2 per milestone is 2^passed, counted once whatever happens).
 *
 * PRESTIGE. prestige(value, unit) = floor(10 * sqrt(value / unit)), unit 1e6 by default ($1M = 10, $100M = 100).
 *
 * SAVING. store(key, version, migrate) gives { load(), save(obj), wipe(), exportText(obj), importText(text) }.
 * save() writes the object (with v and savedAt) to localStorage[key], after moving the last good save to
 * key + ':bak'; load() reads key, falls back to the backup if the main one is missing or broken, runs migrate(obj, v)
 * for older versions, and returns null when there is nothing (or storage is blocked: the game then just plays without
 * saving). exportText / importText are a copy-paste code (base64 JSON) for moving a save between browsers.
 * v is the store's version, or the object's own v where that is higher: a game that numbers its saves itself (Idle Mine
 * Tycoon's are v 3 in a version 1 store) gets its own number back. Until December 2026 the store wrote its version over it,
 * so a save with v 1 can still be one of those newer ones: tell its age from the fields it has.
 *
 * ONE TAB AT A TIME. Two tabs of the same game each hold their own copy of the save, so the older one would write over
 * the newer one's progress (and over cash the player paid for). One line, straight after the game has loaded its save:
 *
 *   var store = T.store('mygame:v2', 1, migrate), saved = store.load();
 *   T.oneTab(store, function () { AU.quiet(true); });      // the function is optional: stop the sound (and the clock)
 *
 * The tab opened last owns the save. From then on store.save() in any older tab writes nothing and returns false, that
 * tab shows "You carried on in another tab" over the game, with a button that reloads the newest save and takes over,
 * and the function runs once, so the game can go quiet. T.stale is true from that moment; a game loop can check it to stop
 * stepping. T.tabOk() looks again right now and says whether this tab still owns the save: tycoon-shop.js asks it before
 * paying anything in, and leaves a purchase on the server for the tab that is really playing.
 * Who owns the save is in localStorage[key + ':tab'], beside the save and not in it, so saves keep their format. Leave
 * store.wipe() and everything else as it is. Where storage is blocked it does nothing.
 *
 * OLD GAMES. Nobody loses a game to a wrong tap: before it starts over (or loads a save code over the game), a game puts the
 * one it had on a shelf, store.shelve(earned), in localStorage[key + ':old']: the last three games that earned anything, 30
 * days each. store.shelf() lists them ({ id, at, m }), store.swap(id, earned) puts one back (the game played until now takes
 * its place, so that can be undone too) and gives the save to load, or null. T.oldGames(store, cls) draws them for the settings
 * page: rows with a button [data-old=id] (cls: its class), or '' when there are none. T.startOver(gone) is the text of the
 * question before a game starts over; gone says what goes, already translated. store.wipe() leaves the shelf alone.
 *
 * OFFLINE. away(lastSeen, now, capSeconds) = how many seconds to pay for, 0 to cap (24 h by default), never negative
 * (a clock set back gives 0). A game pays offline earnings once: it adds the reward, sets its own lastSeen to now and
 * saves straight away, so a reload finds nothing more to pay.
 *
 * SOUND THAT COMES BACK. A phone takes a page's sound away in more ways than one: iPhones "interrupt" it (a call, Siri, the lock
 * screen, another app), sometimes they say it runs while its clock stands still, and they only give it back inside a finished tap.
 *   var snd = T.sound({ ctx: function () { return ctx; }, start: AU.start, quiet: function () { return adPlaying; } });
 * looks after one game's AudioContext: start() is called on the first tap or key (it makes the context), the sound stops while the
 * page is hidden, T.stale is true or quiet() says so, and it is asked for again when the page is back and at every tap until it
 * really runs. Call snd.check() when what quiet() says has changed. A game never calls resume() or suspend() itself.
 *
 * ONE MIXER. All three games send their sound through the same desk, so they are equally loud and a slider does the same in each:
 *   var mix = T.mix(ctx, { sfx: 2, music: 3, amb: 0.7 });   // how loud this game's own sounds have to be made: measured, see _docs/site/tycoon.md
 * mix.sfx, mix.music and mix.amb are where the game plugs its sounds in; mix.set(sfx, music) takes the two sliders (0..1, squared, as
 * ears hear it) and mix.mute(on) is over everything. mix.duck() dips the music for a big moment and lets it come back.
 * mix.again(name, gap, thin) is asked before a sound that comes often: 0 = the last one is under `gap` seconds old, leave it out;
 * otherwise how loud to play it. The more of them in the last second or so, the quieter each, down to 0.3, so forty workers are a
 * murmur and not a wall; mix.bend is a slightly different pitch each time. A limiter at the end keeps any pile under full scale.
 *
 * TURNING THE PHONE. T.onSize(fn) runs fn on every resize, and looks again a few times after it: just after a turn an iPhone still
 * gives the old width and height, and sends nothing when the right ones are there. T.low() is the one test for "the phone is
 * held sideways": wider than high and at most 500 px high (the pages' own is (orientation:landscape) and (max-height:500px)),
 * so a small phone held upright, whose browser leaves it 460 px or so, never gets the sideways layout. T.notch() gives the
 * px the notch and the home bar take: { t, r, b, l }.
 *
 * HIDDEN THINGS (the 3D games). T.skipHidden(scene) stops three.js working out the place of everything that is hidden, every
 * frame: in a late camp that is a third of 2,400 objects. They are placed again in the frame they show. Code that needs the
 * place of a hidden object asks for it as always (getWorldPosition, localToWorld, updateMatrixWorld).
 *
 * STEPPING. stepper(dt, fn) returns a function tick(realSeconds) that calls fn(dt) a whole number of times (at most
 * maxSteps per call, the rest dropped), so the economy runs the same at 20 or 144 frames a second.
 */
(function (root) {
  'use strict';
  var T = {};
  T.sci = false;
  T.stale = false;   // true once a newer tab has taken over this game's save (oneTab)
  T.tabOk = function () { return true; };

  var SUF = ['', 'K', 'M', 'B', 'T'];
  function letters(i) {           // 0 -> aa, 1 -> ab, ... 25 -> az, 26 -> ba
    var a = Math.floor(i / 26), b = i % 26;
    return String.fromCharCode(97 + (a % 26)) + String.fromCharCode(97 + b);
  }
  function safe(n) { return (typeof n === 'number' && isFinite(n) && n > 0) ? n : 0; }
  T.safe = safe;
  // Drop trailing zeros after a decimal point only: '1.50' -> '1.5', '2.00' -> '2', but '140' stays '140'.
  function trim(s) { return s.indexOf('.') >= 0 ? s.replace(/\.?0+$/, '') : s; }

  T.fmt = function (n, digits) {
    if (typeof n !== 'number' || !isFinite(n)) return '0';
    var neg = n < 0; n = Math.abs(n);
    var s;
    if (n < 1000) {
      s = n >= 100 || n === Math.floor(n) ? String(Math.floor(n)) : n >= 10 ? n.toFixed(1).replace(/\.0$/, '') : trim(n.toFixed(2));
    } else if (T.sci && n >= 1e6) {
      var e = Math.floor(Math.log10(n)), m = n / Math.pow(10, e);
      if (m >= 9.995) { m = 1; e++; }
      s = m.toFixed(2) + 'e' + e;
    } else {
      var k = Math.floor(Math.log10(n) / 3), v = n / Math.pow(1000, k);
      if (v >= 999.5) { v = v / 1000; k++; }
      var suf = k < SUF.length ? SUF[k] : letters(k - SUF.length);
      var d = digits == null ? (v >= 100 ? 0 : v >= 10 ? 1 : 2) : digits;
      s = trim(v.toFixed(d)) + suf;
    }
    return (neg ? '-' : '') + s;
  };
  T.money = function (n) { return (n < 0 ? '-$' : '$') + T.fmt(Math.abs(n)); };
  T.time = function (sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    if (h) return h + 'h ' + (m < 10 ? '0' : '') + m + 'm';
    if (m) return m + 'm ' + (s < 10 ? '0' : '') + s + 's';
    return s + 's';
  };

  // ---- upgrade costs
  T.cost = function (c0, g, L) { return c0 * Math.pow(g, Math.max(0, L - 1)); };
  T.bulk = function (c0, g, L, n) {
    if (n <= 0) return 0;
    var first = T.cost(c0, g, L);
    if (Math.abs(g - 1) < 1e-12) return first * n;
    return first * (Math.pow(g, n) - 1) / (g - 1);
  };
  T.maxBuy = function (c0, g, L, cash, cap) {
    cash = safe(cash);
    cap = cap == null ? Infinity : Math.max(0, cap);
    var first = T.cost(c0, g, L);
    if (!(first > 0) || cash < first || cap <= 0) return 0;
    var n = Math.abs(g - 1) < 1e-12 ? Math.floor(cash / first) : Math.floor(Math.log(cash * (g - 1) / first + 1) / Math.log(g));
    n = Math.min(Math.max(0, n), cap);
    while (n > 0 && T.bulk(c0, g, L, n) > cash) n--;          // floating point can be one over
    while (n < cap && T.bulk(c0, g, L, n + 1) <= cash) n++;   // or one under
    return n;
  };
  T.next = function (L, list) { for (var i = 0; i < list.length; i++) if (list[i] > L) return list[i]; return 0; };
  T.passed = function (L, list) { var c = 0; for (var i = 0; i < list.length; i++) if (L >= list[i]) c++; return c; };
  // mode: 1 | 10 | 25 | 100 | 'next' | 'max'. Returns how many levels that button buys now (0 if it can't).
  // For 1/10/25/100 the full count is returned even when unaffordable, so the price can be shown; 'max' is what the
  // cash covers (at least 1 so it can show the next price).
  T.qty = function (mode, c0, g, L, cash, maxLevel, milestones) {
    var room = maxLevel == null ? Infinity : Math.max(0, maxLevel - L);
    if (room <= 0) return 0;
    if (mode === 'max') return Math.max(1, T.maxBuy(c0, g, L, cash, room));
    if (mode === 'next') { var nx = T.next(L, milestones || []); return Math.min(room, nx ? nx - L : 1); }
    return Math.min(room, +mode || 1);
  };

  T.prestige = function (value, unit) { return Math.floor(10 * Math.sqrt(safe(value) / (unit || 1e6))); };

  // ---- offline and stepping
  T.away = function (lastSeen, now, cap) {
    if (!lastSeen || !now) return 0;
    var s = (now - lastSeen) / 1000;
    if (!(s > 0)) return 0;
    return Math.min(s, cap || 86400);
  };
  T.stepper = function (dt, fn, maxSteps) {
    var acc = 0, max = maxSteps || 240;
    return function (real) {
      if (!(real > 0)) return 0;
      acc += Math.min(real, dt * max);
      var n = 0;
      while (acc >= dt && n < max) { fn(dt); acc -= dt; n++; }
      if (n >= max) acc = 0;
      return n;
    };
  };

  // ---- saving
  function ls() { try { return root.localStorage || null; } catch (e) { return null; } }
  function parse(s) { if (!s) return null; try { var o = JSON.parse(s); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
  T.SHELF = { max: 3, days: 30 };   // old games kept after starting over (OLD GAMES, at the top)
  T.store = function (key, version, migrate) {
    function verOf(o) { return typeof o.v === 'number' && isFinite(o.v) && o.v > version ? o.v : version; }
    // the shelf: [{ id, at, m, s }], newest first (s: the save as it was stored). What is too old, or one too many, goes.
    function entry(raw, earned) { return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), m: safe(earned), s: raw }; }
    function shelfRead() {
      var st = ls(), a = null; try { a = parse(st && st.getItem(key + ':old')); } catch (e) {}
      return Array.isArray(a) ? a.filter(function (e) { return e && e.id && typeof e.s === 'string' && !(Date.now() - e.at > T.SHELF.days * 864e5); }).slice(0, T.SHELF.max) : [];
    }
    function shelfWrite(a) {
      var st = ls(); a = a.slice(0, T.SHELF.max); if (!st) return false;
      if (!a.length) { try { st.removeItem(key + ':old'); return true; } catch (e) { return false; } }
      for (; a.length; a.pop()) try { st.setItem(key + ':old', JSON.stringify(a)); return true; } catch (e) {}   // no room: let the oldest go
      return false;
    }
    var api = {
      ok: true,
      key: key,
      load: function () {
        var st = ls(); if (!st) { api.ok = false; return null; }
        var raw, bak;
        try { raw = st.getItem(key); bak = st.getItem(key + ':bak'); } catch (e) { api.ok = false; return null; }
        var o = parse(raw) || parse(bak);
        if (!o) return null;
        if (migrate && (o.v || 0) < version) { try { o = migrate(o, o.v || 0) || o; } catch (e) {} }
        o.v = verOf(o);
        return o;
      },
      save: function (obj) {
        var st = ls(); if (!st) { api.ok = false; return false; }
        obj.v = verOf(obj); obj.savedAt = Date.now();
        var s;
        try { s = JSON.stringify(obj); } catch (e) { return false; }
        try {
          var prev = st.getItem(key);
          if (prev && parse(prev)) try { st.setItem(key + ':bak', prev); } catch (e) { st.removeItem(key + ':bak'); }   // no room for two: the save itself comes first
          st.setItem(key, s);
          api.ok = true; return true;
        } catch (e) { api.ok = false; return false; }
      },
      wipe: function () { var st = ls(); if (!st) return; try { st.removeItem(key); st.removeItem(key + ':bak'); } catch (e) {} },
      shelf: function () { return shelfRead().map(function (e) { return { id: e.id, at: e.at, m: e.m }; }); },
      shelve: function (earned) {
        var st = ls(), raw = null; if (!st || !T.tabOk()) return false;
        try { raw = st.getItem(key); if (!parse(raw)) raw = st.getItem(key + ':bak'); } catch (e) {}
        return !!parse(raw) && safe(earned) > 0 && shelfWrite([entry(raw, earned)].concat(shelfRead()));
      },
      swap: function (id, earned) {
        var st = ls(), list = shelfRead(), it = list.filter(function (e) { return e.id === id; })[0], raw; if (!st || !it || !parse(it.s) || !T.tabOk()) return null;
        try {
          raw = st.getItem(key); st.removeItem(key + ':bak'); st.setItem(key, it.s);
          list = list.filter(function (e) { return e !== it; });
          if (!shelfWrite(parse(raw) && safe(earned) > 0 ? [entry(raw, earned)].concat(list) : list)) { st.setItem(key, raw); return null; }
        } catch (e) { return null; }
        return api.load();
      },
      exportText: function (obj) {
        var copy = {}; for (var k in obj) copy[k] = obj[k];
        copy.v = verOf(copy);
        var s = JSON.stringify(copy);
        try { return (root.btoa ? root.btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, 'utf8').toString('base64')); } catch (e) { return ''; }
      },
      importText: function (text) {
        var s;
        try { s = root.atob ? decodeURIComponent(escape(root.atob(String(text).trim()))) : Buffer.from(String(text).trim(), 'base64').toString('utf8'); } catch (e) { return null; }
        var o = parse(s);
        if (!o) return null;
        if (migrate && (o.v || 0) < version) { try { o = migrate(o, o.v || 0) || o; } catch (e) {} }
        return o;
      }
    };
    return api;
  };

  // ---- the words of starting over, the same in every game (see OLD GAMES at the top)
  var OLD_ES = {
    'Your old games': 'Tus partidas de antes', 'Kept for {n} days after you start over or load another save. The one you play now is kept too.': 'Se guardan {n} días después de empezar de cero o cargar otra partida. La que juegas ahora también se guarda.',
    '{d} · {m} earned': '{d} · {m} ganados', 'Bring it back': 'Recuperarla', 'Your old game is back': 'Tu partida de antes volvió', 'Your old game could not be loaded': 'No se pudo cargar tu partida de antes', 'Start over from nothing?': '¿Empezar de cero?',
    'For {n} days you can still bring this game back, here in Settings.': 'Durante {n} días todavía puedes recuperar esta partida, aquí en Ajustes.', 'Delete my save': 'Borrar mi partida', 'Cancel': 'Cancelar'
  };
  var oldL = null;
  function L(s, v) {
    var B = root.BackRoomLang; if (B && B.add && oldL !== B) { oldL = B; B.add(OLD_ES); }
    return B ? B.t(s, v) : v ? s.replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }) : s;
  }
  T.say = L; T.OLD_ES = OLD_ES;
  T.startOver = function (gone) { return '<p>' + gone + '</p><p><b>' + L('For {n} days you can still bring this game back, here in Settings.', { n: T.SHELF.days }) + '</b></p>'; };
  T.oldGames = function (store, cls) {
    var a = store.shelf(), B = root.BackRoomLang; if (!a.length) return '';
    function day(at) { try { return new Date(at).toLocaleDateString(B ? B.get() : 'en', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return new Date(at).toDateString(); } }
    return '<div style="font-weight:800;margin:12px 0 2px">' + L('Your old games') + '</div><p class="note" style="margin:0 0 4px">' + L('Kept for {n} days after you start over or load another save. The one you play now is kept too.', { n: T.SHELF.days }) + '</p>' +
      a.map(function (e) { return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:6px 0"><span>' + L('{d} · {m} earned', { d: day(e.at), m: T.money(e.m) }) + '</span><button type="button" class="' + (cls || '') + '" data-old="' + e.id + '" style="flex:none" data-no-ad-refresh>' + L('Bring it back') + '</button></div>'; }).join('');
  };

  // ---- sound that comes back, and turning the phone (see the top)
  T.sound = function (o) {
    var doc = root.document, stuck = false, look = 0, later = [];
    function quiet() { return !!(T.stale || doc.hidden || (o.quiet && o.quiet())); }
    function ask(c, how) { try { var p = c[how](); if (p && p.catch) p.catch(function () {}); return p; } catch (e) { return null; } }
    // it says it runs, but does its clock move? If not, stop and start it: now, and again inside the next tap
    function watch(c) {
      if (look) return;
      var t = c.currentTime;
      look = setTimeout(function () {
        look = 0; if (o.ctx() !== c || c.state !== 'running' || quiet()) return;
        stuck = c.currentTime === t; if (stuck) kick(c);
      }, 700);
    }
    function kick(c) { var p = ask(c, 'suspend'); if (p && p.then) p.then(function () { if (!quiet()) ask(c, 'resume'); }, function () {}); else ask(c, 'resume'); }
    function check(tap) {
      var c = o.ctx();
      if (!c) { if (tap === true && !quiet() && o.start) { o.start(); c = o.ctx(); } if (!c) return; }
      if (c.state === 'closed') return;
      if (quiet()) { if (c.state === 'running') ask(c, 'suspend'); return; }
      if (c.state !== 'running') ask(c, 'resume');
      else if (stuck && tap === true) { stuck = false; kick(c); }
      watch(c);
    }
    function back() { later.forEach(clearTimeout); check(); later = doc.hidden ? [] : [300, 1200].map(function (ms) { return setTimeout(check, ms); }); }
    function tap() { check(true); }
    ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(function (k) { root.addEventListener(k, tap, { capture: true, passive: true }); });
    doc.addEventListener('visibilitychange', back);
    ['pageshow', 'focus'].forEach(function (k) { root.addEventListener(k, back); });
    return { check: function () { check(); }, tap: tap };
  };
  T.mix = function (ctx, o) {
    function bus(to, v) { var g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }
    var out = bus(ctx.destination, 1), trim = bus(out, 0.84), lim = ctx.createDynamicsCompressor(), heard = {}, duckT = -9;
    lim.threshold.value = -6; lim.knee.value = 4; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12; lim.connect(trim);
    var dip = bus(lim, 1), m = { sfx: bus(lim, 0), music: bus(dip, 0), amb: bus(lim, 0), bend: 1 };
    function to(g, v, s) { g.gain.setTargetAtTime(v, ctx.currentTime, s); }
    m.set = function (sfx, music) { to(m.sfx, sfx * sfx * (o.sfx || 1), 0.03); to(m.amb, sfx * sfx * (o.amb || 0), 0.1); to(m.music, music * music * (o.music || 1), 0.2); };
    m.mute = function (on) { to(out, on ? 0 : 1, 0.02); };
    m.duck = function () {
      var t = ctx.currentTime, g = dip.gain; if (t - duckT < 0.3) return; duckT = t;
      g.cancelScheduledValues(t); g.setTargetAtTime(0.35, t, 0.04); g.setTargetAtTime(1, t + 0.9, 0.35);
    };
    m.again = function (name, gap, thin) {
      var t = ctx.currentTime, h = heard[name] || (heard[name] = { t: -99, n: 0 }), dt = t - h.t; if (dt < gap) return 0;
      h.n = h.n * Math.exp(-dt / 1.2) + 1; h.t = t; m.bend = Math.pow(2, (Math.random() - 0.5) / 18);
      return Math.max(0.3, 1 / (1 + (thin || 0) * (h.n - 1))) * (0.85 + Math.random() * 0.3);
    };
    return m;
  };
  T.low = function () { return root.innerHeight <= 500 && root.innerWidth > root.innerHeight; };
  T.skipHidden = function (scene) {
    var plain = Object.getPrototypeOf(Object.getPrototypeOf(scene)).updateMatrixWorld;   // Object3D's own, and what cameras and skins add to it stays theirs
    function walk(o, force) {
      if (o.matrixAutoUpdate) o.updateMatrix();
      if (o.matrixWorldNeedsUpdate || force) {
        if (o.matrixWorldAutoUpdate === true) { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); }
        o.matrixWorldNeedsUpdate = false; force = true;
      }
      for (var c = o.children, i = 0, n = c.length; i < n; i++) if (c[i].visible) { if (c[i].updateMatrixWorld === plain) walk(c[i], force); else c[i].updateMatrixWorld(force); }
    }
    // the scene places itself anew every frame, so everything under it is worked out anew too: nothing that comes back is ever in an old place
    scene.matrixAutoUpdate = true; scene.updateMatrixWorld = function (force) { walk(scene, force); };
  };
  // Every material in the scene made ready at once, so turning round for the first time never stops the picture while the
  // graphics card builds one. Hidden things count too. Two that the shadows use can't be asked for that way: the one for
  // things with a picture on them (signs, posters) and the one for many of a thing drawn at once (piles, crowds). So two
  // specks under the ground cast one shadow each. Their materials are kept: throwing them away would throw away what they
  // made ready.
  var specks = null;
  T.warm = function (THREE, renderer, scene, camera) {
    try {
      if (renderer.shadowMap.enabled && !specks) {
        var tx = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), geo = new THREE.PlaneGeometry(1e-4, 1e-4); tx.needsUpdate = true;
        specks = [new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tx })), new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), 1)];
        specks[0].customDepthMaterial = new THREE.MeshDepthMaterial({ map: tx });
        specks.forEach(function (s) {
          s.castShadow = true; s.frustumCulled = false; s.position.y = -50;
          s.onAfterShadow = function () { setTimeout(function () { scene.remove(s); }, 0); };
          scene.add(s);
        });
      }
      renderer.compile(scene, camera);
    } catch (e) {}
  };
  var notchEl = null;
  T.notch = function () {
    var doc = root.document, k = 'env(safe-area-inset-';
    if (!notchEl) { notchEl = doc.createElement('div'); notchEl.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:' + k + 'top) ' + k + 'right) ' + k + 'bottom) ' + k + 'left)'; }
    if (!notchEl.parentNode && doc.body) doc.body.appendChild(notchEl);
    var c = root.getComputedStyle(notchEl), n = function (v) { return parseFloat(v) || 0; };
    return { t: n(c.paddingTop), r: n(c.paddingRight), b: n(c.paddingBottom), l: n(c.paddingLeft) };
  };
  T.onSize = function (fn) {
    var w = root.innerWidth, h = root.innerHeight, later = [];
    function run() { w = root.innerWidth; h = root.innerHeight; fn(); }
    function look() { if (root.innerWidth !== w || root.innerHeight !== h) run(); }
    function again() { later.forEach(clearTimeout); later = [100, 300, 700, 1500].map(function (ms) { return setTimeout(look, ms); }); }
    root.addEventListener('resize', function () { run(); again(); });
    ['orientationchange', 'pageshow'].forEach(function (k) { root.addEventListener(k, function () { look(); again(); }); });
    if (root.visualViewport && root.visualViewport.addEventListener) root.visualViewport.addEventListener('resize', look);
  };

  // ---- one tab at a time (see the top)
  // The phone took the graphics away (a page left in the background, short of memory). three.js draws again by itself when they are
  // given back; what was painted only on the graphics card (Garage's reflections) is not, so `fresh` loads the page again, saved. Not back after
  // six seconds of somebody looking at the page: the page is loaded again too, once a minute at most.
  T.watchGL = function (canvas, save, fresh) {
    var iv = 0, again = function () { var at = 0; try { at = +sessionStorage.getItem('tycoon:gl') || 0; sessionStorage.setItem('tycoon:gl', String(Date.now())); } catch (e) {} if (Date.now() - at < 60000) return; save(); location.reload(); };
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); save(); var n = 0; clearInterval(iv); iv = setInterval(function () { if (document.hidden || ++n < 12) return; clearInterval(iv); again(); }, 500); });
    canvas.addEventListener('webglcontextrestored', function () { clearInterval(iv); if (fresh) again(); });
  };
  T.oneTab = function (store, onStale) {
    var tabKey = store.key + ':tab', me = Date.now().toString(36) + Math.random().toString(36).slice(2, 10), st = ls(), write = store.save, stale = false;
    try { st.setItem(tabKey, me); if (st.getItem(tabKey) !== me) return false; } catch (e) { return false; }   // blocked or full: nothing to guard
    function lost() { try { var o = st.getItem(tabKey); return !!o && o !== me; } catch (e) { return false; } }
    function stop() {
      if (stale) return;
      stale = true; T.stale = true;
      try { if (onStale) onStale(); } catch (e) {}
      cover();
    }
    T.tabOk = function () { if (!stale && lost()) stop(); return !stale; };
    store.save = function (obj) {
      if (!stale && lost()) stop();
      return stale ? false : write(obj);
    };
    if (root.addEventListener && root.document) {
      root.addEventListener('storage', function (e) { if (e.key === tabKey && lost()) stop(); });
      root.addEventListener('pageshow', function () { if (lost()) stop(); });                    // back from the browser's Back button
      root.document.addEventListener('visibilitychange', function () { if (lost()) stop(); });
    }
    return true;
  };
  // The card over an older tab. It covers the game and takes the keyboard, so nothing under it can be played or bought.
  function cover() {
    var doc = root.document; if (!doc || !doc.body) return;
    var L = root.BackRoomLang;
    if (L && L.add) L.add({ 'You carried on in another tab': 'Seguiste en otra pestaña', 'Your newest progress is safe. Play here to load it in this tab.': 'Tu progreso más nuevo está a salvo. Juega aquí para cargarlo en esta pestaña.', 'Play here': 'Jugar aquí' });
    function t(s) { try { return L ? L.t(s) : s; } catch (e) { return s; } }
    var o = doc.createElement('div');
    o.id = 'tycoon-tab'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('data-no-ad-refresh', ''); o.setAttribute('data-noi18n', '');
    o.style.cssText = 'position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;background:rgba(10,14,30,.72);font:600 16px/1.4 Nunito,system-ui,sans-serif;color:#1d2340';
    o.innerHTML = '<div style="background:#fff;border-radius:20px;max-width:360px;width:100%;box-sizing:border-box;padding:22px 20px;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.4)"><h2 style="margin:0 0 8px;font-size:21px;line-height:1.2;color:#1d2340"></h2><p style="margin:0 0 16px;color:#4a5274"></p><button type="button" style="font:800 17px Nunito,system-ui,sans-serif;border:0;border-radius:14px;padding:13px 26px;min-height:48px;cursor:pointer;color:#fff;background:#1f9e55"></button></div>';
    o.querySelector('h2').textContent = t('You carried on in another tab');
    o.querySelector('p').textContent = t('Your newest progress is safe. Play here to load it in this tab.');
    var b = o.querySelector('button'); b.textContent = t('Play here');
    b.addEventListener('click', function () { root.location.reload(); });
    ['pointerdown', 'mousedown', 'touchstart', 'touchmove', 'wheel', 'contextmenu'].forEach(function (k) { o.addEventListener(k, function (e) { e.stopPropagation(); }, { passive: true }); });
    root.addEventListener('keydown', function (e) { if (e.target !== b) { e.preventDefault(); } e.stopImmediatePropagation(); }, true);
    doc.body.appendChild(o);
    try { b.focus(); } catch (e) {}
  }

  /* MENUS THAT STAY FRESH. m = T.menu(box) looks after a panel that is drawn as one piece of HTML.
     m.patch(html) puts what changed (prices, grey or live buttons, bars, countdowns) into what is already there and gives true; no
       button is replaced, so the place scrolled to, the keyboard's button and a tap under way are safe. When a row came or went it
       changes nothing and gives false: then use
     m.redraw(fn), where fn fills the box again: it keeps the place scrolled to and the button the keyboard was on.
     m.held() is true while a finger or a mouse button is down in the box, and for a moment after that or after scrolling: wait. */
  T.menu = function (box) {
    var doc = box.ownerDocument, win = doc.defaultView, IDS = ['data-do', 'data-a', 'data-b', 'data-tj', 'data-buy', 'data-more', 'data-lup', 'data-mk', 'data-pick', 'data-act', 'data-k', 'data-i', 'data-t', 'data-pow', 'data-go', 'data-open', 'data-quick', 'data-on', 'data-mode', 'id'], GO = ['disabled', 'hidden', 'title', 'aria-pressed', 'aria-disabled'];
    var down = false, at = -1e9, lost = null, now = function () { return win.performance.now(); };
    box.addEventListener('pointerdown', function () { down = true; at = now(); }, true);
    ['pointerup', 'pointercancel', 'blur'].forEach(function (k) { win.addEventListener(k, function () { if (down) { down = false; at = now(); } }, true); });
    box.addEventListener('scroll', function () { at = now(); }, { passive: true, capture: true });
    function key(e) { return IDS.map(function (k) { return e.getAttribute(k) || ''; }).join('|'); }
    function same(a, b) {
      var x = a.childNodes, y = b.childNodes, i; if (x.length !== y.length) return false;
      for (i = 0; i < x.length; i++) if (x[i].nodeName !== y[i].nodeName || (x[i].nodeType === 1 && (key(x[i]) !== key(y[i]) || !same(x[i], y[i])))) return false;
      return true;
    }
    function put(a, b) {
      for (var i = 0; i < a.childNodes.length; i++) {
        var p = a.childNodes[i], q = b.childNodes[i], j, k;
        if (p.nodeType !== 1) { if (p.nodeValue !== q.nodeValue) p.nodeValue = q.nodeValue; continue; }
        for (j = 0; j < q.attributes.length; j++) { k = q.attributes[j]; if (p.getAttribute(k.name) !== k.value) p.setAttribute(k.name, k.value); }
        for (j = 0; j < GO.length; j++) if (p.hasAttribute(GO[j]) && !q.hasAttribute(GO[j])) p.removeAttribute(GO[j]);
        put(p, q);
      }
    }
    function buttons() { return Array.prototype.slice.call(box.querySelectorAll('button')); }
    return {
      held: function () { return down || now() - at < 300; },
      patch: function (html) {
        var t = doc.createElement('template'), on = doc.activeElement; t.innerHTML = html;
        if (!same(box, t.content)) return false;
        put(box, t.content);
        if (on && on !== doc.body && box.contains(on) && on.disabled) lost = on;   // a button that turned grey lets go of the keyboard: give it back when it is live again
        else if (lost && !lost.disabled) { if (doc.activeElement === doc.body && box.contains(lost)) lost.focus({ preventScroll: true }); lost = null; }
        return true;
      },
      redraw: function (fn) {
        var on = doc.activeElement, had = on && on !== box && box.contains(on), l = had ? buttons() : [], n = l.indexOf(on), k = had ? key(on) : '', y = box.scrollTop;
        lost = null; fn(); box.scrollTop = y; if (!had) return;
        var m = buttons(), e = m.filter(function (b) { return key(b) === k; })[0];
        if (!e || e.disabled) e = m.slice(Math.max(0, n)).concat(m.slice(0, Math.max(0, n)).reverse()).filter(function (b) { return !b.disabled; })[0];
        if (e) e.focus({ preventScroll: true });
      }
    };
  };

  /* A laptop's trackpad sends its gestures as wheel events. T.trackpad() keeps two of them in the game: a pinch would zoom the whole
     page, and a sideways swipe would send the browser back, out of the game. A row that really scrolls sideways still does, and phones
     are left alone. Call it once everything is loaded. */
  T.canSide = function (el, dx) {
    for (; el && el.nodeType === 1; el = el.parentNode) {
      var room = el.scrollWidth - el.clientWidth;
      if (room > 1 && /auto|scroll/.test(root.getComputedStyle(el).overflowX) && (dx > 0 ? el.scrollLeft < room - 1 : el.scrollLeft > 0)) return true;
    }
    return false;
  };
  T.trackpad = function () {
    var doc = root.document; if (!doc || (root.matchMedia && !root.matchMedia('(any-pointer:fine)').matches)) return;
    function stop(e) { if (e.cancelable) e.preventDefault(); }
    root.addEventListener('wheel', function (e) {
      if (e.ctrlKey || (Math.abs(e.deltaX) > Math.abs(e.deltaY) && !T.canSide(e.target, e.deltaX))) stop(e);
    }, { passive: false });
    if (!('ontouchend' in doc)) ['gesturestart', 'gesturechange'].forEach(function (k) { doc.addEventListener(k, stop, { passive: false }); });   // (Safari's own pinch)
    doc.documentElement.style.overscrollBehaviorX = 'none';
  };
  /* A letter pressed with Cmd (or Ctrl) is the browser's: Cmd+C copies. T.combo(e) says so, and a game leaves that key alone. A Mac also
     never says that a letter was let go while Cmd is down, so a walking key would stay down for ever: T.cmdKey(fn) runs fn, the game's
     own "let go of every key", when Cmd goes down and when it comes up. */
  T.combo = function (e) { return !!(e.metaKey || e.ctrlKey); };
  T.cmdKey = function (fn) {
    ['keydown', 'keyup'].forEach(function (k) { root.addEventListener(k, function (e) { if (e.key === 'Meta' || e.key === 'OS') fn(); }, true); });
  };
  /* Which letter was pressed. `used` holds the letters the game reads ('wasde'). A letter it does not read counts by its place, named as on
     a US keyboard: W, A, S and D stay side by side on a French keyboard (where they are Z, Q, S and D) and on a Russian one, and a Mac's
     Option, which turns W into another sign, cannot leave a walking key down. Every other key comes back as e.key, in small letters. */
  T.letter = function (e, used) {
    var k = String(e.key || '').toLowerCase(), at = /^Key([A-Z])$/.exec(e.code || '');
    if (k.length === 1 && used.indexOf(k) >= 0) return k;
    at = at ? at[1].toLowerCase() : '';
    return at && used.indexOf(at) >= 0 ? at : k;
  };
  /* How much a wheel event zooms (over 1 = further away). A mouse's notch is about 10%, as ever; a trackpad sends dozens of tiny steps a
     second, so each one counts for its size, and a pinch (ctrlKey) for more. */
  T.zoomBy = function (e) {
    var d = (+e.deltaY || 0) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1) * (e.ctrlKey ? 0.01 : 0.00095);
    return Math.exp(Math.max(-0.115, Math.min(0.115, d)));
  };
  /* The names a screen reader says (aria-label) and the hints (title) of buttons inside data-noi18n, which lang.js leaves alone because
     the words on them change all the time. Names a game puts together itself are left as they are. Call it once everything is loaded. */
  T.labels = function () {
    var doc = root.document, B = root.BackRoomLang; if (!doc || !B) return;
    function all() {
      Array.prototype.forEach.call(doc.querySelectorAll('[data-noi18n][aria-label],[data-noi18n][title],[data-noi18n] [aria-label],[data-noi18n] [title]'), function (e) {
        ['aria-label', 'title'].forEach(function (k) {
          var v = e.getAttribute(k), was = e['_en-' + k]; if (!v || (e.closest('.brlb-ranked,.lng-opts,[class^=brlb]'))) return;
          var en = was && was[1] === v ? was[0] : v, now = B.t(en); e['_en-' + k] = [en, now]; if (now !== v) e.setAttribute(k, now);
        });
      });
    }
    all(); doc.addEventListener('backroom:lang', function () { setTimeout(all, 0); });
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else root.Tycoon = T;
})(typeof window !== 'undefined' ? window : globalThis);
