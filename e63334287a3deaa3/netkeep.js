/*
 * netkeep.js: keeps a player in their online room through a bad connection, and tells them when it is gone.
 *
 * The parts:
 *
 *   NetKeep.line(up)          The "Connection lost. Reconnecting…" notice. netrelay.js calls it for every game on the
 *                             game relay (netrelay-config.js loads this file); hold() calls it for the others.
 *   NetKeep.hold(me)          For games whose rooms are straight on Firebase (rooms/<prefix>-<code>/players/<uid>).
 *                             Call it right after joining, instead of me.onDisconnect().remove(). It returns a function:
 *                             give that to leave() when leaving the room.
 *   NetKeep.enter(refs, uid, node, max, now)
 *                             Joins a room with a limit: writes the entry and then counts who was there before it. The
 *                             count before joining can't see somebody who presses Join at the same moment. When max others
 *                             were first it takes the entry away again and fails with an error e that has e.full. refs has
 *                             me and players; now is the room's time in ms, the one the entries' ts is in.
 *   NetKeep.leave(me, stop, bye)
 *                             Leaves the room: stops hold() and takes the entry away. bye: the player left on purpose, so
 *                             the entry says bye: 1 first, and the others needn't wait to see if they come back.
 *                             (bye can also be the fields to write, with bye: 1 among them.)
 *   NetKeep.alone(typed, n)   "Nobody else is here yet. Check the room code…", for somebody who typed a wrong one: any code
 *                             opens a room, so they would wait in an empty one without a word. Called right after joining,
 *                             by the games that say nothing themselves. typed: the room's code; one that wasn't typed by
 *                             hand on this visit (made up by the game, filled in, from an invite) can't be a wrong one, and
 *                             then nothing is said. n(): how many others are in the room, or -1 when this page has left it.
 *   NetKeep.carry(room, uid, match), NetKeep.carried(room, uid)
 *                             For games where one page runs the match for both: takes the match through a reload of that
 *                             page. carry() when the page goes (pagehide); carried() when it joins again, which gives the
 *                             match back if it is the same room and player and not too long ago, or null; carry() with
 *                             nothing once it has been used. It is kept with the tab, so a closed tab takes it along.
 *   NetKeep.brief(ref, data)  Writes an event the others act on once, and takes it away again a few seconds later, also when
 *                             this page is closed or loses its signal in the meantime.
 *
 * Why hold() is needed: when a connection drops, Firebase removes the player's entry (that is what onDisconnect does),
 * and it does so only once per connection. A game that isn't told comes back without its name, colour and join time, or
 * can't write at all, and is left behind as a ghost the next time it goes. So on every reconnect hold() asks for the
 * removal again and puts the whole entry back; it does the same if the old connection is only noticed as dead later on.
 * While there is no connection it keeps just the newest state instead of queueing hundreds of old positions.
 *
 * hold() also sends less: of an entry the game writes with me.set() or me.update(), only what differs from the one that is
 * there goes out (diff below). The entry everybody reads is the same as if it had been written whole.
 *
 * What is written is the same entry the game writes itself, so pages that are still open from before work with it.
 */
