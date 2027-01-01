/*
 * Road Rascals: online rooms and the daily ranking (window.RHNet). The shared Firebase project and rules, as the other
 * games: rooms/cr-<code>/players/<uid>, and each browser writes only its own node, which must keep n, c, x, z, h and ts.
 *
 * Traffic is never sent: every browser works it out from the round's seed and the shared server clock (t0). A player's
 * node carries the last few things they did (`k`, a list of hops with the time of each) rather than where they are, so
 * others replay whole hops, crisp and in order, even when several updates arrive at once. ../netsmooth.js says how far
 * in the past to show each player. Each player decides their own fate; a shove is a request (`sv`) that the pushed
 * player's own browser carries out. The host (whoever has been in the room longest) publishes the round (`hs`) and runs
 * the bots (`bt`, the same hop lists). `hv` is who this browser takes as host, so that a newcomer knows at once.
 *
 * Results are worked out the same way everywhere: a node also carries the tape of its round (`rp`: how far it has got,
 * and every press since the start), and every other browser plays it back with the rules in core.js (R.Judge). Places,
 * times and rows at the end come from there.
 *
 * The daily ranking is one node each in rooms/cr-d<YYYYMMDD>/players/<uid>: { ..., s: rows, ch, rp } where rp is the
 * whole run (see pack() in core.js). Scores are checked by playing them back, so a made-up number never shows. A player's
 * node from an earlier day is taken away the next time they post.
 */
