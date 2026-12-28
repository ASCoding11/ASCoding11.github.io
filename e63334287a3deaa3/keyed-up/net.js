/*
 * Keyed Up online: window.KUNet. Firebase Realtime Database through the site's game relay (netrelay.js), the same project
 * and rules as every other game here; with the relay off it is Firebase's own database and nothing else changes.
 * Every player writes only their own node rooms/ku-<code>/players/<uid>:
 *   n name, c colour, x z h (0, the rules want them), ts heartbeat, j join time, hc typing handicap "<w>.<s>.<n>",
 *   p race progress "<raceId>|<letters>|<wrong>|<finish ms>|<right>|<all>", rm rematch request (race id),
 *   and from the host only rs (the round state as JSON) with he (host number, the newest host wins).
 * The election is Puffer Party's.
 */
(function () {
  'use strict';
  var CONFIG = {
    apiKey: 'AIzaSyDZD_Ku8cixteXfwkDYzGv3GKiZFF8sRSM', authDomain: 'rumblekarts.firebaseapp.com', databaseURL: 'https://rumblekarts-default-rtdb.firebaseio.com',
    projectId: 'rumblekarts', storageBucket: 'rumblekarts.firebasestorage.app', messagingSenderId: '910009166464', appId: '1:910009166464:web:cb0f8872c8f06749fc9465'
  };
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/', PREFIX = 'ku', LIVE_MS = 12000, MAX = 8;
  var BLOCKED = 'Couldn\'t reach the game server. If you\'re on a school or work network it may be blocking it. Practice still works.';

  function withTimeout(p, ms, msg) { var t; return Promise.race([p, new Promise(function (_, rej) { t = setTimeout(function () { rej(new Error(msg)); }, ms); })]).finally(function () { clearTimeout(t); }); }
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error(BLOCKED)); }; document.head.appendChild(s); }); }

  var Net = {
    PREFIX: PREFIX, LIVE_MS: LIVE_MS, MAX: MAX, BLOCKED: BLOCKED,
    ready: false, uid: null, db: null, offset: 0, room: null, refs: null, isPublic: false, j: 0, others: new Map(), hbT: 0, rsStr: '', loaded: false, beat: 0, joinedAt: 0, linked: true, up: 0, upT: 0,
    // set by the game: node(uid, value), gone(uid), mine() (what my node always carries), tick() (once a second)
    on: { node: function () {}, gone: function () {}, mine: function () { return {}; }, tick: function () {} },
    now: function () { return Date.now() + this.offset; },
    // ok, heard, asOf: tell a page that lost its own signal from others who left (NetRelay.keepUp in netrelay.js fills them in on every join)
    ok: Infinity, heard: function () {}, asOf: function () { return this.now(); },

    init: async function () {
      if (this.ready) return;
      if (!window.firebase || !firebase.database) {
        await loadScript(SDK + 'firebase-app-compat.js'); await loadScript(SDK + 'firebase-auth-compat.js'); await loadScript(SDK + 'firebase-database-compat.js');
      }
      if (!firebase.apps.length) firebase.initializeApp(CONFIG);
      try {
        await withTimeout((function (a) { return new Promise(function (r) { var s = a.onAuthStateChanged(function () { s(); r(); }); }).then(function () { return a.currentUser || a.signInAnonymously(); }); })(firebase.auth()), 12000, BLOCKED);
      } catch (err) {
        var c = err && err.code || '';
        throw new Error(/network-request-failed/.test(c) || (err && err.message) === BLOCKED ? BLOCKED : 'Couldn\'t sign in to the game server.');
      }
      this.uid = firebase.auth().currentUser.uid;
      this.db = window.NetRelay ? NetRelay.database(firebase.database(), window.RELAY_ROOMS) : firebase.database();
      var self = this;
      await new Promise(function (res) { setTimeout(res, 3000); self.db.ref('.info/serverTimeOffset').once('value', function (s) { self.offset = s.val() || 0; res(); }); });
      this.db.ref('.info/serverTimeOffset').on('value', function (s) { self.offset = s.val() || 0; });
      // Back after a lost connection: the server took our node away, so all of it goes up again.
      this.db.ref('.info/connected').on('value', function (s) { var up = !!s.val(), was = self.linked; self.linked = up; if (up && !was) self.again(); });
      this.linked = true;
      this.ready = true;
    },

    base: function () { return Object.assign({ x: 0, z: 0, h: 0, ts: Math.round(this.now()), j: this.j }, this.on.mine()); },

    count: async function (room) {
      var s = await this.db.ref('rooms/' + room + '/players').once('value'), n = 0, self = this;
      s.forEach(function (c) { var v = c.val(); if (c.key !== self.uid && v && self.now() - (+v.ts || 0) < LIVE_MS) n++; });
      return n;
    },

    // The busiest public room that still has space.
    quickRoom: async function () {
      await this.init();
      var self = this, rooms = [1, 2, 3, 4].map(function (i) { return PREFIX + '-pub-' + i; });
      var res = await withTimeout(Promise.all(rooms.map(function (r) { return self.count(r).catch(function () { return -1; }); })), 10000, BLOCKED);
      var bi = -1, bn = -1;
      res.forEach(function (n, i) { if (n >= 0 && n < MAX && n > bn) { bn = n; bi = i; } });
      if (bi < 0) throw new Error('Every quick race is full right now. Try a room code.');
      return rooms[bi];
    },

    join: async function (room, isPublic) {
      await this.init();
      this.leave();
      this.uid = firebase.auth().currentUser.uid;
      var others = await withTimeout(this.count(room), 10000, BLOCKED);
      if (others >= MAX) throw new Error('That room is full (8 racers). Try another code.');
      var roomRef = this.db.ref('rooms/' + room), self = this;
      this.room = room; this.isPublic = !!isPublic; this.others.clear(); this.rsStr = ''; this.loaded = false; this.upT = performance.now();
      this.refs = { players: roomRef.child('players'), me: roomRef.child('players/' + this.uid) };
      this.j = Math.round(this.now());
      if (window.NetRelay && NetRelay.keepUp) NetRelay.keepUp(this);
      // The check for the last seat is shared (netkeep.js): two people can press Join for it at the same moment.
      try { await withTimeout(window.NetKeep && NetKeep.enter ? NetKeep.enter(this.refs, this.uid, this.base(), MAX, this.now(), LIVE_MS) : this.refs.me.set(this.base()), 10000, BLOCKED); }
      catch (e) { this.refs = null; this.room = null; throw new Error(e.message === BLOCKED ? BLOCKED : e.full ? 'That room is full (8 racers). Try another code.' : 'The game server refused to open the room.'); }
      this.joinedAt = performance.now();
      this.refs.me.onDisconnect().remove();
      var up = function (s) { if (s.key !== self.uid) self.on.node(s.key, s.val()); };
      this.refs.players.on('child_added', up);
      this.refs.players.on('child_changed', up);
      // our own node can go too: an old page of ours (before a reload) timing out on the server takes it along
      this.refs.players.on('child_removed', function (s) { if (s.key !== self.uid) self.on.gone(s.key); else self.again(); });
      var players = this.refs.players;
      players.once('value', function () { if (self.refs && self.refs.players === players) self.loaded = true; });
      // keeps ts fresh, and the host's race moving, even in a hidden tab
      this.beat = setInterval(function () { if (!self.refs) return; self.awake(); self.pulse(3000); self.on.tick(); }, 1000);
      try { if (!isPublic) history.replaceState(null, '', '#' + room); } catch (e) {}
    },

    again: function () {
      if (!this.refs || !this.loaded) return;
      this.refs.me.onDisconnect().remove(); this.hbT = performance.now();
      this.sent(this.base(), 'set');
    },
    // every write that is answered says how far this page knows the room
    sent: function (o, how) { var self = this, at = o.ts; this.refs.me[how](o).then(function () { self.heard(at); }).catch(function () {}); },
    upd: function (o) { if (!this.refs) return; o.ts = Math.round(this.now()); this.hbT = performance.now(); this.sent(o, 'update'); },
    pubRS: function (rs, he) { if (!this.refs) return; var s = JSON.stringify(rs); if (s === this.rsStr) return; this.rsStr = s; this.upd({ rs: s, he: he }); },
    // the heartbeat, if none went out for ms. The game's drawing loop calls it too: a page busy drawing can hold up the timer.
    pulse: function (ms) { if (this.refs && performance.now() - this.hbT > ms) this.upd({}); },
    // How long this page has been listening (ms): a stall counts as 1.5 s at most. Nobody is gone because we didn't listen,
    // so somebody whose heartbeat (heard: this clock when it last changed) came in the last 5 s of it is still here.
    awake: function () { var t = performance.now(); this.up += Math.min(1500, t - this.upT); this.upT = t; return this.up; },
    live: function (uid) { var o = this.others.get(uid); return !!o && (this.asOf() - o.ts < LIVE_MS || (o.heard > 0 && this.up - o.heard < 5000)); },
    liveIds: function () { var a = [this.uid], self = this; this.others.forEach(function (o, k) { if (self.live(k)) a.push(k); }); return a; },
    // The live player with the highest host number (he) that carries a valid round state, else whoever has been here longest.
    elect: function (amHost, myHe) {
      var best = this.uid, bh = amHost ? myHe : 0, bj = this.j, self = this;
      this.others.forEach(function (v, k) {
        if (!self.live(k)) return;
        var he = v.rsOk ? v.he : 0;
        if (he > bh || (he === bh && (v.j < bj || (v.j === bj && k < best)))) { best = k; bh = he; bj = v.j; }
      });
      return best;
    },

    leave: function () {
      clearInterval(this.beat);
      if (this.refs) { var r = this.refs; try { r.players.off(); r.me.onDisconnect().cancel(); r.me.remove(); } catch (e) {} }
      this.refs = null; this.room = null; this.others.clear(); this.rsStr = ''; this.loaded = false;
      try { if (/^#ku-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    }
  };
  window.KUNet = Net;
})();