(function (G) {
  'use strict';
  if (G.NetKeep) return;

  // ---------------- The notice ----------------
  var SHOW_AFTER = 2500, el = null, showT = 0, hideT = 0, shown = false, isUp = true;
  function text(up) {
    var es = false;
    try { es = !!G.BackRoomLang && G.BackRoomLang.get() === 'es'; } catch (e) {}
    return up ? (es ? 'De nuevo en línea' : 'Back online') : (es ? 'Sin conexión. Reconectando…' : 'Connection lost. Reconnecting…');
  }
  function paint(words) {
    var d = G.document;
    if (!d || !d.body) return;
    if (!el) {
      el = d.createElement('div'); el.id = 'netKeep'; el.setAttribute('role', 'status'); el.setAttribute('translate', 'no');
      el.style.cssText = 'position:fixed;left:16px;right:16px;top:calc(env(safe-area-inset-top,0px) + 10px);width:fit-content;margin:0 auto;z-index:2147483000;' +
        'max-width:100%;box-sizing:border-box;padding:7px 14px;border-radius:8px;background:#1b1d21;color:#fff;' +
        'font:600 14px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center;letter-spacing:0;text-transform:none;' +
        'box-shadow:0 2px 10px rgba(0,0,0,.35);pointer-events:none;transition:opacity .2s;opacity:0';
    }
    // Inside whatever is full screen, or it would be hidden behind it.
    var home = d.fullscreenElement || d.webkitFullscreenElement || d.body;
    if (home.tagName === 'CANVAS' || home.tagName === 'VIDEO') home = d.body;
    if (el.parentNode !== home) home.appendChild(el);
    el.textContent = words; void el.offsetWidth; el.style.opacity = '1';
  }
  function hide() { if (el) { el.style.opacity = '0'; setTimeout(function () { if (!shown && !lonely && el.parentNode && el.style.opacity === '0') el.parentNode.removeChild(el); }, 300); } }
  // up: is this page connected to its room? Short blips (under 2.5 s) are never mentioned.
  function line(up) {
    up = !!up;
    if (up === isUp) return;
    isUp = up; clearTimeout(showT); clearTimeout(hideT);
    if (!up) showT = setTimeout(function () { together(); shown = true; paint(text(false)); }, SHOW_AFTER);
    else if (shown) { shown = false; paint(text(true)); hideT = setTimeout(hide, 1600); }
  }
  // Left the room: nothing to reconnect to.
  function quiet() { together(); isUp = true; shown = false; clearTimeout(showT); clearTimeout(hideT); hide(); }

  // ---------------- Nobody else here ----------------
  // After three seconds alone, for twelve seconds, or until somebody comes in. Not for public rooms, where nobody typed a
  // code, nor for a party's (party.js makes those), where the others are on their way.
  var aloneT = 0, lonely = false, NO_CODE = /^((ctf-)?pub-|p[a-hjkmnp-z2-9]{6}$)/;
  // The last few things typed on this page, box by box. A game may cut a code short, write it in capitals or leave its own
  // prefix out ("br-damp-482").
  var typedIn = [], plain = function (v) { return String(v || '').toLowerCase().replace(/[^a-z0-9]/g, ''); };
  if (G.document && G.document.addEventListener) G.document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || typeof t.value !== 'string' || t.type === 'password') return;
    typedIn = typedIn.filter(function (b) { return b.t !== t; }).slice(-7);
    typedIn.push({ t: t, v: plain(t.value) });
  }, true);
  function byHand(code) { code = plain(code); return !!code && typedIn.some(function (b) { return b.v.indexOf(code) >= 0; }); }
  function together() { clearInterval(aloneT); if (lonely) { lonely = false; hide(); } }
  function alone(typed, n) {
    together();
    typed = String(typed || '').trim().toLowerCase();
    if (NO_CODE.test(typed) || !byHand(typed)) return;
    var s = 0;
    aloneT = setInterval(function () {
      var c; try { c = n(); } catch (e) { c = -1; }
      if (c !== 0 || ++s >= 15) { together(); return; }
      if (s < 3 || lonely || !isUp || shown) return;
      var es = false;
      try { es = !!G.BackRoomLang && G.BackRoomLang.get() === 'es'; } catch (e) {}
      lonely = true; clearTimeout(hideT);
      paint(es ? 'Aún no hay nadie más aquí. Revisa el código de la sala con tus amigos o espéralos aquí.'
        : 'Nobody else is here yet. Check the room code with your friends, or wait for them here.');
    }, 1000);
  }

  // ---------------- Firebase rooms ----------------
  // What every entry has from the moment its player joins. One that lacks something it had is not the player's own any more.
  var CORE = ['n', 'c', 'x', 'z', 'h', 'ts', 'j'];
  var isObj = function (v) { return v !== null && typeof v === 'object'; };
  // Firebase keeps no empty lists or objects: they are the same as nothing.
  function none(v) { return v === null || v === undefined || isObj(v) && Object.keys(v).every(function (k) { return none(v[k]); }); }
  function same(a, b) {
    if (a === b) return true;
    if (none(a) || none(b)) return none(a) && none(b);
    if (!isObj(a) || !isObj(b) || '.sv' in b) return false;      // '.sv': "the time now", which is never the same
    return Object.keys(a).every(function (k) { return same(a[k], b[k]); }) && Object.keys(b).every(function (k) { return k in a || none(b[k]); });
  }
  // What has to be written to turn was into v, by path ({ ts: 5, 'g/p/2': 7 }). all: what v lacks goes too. A list is the same
  // to Firebase as an object with the keys 0, 1, 2. A part goes whole where that is shorter than its changes one by one.
  function diff(was, v, all, at, out) {
    Object.keys(v).forEach(function (k) {
      var a = was[k], b = v[k], d;
      if (same(a, b)) return;
      if (isObj(a) && isObj(b) && !none(b) && !('.sv' in b)) {
        d = diff(a, b, true, at + k + '/', {});
        if (JSON.stringify(d).length < JSON.stringify(b).length + at.length + k.length) { for (k in d) out[k] = d[k]; return; }
      }
      out[at + k] = none(b) ? null : b;
    });
    if (all) Object.keys(was).forEach(function (k) { if (!(k in v) && !none(was[k])) out[at + k] = null; });
    return out;
  }
  // b on top of a, as a new object. An update may name a part by its path ('ev/e5'), which a set refuses: it goes to its place.
  function mix(a, b) {
    var o = {}, k, v, i, part;
    for (k in a) o[k] = a[k];
    for (k in b) {
      v = b[k]; i = k.indexOf('/');
      if (i > 0) { part = {}; part[k.slice(i + 1)] = v; k = k.slice(0, i); v = mix(isObj(o[k]) ? o[k] : {}, part); }
      if (v === null || v === undefined) delete o[k]; else o[k] = v;
    }
    return o;
  }
  function find(v, at) { at.split('/').forEach(function (k) { v = isObj(v) && k in v ? v[k] : null; }); return v; }

  // Firebase's free plan allows a hundred connections at once, for the whole site, and a page that is back in its menu after a
  // match needs none. So from the first room on, the page's connection is closed when nobody here is in a room and nothing has
  // been asked for REST_MS. The next ref() opens it, before anything is sent. (The pages with netrelay.js do this themselves.)
  var REST_MS = 20000, rooms = 0, uses = 0, restT = 0, asleep = false, base = null, baseRef = null;
  function awake() { uses++; clearTimeout(restT); if (asleep) { asleep = false; base.goOnline(); } }
  function idle() { clearTimeout(restT); if (base && !rooms) restT = setTimeout(rest, REST_MS); }
  // A save may still be on its way over a bad line, and closing would leave it waiting. The server answers in order, so one
  // harmless question first: with its answer, everything before it has been answered too. A slow answer: try again later.
  function rest() {
    var at = Date.now(), n = uses, then = function () {
      if (n !== uses || rooms) return;
      if (Date.now() - at > 3000) idle(); else { asleep = true; base.goOffline(); }
    };
    baseRef.call(base, 'rooms/none/players/none').onDisconnect().cancel().then(then, then);
  }
  function wire() {
    if (base || G.NetRelay || G.Party || !G.firebase) return;
    var db = G.firebase.database();
    if (db && db.ref) { base = db; baseRef = db.ref; db.ref = function () { awake(); idle(); return baseRef.apply(db, arguments); }; }
  }
  function busy() { rooms++; wire(); awake(); }

  function hold(me) {
    busy();
    // Firebase's own signal, asked for from me: a page with netrelay.js would get the game relay's from its database object.
    var on = true, conn = me.root.child('.info/connected'), online = true, been = false;
    var last = null;                 // the entry as it was when it was last whole
    var wait = null;                 // writes made while there was no connection, as one
    var backAt = 0, backT = 0, sent = 0, kicks = 0, kickAt = 0, offAt = 0, offs = 0, watchT = 0, tickAt = Date.now();
    var set = me.set, update = me.update;
    var was = null;                  // the entry as Firebase has it now; null when it isn't whole, and then a write has to be
    var newest = null;               // the newest the game gave of everything it writes
    var era = 0;                     // how many times the entry went out whole
    var refused = 0;                 // how many writes were refused as only the changes and taken as the game gave them
    function whole(v) { return isObj(v) && !!last && CORE.every(function (k) { return !(k in last) || (k in v); }); }
    function stamp(v) { if ('ts' in v) v.ts = G.firebase.database.ServerValue.TIMESTAMP; return v; }

    // Each write that is still waiting for Firebase's answer; none answered for a while means a dead connection.
    function track(p) { if (!sent) sent = Date.now(); p.then(function () { sent = 0; kicks = 0; if (on && online) line(true); }, function () { sent = 0; }); return p; }
    function entire(v) { era++; return set.call(me, v); }
    function put(v) { last = v; return track(entire(stamp(mix(v, {})))); }
    function later(v, whole) {
      if (!wait) { wait = { v: last || {} }; wait.p = new Promise(function (res, rej) { wait.res = res; wait.rej = rej; }); wait.p.catch(function () {}); }
      wait.v = whole ? mix(v, {}) : mix(wait.v, v);
      return wait.p;
    }
    function answer(p, cb) { if (typeof cb === 'function') p.then(function () { cb(null); }, function (e) { cb(e); }); return p; }
    // Writes only the changes. Null when it has to go as the game gave it. was comes from Firebase, never from the game: the
    // game may go on changing the very objects it gave us.
    // An answer takes a moment, and several writes can be on their way when the entry is taken away; all of them are refused
    // then. So a refused one never sends its own old values again. If the entry went out whole since, it is in there, or
    // something newer is. If not, the newest goes: whole, at once or with back(). Refused with the entry still there: the
    // newest of what it held, as the game gave it. Three times taken that way: these rules don't take the short form, no more.
    function less(v, all) {
      if (!was || refused > 2) return null;
      var d = diff(was, v, all, '', {}), at = era;
      if (!Object.keys(d).length) return null;
      return update.call(me, d).catch(function (e) {
        if (!on || !online) throw e;
        if (at !== era || !was && !all) return;
        var there = !!was, o = {}, k;
        if (!all) for (k in v) o[k] = find(newest, k);
        return (all ? entire(newest) : update.call(me, o)).then(function () { if (there) refused++; });
      });
    }
    me.set = function (v, cb) {
      if (!on || !isObj(v)) return track(set.call(me, v, cb));
      if (!online) return answer(later(v, true), cb);
      newest = last = mix(v, {});
      var p = less(v, true);
      return answer(track(p || entire(v)), cb);
    };
    me.update = function (v, cb) {
      if (!on || !isObj(v)) return track(update.call(me, v, cb));
      if (!online) return answer(later(v, false), cb);
      newest = mix(newest || {}, v);
      if (!was && last) last = mix(last, v);         // for back(), which is about to put it whole again
      return answer(track(less(v, false) || update.call(me, v)), cb);
    };

    function back() {
      if (!on || !last) return;
      backAt = Date.now();
      me.onDisconnect().remove();
      var w = wait; wait = null;
      var p = put(w ? w.v : last);
      if (w) p.then(w.res, w.rej); else p.catch(function () {});
    }
    var seen = me.on('value', function (s) {
      var v = s.val();
      if (!on || !online) return;
      if (!last ? isObj(v) : whole(v)) { last = was = v; return; }
      was = null;
      // Our entry was taken away, or only bits of it are there: usually our own old connection, noticed late. The bits are
      // our own writes that have no answer yet. last has them already, and has them whole: a bit can be one item of a list.
      if (!last) return;
      clearTimeout(backT); backT = setTimeout(function () { if (on && online) back(); }, Math.max(0, backAt + 1000 - Date.now()));
    });
    var state = conn.on('value', function (s) {
      var up = s.val() === true;
      if (!on || up === online && been) return;
      if (!been && !up) return;       // the first answer, before the connection is known
      online = up; line(up); offAt = up ? 0 : Date.now(); if (up) offs = 0;
      if (up && been) { clearTimeout(backT); sent = 0; back(); }
      been = true;
    });
    me._held = me._held || 1;        // (this one is held already: see standIn)
    me.onDisconnect().remove();

    // A connection can die without saying so, and a browser may take a minute to notice. Tell the player after a few
    // seconds, and start a new connection when nothing has been answered for 12 (then 24, then 48, for a very slow line).
    watchT = setInterval(function () {
      var t = Date.now(), asleep = t - tickAt > 5000; tickAt = t;
      if (asleep) { if (sent) sent = t; return; }
      // Without a connection Firebase waits longer and longer between its own tries (half a minute after a 30 second drop).
      // Start it afresh after 8 seconds, then 8, 16, 24 and every 32, so that a line too slow to connect in 8 still gets there.
      if (!online && been && t - offAt > 8000 * Math.max(1, Math.min(4, offs))) { offs++; offAt = t; try { var d0 = G.firebase.database(); d0.goOffline(); d0.goOnline(); } catch (e) {} }
      if (!online || !sent) return;
      if (t - sent > 4000) line(false);
      if (t - sent > 12000 * Math.pow(2, Math.min(2, kicks)) && t - kickAt > 12000) { kicks++; kickAt = t; sent = t; try { var db = G.firebase.database(); db.goOffline(); db.goOnline(); } catch (e) {} }
    }, 1500);

    return function stop() {
      if (!on) return;
      on = false; me._held = 0; clearInterval(watchT); clearTimeout(backT);
      me.off('value', seen); conn.off('value', state);
      me.set = set; me.update = update;
      if (wait) { wait.res(); wait = null; }
      quiet();
      rooms--; idle();
    };
  }

  // The goodbye and the removal must not go out together: whoever reads the room may then only see that the entry is gone,
  // which is what a lost connection looks like too, and wait for a player who isn't coming back. So the entry goes a moment
  // after the goodbye has arrived. Until then Firebase still takes it away if this page closes.
  var BYE_MS = 250, BRIEF_MS = 5000;
  function leave(me, stop, bye) {
    var on = true, last = null;
    // The entry goes first. A page that is closing may get only one of the two out, and with the cancel alone the server would
    // keep the entry for ever.
    function out() { try { me.remove().catch(function () {}); me.onDisconnect().cancel().catch(function () {}); } catch (e) {} }
    function look(s) { last = s.val(); }
    function go(no) {
      if (!on) return;
      on = false; me.off('value', look); G.removeEventListener('pagehide', go);
      if (no === true || !last || last.bye) out();     // no bye in it any more: this page is back in the room already (true: it was refused)
    }
    if (stop) stop();
    wire(); idle();          // also after a room that was full: that page never got as far as hold()
    if (!bye) { out(); return; }
    me.update(bye === true ? { bye: 1 } : bye).then(function () { setTimeout(go, BYE_MS); }, function () { go(true); });
    me.on('value', look);
    G.addEventListener('pagehide', go);
  }

  // An event the others act on once (a hit, a serve) and that is taken away again after BRIEF_MS. The server is told first to
  // take it away when this page's connection ends, or a page closed within those seconds leaves it in the room for good.
  function brief(ref, data) {
    var end = ref.onDisconnect();
    end.remove().catch(function () {});
    ref.set(data).catch(function () {});
    setTimeout(function () { ref.remove().catch(function () {}); end.cancel().catch(function () {}); }, BRIEF_MS);
  }

  // Two people can press Join for the last seat at the same moment: each counts the room before the other's entry is in it,
  // and both get in. So the entry goes in with the server's own time on it (sa), and the page then reads the room once more.
  // Of two entries the later one always finds the earlier one there, and only the page that came last steps out again. An
  // entry without that time was here before: the game has written over it since, or an older page wrote it. Whatever the game
  // writes while the page is still looking waits its turn, or the time would be gone before the others have seen it.
  // Two entries can have the very same millisecond. Then the lower uid goes first, but the page that was really first may not
  // have the other entry yet and can't know that it lost. So the page that got the last seat looks again a moment later.
  // When the room turned out to be full it fails with an error that has full: true, and the entry is on its way out again.
  // `live` is how old an entry may be in the game's own count; both counts have to see the same players.
  var LOOK_MS = 4000, JOIN_MS = 9000;      // no answer in this time: in. The games give up on a join after 10 s
  var AGAIN_MS = 250;                      // the relay sends on what has changed every 50 ms
  function enter(refs, uid, node, max, now, live) {
    var me = refs.me, set = me.set, update = me.update, line = [], t0 = Date.now(), v = { sa: { '.sv': 'timestamp' } };
    function wait(f) { return function () { var a = arguments; return new Promise(function (res) { line.push(function () { res(f.apply(me, a)); }); }); }; }
    function free(full) {
      me.set = set; me.update = update;
      if (!full) { line.forEach(function (f) { f(); }); return; }
      leave(me, null, true);
      var e = new Error('full'); e.full = true; throw e;
    }
    function ahead(s) {
      var all = (s && s.val()) || {}, at = (isObj(all[uid]) && all[uid].sa) || Infinity, t = now + Date.now() - t0;
      return Object.keys(all).filter(function (k) {
        var o = all[k];
        return k !== uid && isObj(o) && !o.bye && t - (+o.ts || 0) < (live || SEEN_MS) && (!o.sa || o.sa < at || (o.sa === at && k < uid));
      }).length;
    }
    function look() {     // no answer: in, as the first count said
      return new Promise(function (res) { setTimeout(res, Math.max(0, Math.min(LOOK_MS, JOIN_MS - (Date.now() - t0)))); refs.players.once('value').then(res, function () { res(); }); });
    }
    Object.keys(node).forEach(function (k) { v[k] = node[k]; });
    var sent = me.set(v);
    me._held = 1;                    // not hold() yet (see standIn)
    var gone = me.onDisconnect().remove(); if (gone) gone.catch(function () {});      // the page may close while it is still looking
    me._held = 0;
    me.set = wait(set); me.update = wait(update);
    return sent.then(look).then(function (s) {
      return ahead(s) !== max - 1 ? s : new Promise(function (res) { setTimeout(res, AGAIN_MS); }).then(look);
    }).then(function (s) { return free(ahead(s) >= max); }, function (e) { free(false); throw e; });
  }

  var CARRY = 'netkeep-match', CARRY_MS = 60000;      // longer than anybody waits for a player who is gone
  function carry(room, uid, match) {
    try { if (match) sessionStorage.setItem(CARRY, JSON.stringify({ room: room, uid: uid, at: Date.now(), match: match })); else sessionStorage.removeItem(CARRY); } catch (e) {}
  }
  // With `found` (the players in the room, by uid) and `now` (the room's clock) the match also has to have its other player,
  // match.opp. The match gets `v`: their entry, or match.them (saved with it) while theirs is gone with their connection. If
  // theirs is old or gone and somebody else is in the room, there is no match any more.
  var SEEN_MS = 10000;                                // an entry older than this is somebody whose connection is gone
  function carried(room, uid, found, now) {
    var r = null; try { r = JSON.parse(sessionStorage.getItem(CARRY)); } catch (e) {}
    if (!(isObj(r) && isObj(r.match) && r.room === room && r.uid === uid && Math.abs(Date.now() - r.at) < CARRY_MS)) return null;
    var m = r.match; if (!found) return m;
    function here(k) { return isObj(found[k]) && now - (+found[k].ts || 0) < SEEN_MS; }
    if (!here(m.opp) && Object.keys(found).some(function (k) { return k !== uid && here(k); })) return null;
    m.v = isObj(found[m.opp]) ? found[m.opp] : m.them;
    if (isObj(m.v) && m.v === m.them) m.v.ts = 0;     // not here now
    return isObj(m.v) ? m : null;
  }

  // The games on the game relay don't call hold(): the relay keeps a player's place itself. With the relay switched off, or one
  // game taken off it (netrelay-config.js), their rooms are straight on Firebase and they need it just as much. Every one of
  // them asks, once it is in, for its entry to go when the connection ends, and takes that back when it leaves. So on
  // Firebase's own refs that is where hold() starts and stops. The relay's refs are another kind: with the relay on, nothing
  // changes. SHARED: what isn't a game's room (the Online list, ratings, queues) looks after itself.
  var SHARED = /^(ol|lb|pt|elo)-|-(queue|ratings)$/, asked = {};      // asked: how often each entry's clean-up was asked for
  function standIn() {
    var D = G.firebase && G.firebase.database, P = D && D.Reference && D.Reference.prototype, real = P && P.onDisconnect;
    if (!real || P._standIn) return;
    P._standIn = true;
    P.onDisconnect = function () {
      var me = this, od = real.call(me), room = me.parent && me.parent.key === 'players' && me.parent.parent, remove = od.remove, cancel = od.cancel;
      if (!room || SHARED.test(room.key)) return od;
      var id = room.key + '/' + me.key;
      od.remove = function (cb) { asked[id] = (asked[id] || 0) + 1; if (!me._held) { me._held = 1; me._held = hold(me); } return remove.call(od, cb); };
      // They cancel first and take the entry out after it. A page that is closing may get only the first of the two out, and
      // that would leave the entry there for ever. So the cancel waits its turn; not needed if they joined again meanwhile.
      od.cancel = function (cb) {
        var stop = me._held, at = asked[id]; me._held = 0; if (typeof stop === 'function') stop();
        return new Promise(function (ok) { setTimeout(function () { ok(asked[id] === at ? cancel.call(od, cb) : null); }, 0); });
      };
      return od;
    };
  }
  function relay() {                 // (netrelay-config.js calls this when it finds this file there already)
    var R = G.NetRelay, open = R && R.database;
    if (!open || open._standIn) return;
    R.database = function () { standIn(); return open.apply(R, arguments); };      // (Firebase itself is there by then)
    R.database._standIn = true; standIn();
  }
  relay();

  G.NetKeep = { relay: relay, line: line, quiet: quiet, hold: hold, leave: leave, enter: enter, alone: alone, carry: carry, carried: carried, brief: brief };
})(typeof window !== 'undefined' ? window : globalThis);
