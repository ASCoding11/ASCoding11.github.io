/*
 * Wet Paint: the line between the players of an online round (WP.net). It only carries things; what they mean is js/online.js.
 *
 * WHERE. The site's shared Firebase project signs everybody in without a name; the rooms themselves are on the game relay
 * (../netrelay.js, ../netrelay-config.js), under rooms/wp-<code>:
 *   players/<uid>   { n: name, j: when they came in, sd: 't' or 'g' (the side they want), ts, aw: 1 while their tab is hidden, tb: which tab,
 *                     rid: the round they are in, s: where they are and what they are doing (js/online.js), wr: a guard's outfit, nw: 1 in their first rounds,
 *                     rd: the round they are in, all of it, as text, dn: 1 once it is over for them, ks: the log entries that are theirs,
 *                     ok, no: those of others that their screen found possible, or not (js/online.js, settle), or: who was here before whom, as they saw it }.
 *                   Only that player can write it. It goes when they leave, or some seconds after their line drops.
 *   round           the round that is on, or the last one: { id, t0, seed, ids, tw: the twist, close, sides: { uid: 't' or 'g' }, over }, written by the host. What counts is
 *                   the one in the players' own entries (rd); this copy is for somebody who comes back to an empty room
 *   log/<round id>  what has happened in it, one entry each, never changed: { k: what, u: who, t: when, ... }. An entry's name is worked out from
 *                   what it says (name_), and whoever wrote it has that name in their own ks, so each one is known to be theirs and whole
 * A message of a few thousand letters makes the relay hang up, so nothing longer than PIECE goes out in one.
 *
 *   net.ready()                   load what is needed and sign in (a Promise). Nothing is fetched before this
 *   net.join(code, me), net.leave()
 *   net.count(code)               how many are in that room
 *   net.now()                     the clock everybody shares, in ms
 *   net.set({ ... })              change your own entry (null takes a field away)
 *   net.here()                    everybody in the room, you included, the longest there first: [{ uid, n, sd, j, aw, rid, ts, s, wr, me }]
 *   net.deaf(t)                   was your own line down around t?
 *   net.steady()                  does the server answer you? Only somebody it answers may say that others have gone (js/online.js, look)
 *   net.host()                    is it you? Whoever has been in the room longest
 *   net.start(round), net.over(why)     (your own rd and dn are set by js/online.js)
 *   net.follow(id), net.push(e, loose)   the log of a round (push takes one entry or a list, and gives their names back;
 *                                 `loose` ones are not put in ks: another entry of yours has to name them)
 *   net.said(uid, key)            is that entry theirs?
 *   net.adopt(keys)               entries of yours that this page does not remember (it was closed and opened again): named in ks once more
 *   net.had                       the round you were in when this page closed, if you are back in the same room
 *   net.on                        what to call: { people(), gone(uid), moved(uid, player), lists(), round(r), log(key, e), line(up) }
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var WP = window.WP, PREFIX = 'wp', HERE = 14000, BEAT = 1500, ANSWER = 5000, SDK = 'https://www.gstatic.com/firebasejs/10.12.2/', SITE = '/e63334287a3deaa3/';
  var CONFIG = { apiKey: 'AIzaSyDZD_Ku8cixteXfwkDYzGv3GKiZFF8sRSM', authDomain: 'rumblekarts.firebaseapp.com', databaseURL: 'https://rumblekarts-default-rtdb.firebaseio.com', projectId: 'rumblekarts',
    storageBucket: 'rumblekarts.firebasestorage.app', messagingSenderId: '910009166464', appId: '1:910009166464:web:cb0f8872c8f06749fc9465' };      // the site's shared project, as every online game here uses it
  var BLOCKED = 'Could not reach the game server. A school or work network may be blocking it.', nothing = function () {};
  var db = null, uid = null, off = 0, refs = null, others = {}, mine = {}, sent = 0, beat = 0, up = true, wait = null, info = null, late = 0, tab = null, shut = false, answered = -1e9, holes = [], DEAF = 2500, seen = {}, said = [], place = 0, MEMO = 'wetpaint:said';      // answered: when the server last confirmed something you wrote
  var N = WP.net = { PIECE: 1500, MAX: 8, room: null, round: null, uid: null, up: true, on: {} };

  function limit(p, ms, why) { var t; return Promise.race([p, new Promise(function (_, no) { t = setTimeout(function () { no(new Error(why || BLOCKED)); }, ms); })]).then(function (v) { clearTimeout(t); return v; }, function (e) { clearTimeout(t); throw e; }); }
  function script(src) { return new Promise(function (yes, no) { var s = document.createElement('script'); s.src = src; s.onload = yes; s.onerror = function () { no(new Error(BLOCKED)); }; document.head.appendChild(s); }); }
  function each(list, f) { return list.reduce(function (p, x) { return p.then(function () { return f(x); }); }, Promise.resolve()); }
  function call(name, a, b) { (N.on[name] || nothing)(a, b); }
  try { tab = sessionStorage.getItem('wetpaint:tab'); if (!tab) sessionStorage.setItem('wetpaint:tab', tab = Math.random().toString(36).slice(2, 8)); } catch (e) { tab = Math.random().toString(36).slice(2, 8); }

  N.clean = function (s) { s = String(s === undefined || s === null ? '' : s).replace(/[^\p{L}\p{N} _.'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14); return window.NameFilter ? window.NameFilter.clean(s) : s; };
  N.now = function () { return Date.now() + off; };
  N.ready = function () {
    if (wait) return wait;
    wait = limit(each(['app', 'auth', 'database'].map(function (n) { return SDK + 'firebase-' + n + '-compat.js'; }).concat(['netsmooth', 'colyseus', 'netrelay', 'netrelay-config'].map(function (n) { return SITE + n + '.js'; }), window.NameFilter ? [] : ['/namefilter.js']), script), 40000).then(function () {
      if (!firebase.apps.length) firebase.initializeApp(CONFIG); var a = firebase.auth();
      return limit(new Promise(function (yes) { var stop = a.onAuthStateChanged(function () { stop(); yes(); }); }).then(function () { return a.currentUser || a.signInAnonymously(); }), 25000);
    }).then(function () {
      uid = N.uid = firebase.auth().currentUser.uid; db = NetRelay.database(firebase.database(), window.RELAY_ROOMS);
      db.ref('.info/serverTimeOffset').on('value', function (s) { if (!late) off = s.val() || 0; });
    }); wait.catch(function () { wait = null; }); return wait;
  };
  function path(code) { return db.ref('rooms/' + PREFIX + '-' + code); }
  function fresh(v) { return !!v && N.now() - (+v.ts || 0) < HERE; }
  N.count = function (code) { return limit(path(code).child('players').once('value'), 10000).then(function (s) { var n = 0; s.forEach(function (c) { if (c.key !== uid && fresh(c.val())) n++; }); return n; }); };

  // ---- who was here first. When somebody came in is what the others saw, not what they say: those already here when you arrive are put in the
  // order most of them agree on, and anybody later comes after them
  function before(list) {
    function one(a, b) { var n = 0; list.forEach(function (p) { var l = text(p.v.or, 80).split(','), i = l.indexOf(a.id.slice(0, 8)), j = l.indexOf(b.id.slice(0, 8)); if (i >= 0 && j >= 0) n += i < j ? 1 : -1; }); return n || +b.v.j - +a.v.j || (a.id < b.id ? 1 : -1); }
    list.forEach(function (a) { a.won = list.filter(function (b) { return b !== a && one(a, b) > 0; }).length; });
    var t = 0; list.sort(function (a, b) { return b.won - a.won || a.v.j - b.v.j; }).forEach(function (a) { t = Math.max(Math.min(+a.v.j || 0, N.now()), t + 1); seen[a.id + '/' + a.v.j] = t; }); return t + 1;
  }
  function came(id, j) { var k = id + '/' + j; return seen[k] = seen[k] || Math.min(Math.max(j, N.now() - 10000), N.now()); }
  // whoever drops out and comes back can stand in two places: here where they were, and behind somebody who came in meanwhile on that one's screen.
  // Each two go the way those who saw both come in have it, and nobody counts for their own place
  function agree() {
    var l = N.here(), ids = l.map(function (p) { return p.uid.slice(0, 8); }), o = l.map(function (p) { return p.o; }), won = {}, next, i;
    l.forEach(function (a, i) { l.slice(i + 1).forEach(function (b, n) {
      var sum = 0, votes = 0, third = false, w, first;
      l.forEach(function (p, k) {
        if (k > i + 1 + n) return; var v = p.me ? ids : (p.or || '').split(','), x = v.indexOf(ids[i]), y = v.indexOf(ids[i + 1 + n]); if (x < 0 || y < 0 || p === (x < y ? a : b)) return;
        votes++; w = p === a || p === b || third ? 1 : 1.5; if (w > 1) third = true; sum += x < y ? w : -w;      // (of the others, the one who has been here longest weighs a little more, so there is no tie)
      });
      if (!sum) sum = votes && a.uid > b.uid ? -1 : 1; first = sum > 0 ? a : b; won[first.uid] = (won[first.uid] || 0) + 1;      // (each lets the other go first: by name)
    }); });
    next = l.slice().sort(function (a, b) { return (won[b.uid] || 0) - (won[a.uid] || 0) || l.indexOf(a) - l.indexOf(b); }); if (next.every(function (p, i) { return p === l[i]; })) return;
    for (i = 1; i < o.length; i++) o[i] = Math.max(o[i], o[i - 1] + 1);
    next.forEach(function (p, i) { if (p.me) place = o[i]; else { p.o = o[i]; seen[p.uid + '/' + p.j] = o[i]; } });
  }
  function text(v, most) { return typeof v === 'string' ? v.slice(0, most) : ''; }
  function add(o, s) { s.split(',').forEach(function (k) { if (k) o[k] = true; }); return o; }
  // ---- what this page has said and which round it is in, for when it is loaded again
  function keep() { try { sessionStorage.setItem(MEMO, JSON.stringify({ room: N.room, ks: said, rd: mine.dn ? '' : mine.rd || '' })); } catch (e) {} }
  function kept(code) { try { var m = JSON.parse(sessionStorage.getItem(MEMO)); if (m && m.room === code && Array.isArray(m.ks)) return m; } catch (e) {} return { ks: [], rd: '' }; }
  // an entry's name: 53 bits of what it says, whatever order that comes in
  function name_(e) {
    var s = Object.keys(e).sort().map(function (k) { return k + '=' + e[k]; }).join('|'), a = 0xdeadbeef, b = 0x41c6ce57, i, c;
    for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return 'k' + (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }

  N.join = function (code, me) {
    var room = path(code); return limit(room.child('players').once('value'), 10000).then(function (s) {
      var n = 0, own = null, list = [], old; s.forEach(function (c) { var v = c.val(); if (c.key === uid) own = v; else if (fresh(v)) { n++; list.push({ id: c.key, v: v }); } });
      if (n >= N.MAX) throw new Error('That room is full. Try another code.');
      if (own && own.tb && own.tb !== tab && N.now() - (+own.ts || 0) < 5000) throw new Error('You are already in this room in another tab.');
      others = {}; seen = {}; place = before(list); if (own && own.tb === tab && +own.j) place = +own.j; old = kept(code); said = old.ks.slice(-60); N.had = old.rd; N.room = code; N.round = null; mine = { ks: said.join(',') || null, n: me.n, sd: me.sd, wr: me.wr || null, nw: me.nw || null, j: own && own.tb === tab && +own.j ? +own.j : Math.round(N.now()), tb: tab }; refs = { room: room, players: room.child('players'), me: room.child('players/' + uid), round: room.child('round'), log: null };
      return limit(whole(), 10000);
    }).then(function () {
      function node(s) { if (s.key !== uid) hear(s.key, s.val()); }
      refs.players.on('child_added', node); refs.players.on('child_changed', node); refs.players.on('child_removed', function (s) { if (s.key === uid) { if (refs) whole(); return; } if (others[s.key]) { delete others[s.key]; call('gone', s.key); call('people'); } });
      refs.round.on('value', function (s) { var v = s.val(); N.round = v && typeof v === 'object' && v.id ? v : null; call('round', N.round); });
      var was = false; up = N.up = true; info = function (s) { var on = !!s.val(); if (on && !up) whole(); if ((was || on) && on !== up) { up = N.up = on; call('line', on); } was = was || on; }; db.ref('.info/connected').on('value', info);
      clearInterval(beat); beat = setInterval(function () { if (refs && performance.now() - sent > BEAT) N.set({}); agree(); var l = N.here().map(function (p) { return p.uid.slice(0, 8); }).join(','); if (refs && l !== mine.or) N.set({ or: l }); call('people'); }, 1000); setTimeout(clock, 1500); call('people');
    });
  };
  // your whole entry, at the start and whenever the room has lost it, and its removal should your line drop
  // (what you believe and what not goes after it, on its own: together they could be more than one message may hold)
  function whole() {
    var o = {}, v = {}, k; for (k in mine) if (mine[k] !== null && mine[k] !== undefined) (k === 'ok' || k === 'no' ? v : o)[k] = mine[k]; o.ts = Math.round(N.now()); sent = performance.now();
    var p = refs.me.set(o).then(heard); refs.me.onDisconnect().remove(); if (Object.keys(v).length) N.set(v); return p;
  }
  function heard() { var p = performance.now(); if (answered > 0 && p - answered > DEAF) { holes.push([N.now() - p + answered, N.now()]); holes = holes.slice(-20); } answered = p; }
  // was your own line down around t? Then what you did not hear says nothing about anybody else
  N.deaf = function (t) { var d = performance.now() - answered; return (d > DEAF && t > N.now() - d - 1500) || holes.some(function (h) { return t > h[0] - 1500 && t < h[1] + 1500; }); };
  N.steady = function () { return !!refs && up && performance.now() - answered < ANSWER; };      // (something is written every BEAT, so an answer is never far off. `up` alone is not enough: a line can go silent without closing)
  N.set = function (o) { if (!refs || shut) return; for (var k in o) mine[k] = o[k]; o.ts = Math.round(N.now()); sent = performance.now(); if ('rd' in o || 'dn' in o || 'ks' in o) keep(); refs.me.update(o).then(heard, nothing); };
  // the server's clock, once the page has stopped loading: written and read back, the quickest of four
  function clock() {
    var best = null; if (!refs) return; var r = refs.me.child('t'); each([1, 2, 3, 4], function () { var a = Date.now(); return r.set({ '.sv': 'timestamp' }).then(function () { var b = Date.now(); return r.once('value').then(function (s) { var v = s.val(); if (typeof v === 'number' && (!best || b - a < best[0])) best = [b - a, v - (a + b) / 2]; }); }); }).then(function () { if (best && best[0] < 800) { off = Math.round(best[1]); late = 1; } if (refs) r.remove().catch(nothing); }, nothing);
  }
  function hear(id, v) {
    if (!v || typeof v !== 'object' || !+v.j) return; var p = others[id], fresh_ = !p; if (!p) p = others[id] = { uid: id };
    p.n = N.clean(v.n) || 'Player'; p.sd = v.sd === 'g' ? 'g' : 't'; p.j = +v.j; p.aw = !!v.aw; p.or = text(v.or, 80); p.rid = String(v.rid || ''); p.ts = Math.min(+v.ts || 0, N.now() + 5000); p.s = typeof v.s === 'string' ? v.s.slice(0, 80) : ''; p.wr = typeof v.wr === 'string' ? v.wr.slice(0, 20) : ''; p.nw = !!v.nw; p.o = came(id, p.j); p.rd = text(v.rd, 1200); p.dn = !!v.dn; if (fresh_) { p.rd0 = p.rd; p.ks = {}; p.raw = ''; }
    var l = [text(v.ks, 1000), typeof v.ok === 'string' ? v.ok.slice(0, 1400) : null, typeof v.no === 'string' ? v.no.slice(0, 600) : null], raw = l.map(String).join('/') + '/' + p.rd + p.dn;      // (no ok or no at all: it is still on its way)
    if (raw !== p.raw) { p.raw = raw; if (Object.keys(p.ks).length > 2000) p.ks = {}; add(p.ks, l[0]); p.ok = l[1] === null ? p.ok || {} : add({}, l[1]); p.no = l[2] === null ? p.no || {} : add({}, l[2]); raw = null; }
    call('moved', id, p); if (fresh_) call('people'); if (raw === null) call('lists');
  }
  N.here = function () {
    if (!refs) return []; var l = [{ uid: uid, n: mine.n, sd: mine.sd, j: mine.j, o: place, aw: document.hidden, rid: mine.rid || '', ts: N.now(), wr: mine.wr, nw: !!mine.nw, me: true }], k; for (k in others) if (fresh(others[k])) l.push(others[k]);
    return l.sort(function (a, b) { return a.o - b.o || (a.uid < b.uid ? -1 : 1); });
  };
  N.who = function (id) { return id === uid ? { uid: uid, n: mine.n, me: true } : others[id] || null; };
  N.host = function () { var l = N.here(); return !!l.length && !!l[0].me; };
  N.start = function (r) { if (!refs) return Promise.resolve(); refs.room.child('log').remove().catch(nothing); return refs.round.set(r); };
  N.over = function (why) { if (refs) refs.round.child('over').set(why).catch(nothing); };
  N.follow = function (id) { if (!refs) return; if (refs.log) refs.log.off(); refs.log = id ? refs.room.child('log/' + id) : null; if (refs.log) refs.log.on('child_added', function (s) { var e = s.val(); if (e && typeof e === 'object' && name_(e) === s.key) call('log', s.key, e); }); };
  // (your own ks first, so that whoever gets the entry already knows it is yours)
  N.push = function (l, loose) {
    if (!refs || !refs.log) return []; var log = refs.log, keys; l = [].concat(l);
    keys = l.map(function (e) { e.u = uid; e.t = e.t || Math.round(N.now()); return name_(e); }); if (!loose) { said = said.concat(keys).slice(-60); N.set({ ks: said.join(',') }); }
    l.forEach(function (e, i) { log.child(keys[i]).set(e).catch(nothing); }); return keys;
  };
  N.adopt = function (keys) { var l = keys.filter(function (k) { return said.indexOf(k) < 0; }).concat(said).slice(-60); if (l.join() === said.join()) return; said = l; N.set({ ks: said.join(',') }); };
  N.said = function (id, key) { return id === uid ? said.indexOf(key) >= 0 : !!(others[id] && others[id].ks[key]); };
  N.leave = function () {
    clearInterval(beat); if (info && db) try { db.ref('.info/connected').off('value', info); } catch (e) {} info = null;
    if (refs) { var r = refs; refs = null; try { r.players.off(); r.round.off(); if (r.log) r.log.off(); r.me.onDisconnect().cancel(); r.me.remove(); } catch (e) {} } N.room = null; N.round = null; others = {}; mine = {};
  };
  document.addEventListener('visibilitychange', function () { if (refs) N.set({ aw: document.hidden ? 1 : null }); });
  // (a closing page is told it is hidden after this: writing that would leave half an entry behind, and a reload would take it for another tab)
  window.addEventListener('pagehide', function () { shut = true; if (refs) try { refs.me.remove(); } catch (e) {} });
  window.addEventListener('pageshow', function (e) { shut = false; if (e.persisted && refs) whole(); });
})();