(function () {
  'use strict';
  var R = window.RHCore, CFG = { apiKey: 'AIzaSyDZD_Ku8cixteXfwkDYzGv3GKiZFF8sRSM', authDomain: 'rumblekarts.firebaseapp.com', databaseURL: 'https://rumblekarts-default-rtdb.firebaseio.com', projectId: 'rumblekarts', storageBucket: 'rumblekarts.firebasestorage.app', messagingSenderId: '910009166464', appId: '1:910009166464:web:cb0f8872c8f06749fc9465' };
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/', PRE = 'cr-', MAX = 8, FRESH = 9000, SEND = 70, KEEP = 7;
  var BLOCKED = 'Couldn’t reach the game database. A school or work network may be blocking it. You can still play solo or race the bots.';
  var COLORS = ['#d9382e', '#1c55a8', '#0d6b52', '#c77700', '#7d5bc7', '#c2417a', '#27808a', '#5c5a70'];
  function err(m) { return new Error(m); }
  function script(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { no(err(BLOCKED)); }; document.head.appendChild(s); }); }
  function wait(p, ms) { var t; return Promise.race([p, new Promise(function (_, no) { t = setTimeout(function () { no(err(BLOCKED)); }, ms); })]).then(function (v) { clearTimeout(t); return v; }, function (e) { clearTimeout(t); throw e; }); }
  function name(s) { var v = String(s == null ? '' : s).replace(/[<>\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); return window.NameFilter && NameFilter.clean ? NameFilter.clean(v) : v; }
  function r3(v) { return Math.round((+v || 0) * 1000) / 1000; }
  function parse(s) { if (typeof s !== 'string' || s.length > 9000) return null; try { return JSON.parse(s); } catch (e) { return null; } }
  function num(v, a, b, d) { v = +v; return isFinite(v) ? R.clamp(v, a, b) : d; }

  // ---------------- What a player did, as a short list ----------------
  function Log() { this.a = []; this.s = 0; }
  Log.prototype.add = function (e) { this.s++; this.a.push([this.s].concat(e)); if (this.a.length > KEEP) this.a.shift(); };
  Log.prototype.take = function (p, ev, t) {        // turns the core's events into entries; true if there was one
    var any = false, self = this;
    ev.forEach(function (e) {
      if (e.e === 'hop' || e.e === 'shoved' || e.e === 'fly' || e.e === 'glide') { self.add([r3(t), 'h', r3(p.fx), p.fr, r3(p.tx), p.tr, p.dir, r3(p.hd), p.to, p.toff, e.e === 'fly' ? 1 : e.e === 'glide' ? 2 : 0]); any = true; }
      else if (e.e === 'die') { self.add([r3(t), 'd', p.dk, r3(p.dv), r3(R.posX(p)), p.r]); any = true; }
      else if (e.e === 'back') { self.add([r3(t), 'b', r3(p.x), p.r]); any = true; }
    }); return any;
  };
  var KINDS = { car: 1, bonk: 1, train: 1, splash: 1, swept: 1, lost: 1, sand: 1, sweep: 1 };
  // Another player, replayed. .p is shaped like one of the core's players, so it is drawn and bumped into the same way.
  function Remote(id, x) { this.p = R.newP({ id: id, x: x }); this.p.remote = 1; this.q = []; this.s = 0; this.hT = 0; this.lT = 0; this.lag = window.NetSmooth ? NetSmooth.lag({ start: 120 }) : null; this.ev = []; this.okT = 3; this.free = 0; }
  Remote.prototype.feed = function (list, ts, now) {
    var self = this; if (this.lag && ts) this.lag.note(ts, now); if (!Array.isArray(list)) return;
    list.slice(-KEEP).forEach(function (e) { if (Array.isArray(e) && e[0] > (self.q.length ? self.q[self.q.length - 1][0] : self.s) && isFinite(e[1])) self.q.push(e); });
  };
  // Is this entry something the rules allow from where they are? One hop at a time, no sooner than the last one ended, and
  // no more rows than the time since the last entry leaves room for (the list is short, so a few can be missed).
  Remote.prototype.fair = function (C, e, T) {
    var p = this.p, t = e[1], r0 = p.hop ? p.tr : p.r, i, l, reach = 1 + Math.max(0, t - this.okT) / R.GLIDE, row = function (v) { return typeof v === 'number' && v >= 0 && v <= 9999 && v % 1 === 0; };
    if (typeof t !== 'number' || t > T || t < 2.9) return false;
    if (e[2] === 'd' || e[2] === 'b') { i = e[2] === 'd' ? e[6] : e[4]; if (!row(i) || (i - r0 > reach && !(e[2] === 'b' && i <= p.best))) return false; this.okT = this.free = t; return true; }
    if (e[2] !== 'h') return false;
    for (i = 3; i < 7; i++) if (typeof e[i] !== 'number' || !isFinite(e[i])) return false;
    if (t < this.free - 0.05 || !row(e[4]) || !row(e[6]) || Math.abs(e[5]) > 8.1 || e[4] - r0 > reach) return false;
    if (e[11] === 1) { l = C.lane(e[4]); if (e[6] !== e[4] + 3 || !l.up || !l.up[Math.round(e[3]) + 6]) return false; }
    else if (Math.abs(e[6] - e[4]) > 1 || Math.abs(e[5] - e[3]) > 1.7) return false;
    if (e[9] >= 0) { l = C.lane(e[6]); if (l.k !== 'water' || !l.cars[e[9]]) return false; }
    this.okT = t; this.free = t + num(e[8], 0.08, 0.6, R.HOP); return true;
  };
  Remote.prototype.land = function (C) { var p = this.p; p.hop = 0; p.x = p.tx; p.r = p.tr; p.ride = p.to; p.off = p.toff; p.fly = 0; this.lT = this.hT + p.hd; if (p.r > p.best) p.best = p.r; };
  Remote.prototype.at = function (C, T, t) {        // T: the moment to show them at; t: now (logs are drawn where they are now)
    var p = this.p, e, l; this.ev.length = 0;
    if (this.q.length > 5 && this.q[this.q.length - 1][1] < T - 3) { while (this.q.length > 1) { e = this.q.shift(); this.s = e[0]; if (this.fair(C, e, T) && e[2] === 'h') { p.hop = 0; p.alive = 1; p.x = e[5]; p.r = e[6]; p.ride = -1; p.best = Math.max(p.best, p.r); } } }
    while (this.q.length && this.q[0][1] <= T) {
      e = this.q.shift(); this.s = e[0]; if (!this.fair(C, e, T)) continue; if (p.hop) this.land(C);
      if (e[2] === 'h') { p.alive = 1; p.hop = 1; this.hT = e[1]; p.fx = num(e[3], -9, 9, 0); p.fr = num(e[4], 0, 9999, 0) | 0; p.tx = num(e[5], -9, 9, 0); p.tr = num(e[6], 0, 9999, 0) | 0; p.r = p.fr; p.x = p.fx; p.dir = e[7] & 3; p.hd = num(e[8], 0.08, 0.6, R.HOP); p.to = num(e[9], -1, 60, -1) | 0; p.toff = num(e[10], -4, 4, 0); p.fly = e[11] === 1 ? 1 : 0; p.glide = e[11] === 2 ? 1 : 0; p.sink = 0; this.ev.push('hop'); }
      else if (e[2] === 'd') { p.alive = 0; p.hop = 0; p.dk = KINDS[e[3]] ? e[3] : 'car'; p.dv = num(e[4], -40, 40, 0); p.x = num(e[5], -9, 9, 0); p.r = num(e[6], 0, 9999, 0) | 0; p.dt = t; this.ev.push('die'); }
      else if (e[2] === 'b') { p.alive = 1; p.hop = 0; p.x = num(e[3], -9, 9, 0); p.r = num(e[4], 0, 9999, 0) | 0; p.inv = t + 1; p.ride = -1; this.lT = e[1]; }
    }
    if (p.hop) { p.ht = T - this.hT; if (p.ht >= p.hd) this.land(C); }
    if (!p.hop && p.alive) { l = C.lane(p.r); if (l.k === 'water' && l.cars[p.ride]) p.x = R.carX(l, p.ride, t) + p.off; else if (l.k === 'belt') p.x = R.clamp(p.tx + l.dir * l.v * (T - this.lT), -7.4, 7.4); else if (l.k === 'sand') p.sink = R.clamp((T - this.lT) / l.hold, 0, 1); }
  };

  // ---------------- The connection ----------------
  var N = { on: false, uid: null, db: null, off: 0, room: null, refs: null, j: 0, others: {}, hs: null, amHost: false, host: null, node: null, v: 1, onTick: null, onNode: null, lastKey: '', lastAt: 0, up: true, okAt: 0, cut: false, backAt: 0, tm: 0, tk: 0, ready: null, now: function () { return Date.now() + N.off; } };
  N.name = name; N.Log = Log; N.Remote = Remote; N.COLORS = COLORS; N.MAX = MAX; N.r3 = r3;
  N.init = function () {
    if (N.ready) return N.ready;
    var p = window.firebase && firebase.database ? Promise.resolve() : script(SDK + 'firebase-app-compat.js').then(function () { return script(SDK + 'firebase-auth-compat.js'); }).then(function () { return script(SDK + 'firebase-database-compat.js'); });
    N.ready = wait(p, 20000).then(function () {
      if (!firebase.apps.length) firebase.initializeApp(CFG); var a = firebase.auth();
      return wait(new Promise(function (ok) { var u = a.onAuthStateChanged(function () { u(); ok(); }); }).then(function () { return a.currentUser || a.signInAnonymously(); }), 20000);
    }).then(function () {
      N.uid = firebase.auth().currentUser.uid; N.db = firebase.database();
      return new Promise(function (ok) { setTimeout(ok, 3000); N.db.ref('.info/serverTimeOffset').on('value', function (s) { N.off = +s.val() || 0; ok(); }); });
    });
    N.ready.catch(function () { N.ready = null; }); return N.ready;
  };
  N.count = function (room) { return wait(N.db.ref('rooms/' + room + '/players').once('value'), 10000).then(function (s) { var n = 0; s.forEach(function (c) { var v = c.val(); if (c.key !== N.uid && v && N.now() - (+v.ts || 0) < FRESH) n++; }); return n; }); };
  N.code = function (s) { return String(s || '').toLowerCase().replace(/^#?cr-/, '').replace(/[^a-z0-9-]/g, '').slice(0, 12); };
  // node(): the caller's part of our record
  N.join = function (code, node) {
    var room = PRE + code, K = window.NetKeep;
    return N.init().then(function () { return N.count(room); }).then(function (n) {
      if (n >= MAX) throw err('That room is full. Try another code.');
      var rr = N.db.ref('rooms/' + room); N.room = room; N.others = {}; N.hs = null; N.amHost = false; N.host = null; N.node = node; N.j = N.now(); N.lastKey = ''; N.up = true; N.okAt = Date.now(); N.cut = false; N.backAt = 0; N.seat = {}; N.ackAt = 0; N.inAt = N.tickAt = Date.now();
      N.refs = { players: rr.child('players'), me: rr.child('players/' + N.uid) }; N.on = true;
      return wait(K && K.enter ? K.enter(N.refs, N.uid, N.build(), MAX, N.now(), FRESH) : N.refs.me.set(N.build()), 10000).catch(function (e) { N.on = false; N.refs = null; N.room = null; throw err(e && e.full ? 'That room is full. Try another code.' : BLOCKED); });
    }).then(function () {
      var r = N.refs, up = function (s) { if (s.key !== N.uid) got(s.key, s.val()); };
      if (K) r.keep = K.hold(r.me); else r.me.onDisconnect().remove();      // netkeep.js puts the entry back after a lost connection
      r.con = N.db.ref('.info/connected'); r.onCon = function (s) { N.up = s.val() === true; if (N.up) N.okAt = Date.now(); }; r.con.on('value', r.onCon);
      r.players.on('child_added', up); r.players.on('child_changed', up); r.players.on('child_removed', function (s) { delete N.others[s.key]; });
      clearInterval(N.tm); clearInterval(N.tk); N.tm = setInterval(function () { if (!N.amHost || performance.now() - N.lastAt > SEND * 2) N.send(); }, SEND); N.tk = setInterval(tick, 250);
      try { history.replaceState(null, '', '#' + room); } catch (e) {}
      return new Promise(function (ok) { setTimeout(function () { tick(); ok(); }, 350); });
    });
  };
  N.leave = function () {
    clearInterval(N.tm); clearInterval(N.tk);
    if (N.refs) { var r = N.refs; try { r.players.off(); if (r.con) r.con.off('value', r.onCon); if (r.keep) window.NetKeep.leave(r.me, r.keep); else { r.me.onDisconnect().cancel(); r.me.remove(); } } catch (e) {} }
    N.refs = null; N.room = null; N.on = false; N.others = {}; N.hs = null; N.amHost = false; N.host = null; N.cut = false;
    try { if (/^#cr-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  };
  N.build = function () { var o = N.node ? N.node() : {}; o.j = N.j; o.v = N.v; o.hv = N.host || ''; o.ts = Math.round(N.now()); if (N.amHost && N.hs) o.hs = JSON.stringify(N.hs); return o; };
  N.send = function (force) {
    if (!N.on || !N.refs) return; if (N.up === false || Date.now() - N.okAt > FRESH - 1000) N.j = N.now();      // away: back of the line, as somebody else is host by now
    var o = N.build(), t = o.ts, key, at = performance.now(); o.ts = 0; key = JSON.stringify(o); o.ts = t;
    if (!force && key === N.lastKey && at - N.lastAt < 1500) return; N.lastKey = key; N.lastAt = at; N.refs.me.set(JSON.parse(JSON.stringify(o))).then(function () { N.okAt = Date.now(); N.ackAt = N.ackAt || N.okAt; }, function () {});
  };
  // Whoever has been here longest is the host, and each page goes by when it saw somebody arrive. Only a page that couldn't
  // have seen it (just here, just back, or asleep) takes the time they give, and then listens to who the others say it is.
  function looking() { var at = Date.now(); return N.cut || !N.ackAt || at - N.ackAt < 1500 || at - N.tickAt > 3000; }
  function seat(uid, dj) {
    var now = N.now(), at = Date.now(), s = N.seat[uid], k, q; dj = Math.min(dj, now);
    if (s) { if (dj > s.j) s.j = dj; return s.j; }          // a place only ever moves back
    if (looking()) { N.seat[uid] = { j: dj, at: at }; return dj; }
    s = N.seat[uid] = { j: now - dj < 8000 ? dj : now, at: at }; if (at - N.inAt > 3000) s.j = Math.max(s.j, N.j + 1);
    for (k in N.seat) { q = N.seat[k]; if (k !== uid && N.others[k] && now - N.others[k].ts < FRESH && at - q.at > 3000) s.j = Math.max(s.j, q.j + 1); }
    return s.j;
  }
  function ask() {                 // two or more agree on a host: everybody else sits behind them
    var now = N.now(), c = {}, k, o, top = null, n = 1, j, a = [];
    for (k in N.others) { o = N.others[k]; if (o.hv && now - o.ts < FRESH) c[o.hv] = (c[o.hv] || 0) + 1; }
    for (k in c) if (c[k] > n) { top = k; n = c[k]; } else if (c[k] === n) top = null;
    if (!top || (top !== N.uid && (!N.others[top] || now - N.others[top].ts >= FRESH))) return;
    j = top === N.uid ? N.j : N.others[top].j; if (top !== N.uid && N.j <= j) N.j = j + 1;
    for (k in N.others) if (k !== top && N.others[k].j <= j) a.push(N.others[k]);
    a.sort(function (p, q) { return p.j - q.j; }).forEach(function (p, i) { p.j = j + 1 + i; if (N.seat[p.uid]) N.seat[p.uid].j = p.j; });
  }
  function got(uid, v) {
    if (!v || typeof v !== 'object') return;
    var o = N.others[uid] || (N.others[uid] = { uid: uid }); o.n = name(v.n) || 'Guest'; o.ch = num(v.ch, 0, 63, 0) | 0; o.ts = Math.min(num(v.ts, 0, 1e14, 0), N.now() + 1000); o.dj = num(v.j, 0, 1e14, 0); o.j = seat(uid, o.dj); o.hv = String(v.hv || '').slice(0, 128); o.rd = String(v.rd || ''); o.v = num(v.v, 1, 99, 1) | 0; v.rp = /^(\d{1,7})\.([0-9a-zA-Z]*)$/.exec(typeof v.rp === 'string' && v.rp.length < 24100 ? v.rp : ''); o.rp = v.rp ? [+v.rp[1], v.rp[2]] : null;
    o.hs = v.hs ? cleanHS(parse(v.hs)) : null; o.k = parse(v.k); o.sv = parse(v.sv); o.bt = parse(v.bt); if (N.onNode) N.onNode(o);
  }
  // The host's round, checked field by field so that a broken host can't stop anyone's game.
  function cleanHS(h) {
    if (!h || typeof h !== 'object') return null;
    var who = function (a, bots) { return (Array.isArray(a) ? a : []).slice(0, MAX).filter(Array.isArray).map(function (e) { return [String(e[0]).slice(0, 128), name(e[1]) || 'Guest', num(e[2], 0, 63, 0) | 0]; }); };
    return { ph: h.ph === 'run' || h.ph === 'end' ? h.ph : 'lobby', id: String(h.id || '').slice(0, 24), mode: h.mode === 'stand' ? 'stand' : 'race', seed: num(h.seed, 0, 4294967295, 1) >>> 0, w: num(h.w, 0, 4, 0) | 0, v: num(h.v, 1, 99, 1) | 0, t0: num(h.t0, 0, 1e14, 0), bots: h.bots ? 1 : 0, el: who(h.el), bl: who(h.bl), nx: num(h.nx, 0, 1e14, 0),
      rk: (Array.isArray(h.rk) ? h.rk : []).slice(0, MAX).filter(Array.isArray).map(function (e) { return [String(e[0]).slice(0, 128), name(e[1]) || 'Guest', num(e[2], 0, 63, 0) | 0, String(e[3] == null ? '' : e[3]).slice(0, 12)]; }) };
  }
  // The newest rules everyone here has. A copy of the page from before there were two sets sends no v, which counts as 1.
  N.rules = function () { return N.humans().reduce(function (v, e) { return Math.min(v, e.me ? N.v : e.v || 1); }, N.v); };
  N.humans = function () { var a = [{ uid: N.uid, j: N.j, me: 1 }], k, o; for (k in N.others) { o = N.others[k]; if (N.now() - o.ts < FRESH) a.push(o); } return a.sort(function (p, q) { return p.j - q.j || (p.me ? p.j : p.dj || 0) - (q.me ? q.j : q.dj || 0) || (p.uid < q.uid ? -1 : 1); }); };
  // Without a connection nobody can be heard, so nothing is decided (N.cut) until the room has been heard from again: whoever was
  // host stays it on this screen, and nobody takes over the bots because everybody else looks gone.
  function tick() {
    if (!N.on) return; var at = Date.now(), h, was, o, look = looking(); N.tickAt = at;
    if (N.up === false || at - N.okAt > 5000) { N.cut = true; N.backAt = 0; }
    else if (N.cut) { N.backAt = N.backAt || at; if (at - N.backAt > 3000 || (at - N.backAt > 400 && N.humans().length > 1)) { N.cut = false; N.ackAt = at; look = true; } }
    if (N.cut) { if (N.onTick) N.onTick(false); return; }
    if (look) ask();
    h = N.humans()[0]; was = N.amHost;
    if (h.uid !== N.uid && N.host && N.host !== h.uid) N.hs = null;
    N.amHost = h.uid === N.uid; if (!N.amHost) { o = N.others[h.uid]; if (o && o.hs) N.hs = o.hs; } N.host = h.uid;
    if (N.onTick) N.onTick(N.amHost && !was);
  }

  // ---------------- The daily ranking ----------------
  N.day = function (ms) { var d = new Date(ms == null ? N.now() : ms); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
  // check(rp) gives the rows of a run, as below: a better row that is still good stays, one that can't be played back any more doesn't
  N.postDay = function (day, o, check) {
    return N.init().then(function () {
      var old = null; try { old = localStorage.getItem('roadhop:posted'); } catch (e) {} if (/^\d{8}$/.test(old) && +old > day && +old <= N.day()) return; if (old && old !== String(day) && /^\d{8}$/.test(old)) N.db.ref('rooms/' + PRE + 'd' + old + '/players/' + N.uid).remove().catch(function () {});
      try { localStorage.setItem('roadhop:posted', String(day)); } catch (e) {}
      var me = N.db.ref('rooms/' + PRE + 'd' + day + '/players/' + N.uid);
      return me.once('value').then(function (s) { var v = s.val(); if (v && v.s > o.s && check(String(v.rp || '')) >= v.s) return;      // the same player did better in another tab or on another device
        return me.set({ n: name(o.n) || 'Guest', c: COLORS[o.ch % 8], x: 0, z: 0, h: 0, ts: Math.round(N.now()), s: o.s, ch: o.ch, rp: o.rp }); });
    });
  };
  // Two runs with the same presses at the same moments (give or take a 40th of a second) are one run.
  function same(a, b) {
    var i = 0, j = 0, n = 0, m = Math.min(a.length, b.length); if (m < 24) return String(a) === String(b);
    while (i < a.length && j < b.length) { if (a[i] === b[j] && Math.abs(a[i + 1] - b[j + 1]) <= 3) { n += 2; i += 2; j += 2; } else if (a[i + 1] <= b[j + 1]) i += 2; else j += 2; }
    return n >= m * 0.7;
  }
  // The day's best, each checked by playing it back a little at a time (so the page never stalls). check(rp) gives its rows.
  var played = {};                                       // rows each run really got to, so a run is played back once however often the ranking opens
  N.listDay = function (day, check) {
    return N.init().then(function () { return wait(N.db.ref('rooms/' + PRE + 'd' + day + '/players').once('value'), 10000); }).then(function (s) {
      var a = [], out = [], bad = 0, i = 0, n = 0, spent = 0, from = Date.UTC(day / 10000 | 0, (day / 100 | 0) % 100 - 1, day % 100), most = (N.now() - from) / 1000 + 60;
      s.forEach(function (c) { var v = c.val(); if (v && typeof v.rp === 'string' && v.rp.length < 20000 && v.s > 0 && v.s < 5000) a.push({ uid: c.key, n: name(v.n) || 'Guest', s: Math.floor(v.s), ch: num(v.ch, 0, 63, 0) | 0, ts: num(v.ts, 0, 1e14, 0), rp: v.rp, me: c.key === N.uid }); });
      a.sort(function (p, q) { return q.s - p.s; });
      function one(e) {
        var g = R.unpack(e.rp), sum = 0, j, q; if (!g) return false;
        for (j = 1; j < g.length; j += 2) g[j] = sum += g[j];
        sum *= R.STEP; if (sum > most || e.s > sum / R.GLIDE + 20) return false;      // longer than the day so far, or too many rows for its length
        q = day + e.rp; if (!(q in played)) { n++; played[q] = check(e.rp); } if (played[q] < e.s) return false;
        if (e.ts < from + sum * 1000 - 60000) e.ts = Infinity; e.g = g;
        for (j = 0; j < out.length; j++) { q = out[j]; if (same(q.g, g)) { if (!q.me && (e.me || e.ts < q.ts)) out[j] = e; return true; } }
        out.push(e); return true;
      }
      return new Promise(function (ok) {
        (function go() {
          var t = performance.now(), more = function () { return i < a.length && out.length < 10 && n < 3000 && spent < 15000; }; while (more() && performance.now() - t < 10) if (!one(a[i++])) bad++;
          spent += performance.now() - t; if (more()) setTimeout(go, 12); else ok({ list: out.sort(function (p, q) { return q.s - p.s; }), all: a.length - bad });
        })();
      });
    });
  };
  window.RHNet = N;
})();
