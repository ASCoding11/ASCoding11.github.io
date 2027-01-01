/*
 * netrelay.js: lets a game send its room traffic through the Colyseus game relay instead of the Firebase Realtime
 * Database, without rewriting its network code. It wraps firebase.database() and looks like it: ref(), child(),
 * set(), update(), remove(), push(), on()/off()/once(), onDisconnect(), transaction(), ServerValue.TIMESTAMP and
 * .info/serverTimeOffset all behave the way the game expects. Only the game's own rooms (rooms/<code>) go to the
 * relay; everything else (leaderboards, ratings, the lobby, parties) still goes to Firebase.
 *
 * Use (after firebase-app/auth/database and colyseus.js have loaded):
 *
 *   NetRelay.config({ url: 'wss://play.ascoding11.com' });     // set once for the whole site (netrelay-config.js)
 *   this.db = NetRelay.database(firebase.database(), id => /^cl-/.test(id));
 *
 * With no url configured, NetRelay.database() returns Firebase's own database object, so a game can adopt this
 * file before the relay is live, and the whole site can go back to Firebase by blanking the url.
 *
 * Rooms on the relay live in the server's memory: they last while anyone is in them and for 2 minutes after.
 * Games that keep data for days in their room (Quarry's worlds) must stay on Firebase.
 */
(function (G) {
  'use strict';

  // ---------------- The room tree (same rules as Firebase; mirrors game-server/src/tree.js) ----------------
  var isObj = function (v) { return v !== null && typeof v === 'object'; };
  function split(p) { return p == null ? [] : String(p).split('/').filter(function (s) { return s.length; }); }
  // The one key that isn't data: writing to it would reach every object in the page.
  var BAD_KEY = /^__proto__$/;
  function badPath(segs) { return segs.some(function (s) { return BAD_KEY.test(s); }); }
  function clean(v) {
    if (v === undefined || v === null) return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    if (typeof v !== 'object') return v;
    var out, any = false, i, c;
    if (Array.isArray(v)) {
      out = [];
      for (i = 0; i < v.length; i++) { c = clean(v[i]); out.push(c); if (c !== null) any = true; }
      return any ? out : null;
    }
    out = {};
    for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k) && !BAD_KEY.test(k)) { c = clean(v[k]); if (c !== null) { out[k] = c; any = true; } }
    return any ? out : null;
  }
  function getAt(tree, segs) {
    if (badPath(segs)) return null;
    var cur = tree;
    for (var i = 0; i < segs.length; i++) { if (!isObj(cur)) return null; cur = cur[segs[i]]; if (cur === undefined) return null; }
    return cur === undefined ? null : cur;
  }
  function empty(o) {
    if (Array.isArray(o)) return !o.some(function (x) { return x !== null && x !== undefined; });
    for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) return false;
    return true;
  }
  function setAt(tree, segs, value) {
    if (badPath(segs)) return tree;
    value = clean(value);
    if (!segs.length) return value;
    var root = isObj(tree) ? tree : {}, stack = [root], cur = root, i;
    for (i = 0; i < segs.length - 1; i++) {
      if (!isObj(cur[segs[i]])) { if (value === null) return isObj(tree) ? tree : null; cur[segs[i]] = {}; }
      cur = cur[segs[i]]; stack.push(cur);
    }
    var last = segs[segs.length - 1];
    if (value === null) delete cur[last]; else cur[last] = value;
    for (i = segs.length - 1; i >= 1; i--) { if (empty(stack[i])) delete stack[i - 1][segs[i - 1]]; else break; }
    return empty(root) ? null : root;
  }
  function hasSv(v) {
    if (!isObj(v)) return false;
    if (Object.prototype.hasOwnProperty.call(v, '.sv')) return true;
    for (var k in v) if (hasSv(v[k])) return true;
    return false;
  }
  // Does it add to what is there? Such a write can't be left out for a later one.
  function adds(v) {
    if (!isObj(v)) return false;
    if (Object.prototype.hasOwnProperty.call(v, '.sv')) return v['.sv'] !== 'timestamp';
    for (var k in v) if (adds(v[k])) return true;
    return false;
  }
  // A value field by field: { 'a': 1, 'map/b': 2 }. A list and a server value stay whole.
  function leaves(v, at, out) {
    out = out || {};
    if (isObj(v) && !Array.isArray(v) && !Object.prototype.hasOwnProperty.call(v, '.sv') && Object.keys(v).length) Object.keys(v).forEach(function (k) { leaves(v[k], (at ? at + '/' : '') + split(k).join('/'), out); });
    else out[at || ''] = v;
    return out;
  }
  function resolveSv(v, now, cur) {
    if (!isObj(v)) return v;
    if (Object.prototype.hasOwnProperty.call(v, '.sv')) {
      var sv = v['.sv'];
      if (sv === 'timestamp') return now;
      if (isObj(sv) && typeof sv.increment === 'number') return (typeof cur === 'number' ? cur : 0) + sv.increment;
      return null;
    }
    var out = Array.isArray(v) ? [] : {};
    for (var k in v) out[k] = resolveSv(v[k], now, isObj(cur) ? cur[k] : undefined);
    return out;
  }
  function expand(op) {
    var base = split(op.p);
    if (op.o === 's') return [[base, op.v]];
    if (op.o === 'r') return [[base, null]];
    if (op.o === 'u' && isObj(op.v)) return Object.keys(op.v).map(function (k) { return [base.concat(split(k)), op.v[k]]; });
    return [];
  }
  function applyOp(tree, op, now) {
    expand(op).forEach(function (w) {
      var v = hasSv(w[1]) ? resolveSv(w[1], now, getAt(tree, w[0])) : w[1];
      tree = setAt(tree, w[0], v);
    });
    return tree;
  }
  function sorted(v) { if (!isObj(v) || Array.isArray(v)) return v; var o = {}; keysOf(v).forEach(function (k) { o[k] = sorted(v[k]); }); return o; }
  function copy(v) { return v === null || v === undefined ? null : JSON.parse(JSON.stringify(v)); }
  function under(q, p) { return p === '' || q === p || q.indexOf(p + '/') === 0; }      // is path q in p?
  function overlaps(a, b) { var n = Math.min(a.length, b.length); for (var i = 0; i < n; i++) if (a[i] !== b[i]) return false; return true; }
  // Firebase's child order: integer-like keys first (numerically), then the rest as strings.
  var INT = /^-?(0|[1-9][0-9]{0,9})$/;
  function keyCmp(a, b) {
    var ia = INT.test(a), ib = INT.test(b);
    if (ia && ib) return (+a) - (+b) || (a < b ? -1 : a > b ? 1 : 0);
    if (ia) return -1; if (ib) return 1;
    return a < b ? -1 : a > b ? 1 : 0;
  }
  function keysOf(v) { return isObj(v) ? Object.keys(v).filter(function (k) { return v[k] !== null && v[k] !== undefined; }).sort(keyCmp) : []; }

  // Firebase-style push IDs: time-ordered, so children pushed later sort later.
  var PUSH_CHARS = '-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz', lastPush = 0, lastRand = [];
  function pushId() {
    var now = Date.now() + offset, dup = now === lastPush, i, id = '';
    lastPush = now;
    var tc = new Array(8);
    for (i = 7; i >= 0; i--) { tc[i] = PUSH_CHARS.charAt(now % 64); now = Math.floor(now / 64); }
    id = tc.join('');
    if (!dup) for (i = 0; i < 12; i++) lastRand[i] = Math.floor(Math.random() * 64);
    else { for (i = 11; i >= 0 && lastRand[i] === 63; i--) lastRand[i] = 0; if (i >= 0) lastRand[i]++; }
    for (i = 0; i < 12; i++) id += PUSH_CHARS.charAt(lastRand[i]);
    return id;
  }

  // ---------------- Size ----------------
  // The relay hangs up on a message of more than 4 KB, and sending it again gets the same answer: a player with one big
  // write was cut off over and over. So a big write goes out in pieces, small fields first (a name before a map), and
  // one that can't be cut up is refused here, where it only costs that write.
  function weigh(v) {
    var n = 0, i, c, k;
    if (typeof v === 'string') { for (i = 0; i < v.length; i++) { c = v.charCodeAt(i); n += c < 128 ? 1 : c < 2048 || c >= 55296 && c < 57344 ? 2 : 3; } return n + (n < 32 ? 1 : 3); }
    if (typeof v === 'number') return v % 1 || v > 4294967295 || v < -2147483648 ? 9 : v > 65535 || v < -32768 ? 5 : v > 127 || v < -32 ? 3 : 1;
    if (!isObj(v)) return 1;
    for (k in v) n += (Array.isArray(v) ? 0 : weigh(k)) + weigh(v[k]);
    return n + 3;
  }
  function pieces(op, most) {
    var max = most - op.p.length - 40, map = function (v) { return isObj(v) && !Array.isArray(v) && !('.sv' in v); };
    if (op.o === 'r' || !map(op.v) || weigh(op.v) <= max) return [op];
    var ks = Object.keys(op.v).map(function (k) { return { k: k, w: weigh(op.v[k]) + k.length + 3 }; }), out = [], cur = null, room = 0;
    ks.sort(function (a, b) { return a.w - b.w; }).forEach(function (x) {
      var v = op.v[x.k];
      if (x.w > max - 5 && map(v)) {      // one map that is too big by itself: in pieces too
        var sub = pieces({ o: 's', p: (op.p ? op.p + '/' : '') + split(x.k).join('/'), v: v }, most - 10), one = {};
        if (!out.length && op.o === 's') { one[x.k] = sub[0].v; sub[0] = { o: 's', p: op.p, v: one }; }
        out = out.concat(sub); cur = null; return;
      }
      if (!cur || x.w > room) { out.push(cur = { o: out.length ? 'u' : op.o, p: op.p, v: {} }); room = max - 5; }
      cur.v[x.k] = v; room -= x.w;
    });
    return out;
  }

  // ---------------- Settings, clock, connection ----------------
  // maxMessage: the most bytes the relay takes in one message (its own limit is 4096).
  var cfg = { url: '', getToken: null, debug: false, maxMessage: 4096 };
  var settled = [];      // waiting to hear how a match was settled: see result()
  var client = null, conns = {}, offset = 0, timed = false, timeP = null, infoL = [], connected = false;

  function httpBase() { return cfg.url.replace(/^ws(s?):/, 'http$1:').replace(/\/+$/, ''); }
  function token() {
    if (cfg.getToken) return Promise.resolve(cfg.getToken());
    var u = G.firebase && G.firebase.auth && G.firebase.auth().currentUser;
    return u ? u.getIdToken() : Promise.reject(signIn());
  }
  function errOf(msg) {
    var e = new Error(msg === 'permission_denied' ? 'PERMISSION_DENIED: Permission denied' : String(msg || 'Relay error'));
    if (msg === 'permission_denied') e.code = 'PERMISSION_DENIED';
    return e;
  }
  function signIn() { var e = new Error('Sign in before joining a room.'); e.signIn = true; return e; }
  function noLine() { var e = errOf('Lost the connection to the game server.'); e.noLine = true; return e; }
  function fireInfo() {
    infoL.slice().forEach(function (l) {
      var v = l.what === 'serverTimeOffset' ? offset : connected;
      if (l.last === v) return;
      l.last = v; l.cb(snapOf(v, l.what, null));
    });
  }
  function setConnected(c) {
    if (c !== connected) { connected = c; fireInfo(); }
    // The "Reconnecting…" notice (netkeep.js), while this page is in a room.
    if (G.NetKeep) { var inRoom = false; for (var k in conns) if (hasAny(conns[k].od)) inRoom = true; G.NetKeep.line(c || !inRoom); }
  }
  // Connected, for a page in more than one room: none of the rooms it still uses is lost.
  function wire(answered) {
    var any = !!answered, out = false;
    for (var k in conns) { var c = conns[k]; if (c.up) any = true; else if (c.had && (hasAny(c.od) || c.listeners.length)) out = true; }     // (not one it has left, that only has its goodbye to send)
    if (out || any) setConnected(!out);
  }
  function hasAny(o) { for (var k in o) return true; return false; }

  // The clock offset: three quick /time requests, keeping the one with the shortest round trip.
  function syncTime() {
    if (timeP) return timeP;
    var best = null, n = 0;
    timeP = new Promise(function (res) {
      (function go() {
        var t0 = Date.now();
        fetch(httpBase() + '/time', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
          var t1 = Date.now(), rtt = t1 - t0;
          if (!best || rtt < best.rtt) best = { rtt: rtt, off: j.now - (t0 + t1) / 2 };
          wire(true);
        }).catch(function () {}).then(function () {
          if (++n < 3) return go();
          if (best) { offset = Math.round(best.off); timed = true; } else timeP = null;   // no answer: ask again next time
          fireInfo(); res(offset);
        });
      })();
    });
    return timeP;
  }

  function getClient() {
    if (!client) {
      if (!G.Colyseus || !G.Colyseus.Client) throw new Error('colyseus.js has not loaded.');
      client = new G.Colyseus.Client(cfg.url);
    }
    return client;
  }

  // ---------------- One relay room ----------------
  function Conn(key) {
    this.key = key; this.tree = null; this.room = null; this.joinP = null; this.loaded = false;
    this.listeners = []; this.pending = []; this.idleT = 0; this.seq = 0; this.fresh = {}; this.openP = null; this.asks = [];
    this.unsent = {}; this.redo = {};   // what of our own entries never got out: field -> value, and what was to be written whole (see keep)
    this.jobs = 0; this.keepT = 0; this.gone = {};      // gone: our entries that were taken out and are to be put back
    this.flying = [];                   // ends the wait for each request that is out, when its connection is given up on
    this.waiting = [];                  // writes that wait until we are back in, see wait
    this.od = {};                       // what the server does when we drop out: path -> {k, p, v}
    this.ours = {};                     // the entries that were ever ours: still known after onDisconnect().cancel()
    this.up = false;                    // in the room, and the line is open as far as we know
    this.had = false;                   // been in this room before (so a new session has to put our entries back)
    this.fails = 0; this.retryAt = 0; this.againT = 0; this.backAt = 0; this.backT = 0;
    this.heard = 0; this.woke = 0; this.watchT = 0; this.seatT = 0; this.tickAt = 0;
  }
  // The entries this page keeps for as long as it is in the room: the ones it asked the server to remove when it
  // drops out (every game does that for its own players/<uid>). path -> value, as this page last had them.
  Conn.prototype.mine = function () {
    var out = {}, k, v;
    for (k in this.od) if (this.od[k].k === 'r') { v = this.gone[k] || getAt(this.tree, split(k)); if (isObj(v)) out[k] = copy(v); }
    return out;
  };
  // Puts back those of our entries that are gone. The server removes a player's entry when their connection has been
  // away for half a minute; without this a player who comes back would only send what changes (a position), and
  // everyone else would get an entry with no name, no colour and no join time: a stranger with no history.
  // An entry that is still there gets what was written while there was no way to send it (a finish line, a score).
  // there: what the server has (not what we show: our own unconfirmed writes are in that).
  Conn.prototype.putBack = function (mine, there) {
    var self = this, late = this.unsent, redo = this.redo, p; this.unsent = {}; this.redo = {};
    var other = function (p) { var o = self.own(p); return o !== null && !(o in mine); };
    for (p in late) if (other(p)) this.unsent[p] = late[p];
    for (p in redo) if (other(p)) this.redo[p] = true;
    Object.keys(mine).forEach(function (k) {
      var now = getAt(there, split(k)), v = mine[k], whole = !isObj(now) || redo[k] || self.gone[k], some = {}, p, f;
      delete self.gone[k];
      if (!whole) {
        // The name gone too: it was taken out, and somebody has written something into it since. Otherwise somebody took those
        // fields out (a new round, a power-up), and that stays so.
        var all = leaves(v), lost = Object.keys(all).filter(function (f) { return getAt(now, split(f)) === null; });
        if ('n' in v || 'name' in v ? lost.indexOf('n') >= 0 || lost.indexOf('name') >= 0 : lost.length * 2 > Object.keys(all).length) lost.forEach(function (f) { some[f] = copy(all[f]); });
      }
      for (p in late) if (p.indexOf(k + '/') === 0) some[p.slice(k.length + 1)] = late[p];
      // A map that was replaced as a whole goes out as a whole, or what was only in the old one stays.
      for (p in redo) if (p.indexOf(k + '/') === 0) {
        var at = p.slice(k.length + 1), m = getAt(v, split(at));
        for (f in some) if (f.indexOf(at + '/') === 0) delete some[f];
        some[at] = m === undefined ? null : copy(m);
      }
      if (!whole && !hasAny(some)) return;
      if (typeof v.ts === 'number') some.ts = Math.round(Date.now() + offset);
      if (whole) for (p in some) v = setAt(v, split(p), copy(some[p]));
      self.write(whole ? { o: 's', p: k, v: v } : { o: 'u', p: k, v: some }).catch(function () {});
    });
    if (!hasAny(this.gone)) clearTimeout(this.backT);
  };
  Conn.prototype.own = function (p) { for (var k in this.od) if (this.od[k].k === 'r' && (p === k || p.indexOf(k + '/') === 0)) return k; return null; };
  // A write that never got out: keep, field by field, what it said about our own entry and nothing newer has replaced.
  Conn.prototype.keep = function (job) {
    var self = this;
    if (this.had) expand(job.op).forEach(function (w) {
      var p = w[0].join('/'), all = leaves(w[1]), k = self.own(p); if (k === null) return;
      if ((p === k || isObj(w[1])) && !self.newer(w[0], job.id)) { self.redo[p] = true; if (!isObj(w[1])) return; }
      for (var q in all) { var segs = w[0].concat(split(q)); if (!self.newer(segs, job.id) && !self.inside(segs, job.id).length) self.unsent[segs.join('/')] = adds(all[q]) ? resolveSv(all[q], Date.now() + offset, self.unsent[segs.join('/')]) : all[q]; }
    });
    // back in already, or never out as far as we know: once more in a second
    if (hasAny(this.unsent) || hasAny(this.redo)) { clearTimeout(this.keepT); this.keepT = setTimeout(function () { if (self.loaded) self.putBack(self.mine(), self.tree); }, 1000); }
  };
  Conn.prototype.join = function () {
    var self = this;
    if (this.joinP) return this.joinP;
    // While there is no signal, try again now and then instead of on every position update.
    if (this.had && Date.now() < this.retryAt) return Promise.reject(noLine());
    clearTimeout(this.idleT); clearTimeout(this.againT); this.againT = 0;
    // A request can hang for minutes on a dead line, and take long on a slow one. So every 5 seconds another one goes out beside
    // it, and the first that gets in counts. After 20 seconds, or when one fails, this round of tries is over.
    var joinP = this.joinP = new Promise(function (res, rej) {
      var over = false, next = 0, end = function (fn, v) { if (over) return; over = true; clearTimeout(next); clearTimeout(all); fn(v); };
      var all = setTimeout(function () { end(rej, noLine()); }, 20000);
      (function go() {
        next = setTimeout(go, 5000);
        token().then(function (tok) {
          if (over) return;
          return getClient().joinOrCreate('relay', { room: self.key, token: tok }).then(function (room) {
            if (over) room.leave(true).catch(function () {}); else end(res, room);
          });
        }).catch(function (e) { end(rej, e); });
      })();
    }).then(function (room) {
      // given up on meanwhile (the page was put away and shown again): the next try has it
      if (self.joinP !== joinP) { room.leave(true).catch(function () {}); throw noLine(); }
      self.room = room;
      // Reconnect after a Wi-Fi blip even in a room joined moments ago, and keep up to 200 writes made meanwhile.
      if (room.reconnection) { room.reconnection.minUptime = 0; room.reconnection.maxEnqueuedMessages = 200; }
      return new Promise(function (res, rej) {
        var done = false, again = self.had;
        // In, but the line died before the server said hello: nothing else would ever end this wait, or the writes behind it.
        setTimeout(function () { if (done) return; done = true; if (self.room === room) self.cutLoose(room); rej(noLine()); }, 10000);
        var hello = function (m) {
          if (self.room !== room) return;
          self.res = !!m.res; setTimeout(function () { self.askAgain(); }, 0);      // (results sent before the line dropped: ask again)
          var mine = self.mine(), there = copy(m.tree); self.heard = Date.now(); self.fails = 0; self.retryAt = 0; self.had = true;
          self.tree = m.tree || null;
          // Joined before the clock was known (a slow line): the server's hello says the time too, near enough.
          if (!timed && typeof m.now === 'number') { offset = Math.round(m.now - Date.now()); fireInfo(); syncTime(); }
          // A write the server never answered (lost in a long outage) shouldn't linger on screen forever.
          var old = Date.now() - 20000;
          self.pending = self.pending.filter(function (p) { return p.at > old || self.own(p.op.p) !== null; });
          // Our writes the server hasn't confirmed yet stay on top of what it sent.
          self.pending.forEach(function (p) { self.lay(p); });
          self.loaded = self.up = true; wire(); byeLast();
          // Back in the room as a new session: our entry first, so nobody sees half of it, then what waited, in the order it was
          // written, and what to do if we drop out again.
          self.waiting.splice(0).sort(function (a, b) { return a.job.id - b.job.id; }).forEach(function (w) { w.go(); });
          self.putBack(mine, there);
          if (again) { again = false; Object.keys(self.od).forEach(function (k) { self.ask('od', self.od[k], true).catch(function () {}); }); }
          self.refreshAll(null); self.watch(); self.touch();
          if (!done) { done = true; res(self); }
        };
        room.onMessage('hello', hello);
        room.onMessage('res', function (m) { if (m && m.g) settled.splice(0).forEach(function (f) { if (!f(m)) settled.push(f); }); });
        room.onMessage('x', function (op) { if (self.room !== room) return; self.heard = Date.now(); self.incoming(op); });
        room.onDrop(function () {
          if (self.room !== room) return;
          self.up = false; wire(); clearTimeout(self.seatT);
          // The server keeps a dropped player's seat for 15 seconds. After that there is nothing to reconnect to: join anew.
          self.seatT = setTimeout(function () { if (self.room === room && !(room.connection && room.connection.isOpen)) self.cutLoose(room); }, 16000);
        });
        room.onReconnect(function () { if (self.room !== room) return; clearTimeout(self.seatT); self.up = true; wire(); self.askAgain(); });
        room.onLeave(function () {
          // The server closed the room on us (or reconnecting failed): start fresh on the next read or write.
          if (self.room !== room) return;
          if (room.leaving) { self.room = null; self.joinP = null; self.loaded = self.up = false; } else self.lost();
        });
        // In case 'hello' raced the handlers being attached.
        setTimeout(function () { if (!done) room.request('sync', {}).then(hello, function () {}); }, 1500);
      });
    }).catch(function (e) {
      // Been in before: it goes on trying, whatever was wrong this time. Signed out is the one thing a game has to hear about.
      if (self.had && !(e && (e.noLine || e.signIn))) e = noLine();
      if (e && e.signIn) self.waiting.slice().forEach(function (w) { w.no(e); });
      if (self.joinP !== joinP) throw e;      // (given up on already, and the next try is on its way)
      self.joinP = null;
      self.fails++; self.retryAt = Date.now() + Math.min(5000, 250 * Math.pow(2, self.fails));
      self.rejoin();
      throw e;
    });
    return this.joinP;
  };
  // Give up on a connection that is dead or has lost its seat, without waiting for it to close (that can take a minute too).
  Conn.prototype.cutLoose = function (room) {
    if (room.reconnection) room.reconnection.enabled = false;
    this.lost(); try { room.connection.close(); } catch (e) {}
  };
  Conn.prototype.askAgain = function () { this.asks.slice().forEach(function (f) { f(); }); };
  Conn.prototype.used = function () { return hasAny(this.od) || this.listeners.length > 0 || this.waiting.length > 0 || this.asks.length > 0; };
  Conn.prototype.lost = function () { this.room = null; this.joinP = null; this.loaded = this.up = false; wire(); if (this.endOpen) this.endOpen(); this.flying.splice(0).forEach(function (f) { f(); }); this.rejoin(); };
  // Dropped out of a room this page is still using: keep trying until it is back in.
  Conn.prototype.rejoin = function () {
    var self = this;
    if (!this.had || !this.used() || gone) return;
    wire(); clearTimeout(this.againT);
    this.againT = setTimeout(function () { self.againT = 0; if (self.used()) self.join().catch(function () {}); }, Math.max(50, this.retryAt - Date.now() + 20));
  };
  // A connection can die without saying so (a dead spot, a phone changing networks), and the browser may take a minute
  // to notice. If the server has answered nothing for 7 seconds while a write waits, start a new connection.
  Conn.prototype.watch = function () {
    var self = this;
    clearInterval(this.watchT); this.tickAt = Date.now();
    this.watchT = setInterval(function () {
      var t = Date.now(), late = t - self.tickAt > 4000; self.tickAt = t;
      if (!self.room) return clearInterval(self.watchT);
      if (late) { self.woke = t; return; }               // this page was asleep (a locked phone), not the server
      // Just woken up, the old connection is most likely gone: don't give it the full 7 seconds.
      var p = self.pending[0], c = self.room.connection, limit = t - self.woke < 15000 ? 3500 : 7000;
      if (c && !c.isOpen) { self.heard = t; return; }     // being closed is not silence: count from when it is open again
      if (p && c && c.isOpen && t - Math.max(p.at, self.heard, self.woke) > limit) self.cutLoose(self.room);
    }, 1500);
  };
  Conn.prototype.incoming = function (op) {
    var self = this, segs = split(op.p), out = {}, k;
    // Has our own entry just gone? That is our old connection, which the server gave up on after we were back.
    for (k in this.od) if (this.od[k].k === 'r') {
      var at = split(k), had = this.gone[k] || getAt(this.tree, at);
      if (isObj(had) && expand(op).some(function (w) { return w[0].length <= at.length && overlaps(w[0], at) && !isObj(getAt(w[1], at.slice(w[0].length))); })) out[k] = copy(had);
    }
    this.tree = applyOp(this.tree, op, Date.now() + offset);
    if (hasAny(out)) {
      for (k in out) this.gone[k] = out[k];
      var wait = Math.max(0, this.backAt + 1000 - Date.now()), go = function () {
        self.backAt = Date.now(); if (!self.loaded) return;
        var m = self.mine(); for (var k in m) if (!self.gone[k]) delete m[k];      // (not one we have left since)
        self.putBack(m, null);
      };
      clearTimeout(this.backT); if (!wait) go(); else this.backT = setTimeout(go, wait);
    }
    // Our own unconfirmed writes to the same place win locally, as they will on the server.
    this.pending.forEach(function (p) { if (expand(p.op).some(function (w) { return overlaps(w[0], segs); })) self.lay(p); });
    this.refreshAll(op);
  };
  // Re-checks every listener that the op could have touched (all of them when op is null).
  Conn.prototype.refreshAll = function (op) {
    if (!this.loaded) return;
    var paths = op ? expand(op).map(function (w) { return w[0]; }) : null, self = this;
    this.listeners.slice().forEach(function (l) {
      if (self.listeners.indexOf(l) < 0) return;
      if (!paths) return self.refresh(l);
      // A child listener (players) hit by a write inside one child (players/<uid>/...) only needs that child
      // looked at again, not every player in the room. This is nearly every message in a match.
      var n = l.segs.length, keys = null, whole = false, i, p;
      for (i = 0; i < paths.length; i++) {
        p = paths[i];
        if (!overlaps(p, l.segs)) continue;
        if (p.length > n && l.type !== 'value' && !l.q && l.last) { if (!keys) keys = []; if (keys.indexOf(p[n]) < 0) keys.push(p[n]); }
        else { whole = true; break; }
      }
      if (whole) self.refresh(l);
      else if (keys) for (i = 0; i < keys.length; i++) self.refreshChild(l, keys[i]);
    });
  };
  // One child of a child listener: compare it with what the listener last saw and fire if that changed.
  Conn.prototype.refreshChild = function (l, k) {
    var parent = getAt(this.tree, l.segs), v = isObj(parent) ? parent[k] : undefined, prev = l.last, ref = l.ref;
    var had = k in prev, s = v === null || v === undefined ? undefined : JSON.stringify(v);
    if (s === undefined) {
      if (!had) return;
      var gone = prev[k]; delete prev[k];
      if (l.type === 'child_removed') l.cb.call(l.ctx, snapStr(gone, k, ref.child(k)));
      return;
    }
    if (had && prev[k] === s) return;
    prev[k] = s;
    if (l.type === (had ? 'child_changed' : 'child_added')) l.cb.call(l.ctx, snapStr(s, k, ref.child(k)), null);
  };
  Conn.prototype.refresh = function (l) {
    var cur = getAt(this.tree, l.segs);
    if (l.q) cur = l.q.filter(cur);
    var ref = l.ref;
    if (l.type === 'value') {
      var s = JSON.stringify(cur === undefined ? null : cur);
      if (l.last === s) return;
      l.last = s;
      l.cb.call(l.ctx, snapStr(s, ref.key, ref));
      return;
    }
    var now = {}, ks = keysOf(cur), prev = l.last || {};
    ks.forEach(function (k) { now[k] = JSON.stringify(cur[k]); });
    l.last = now;
    if (l.type === 'child_added') ks.forEach(function (k) { if (!(k in prev)) l.cb.call(l.ctx, snapStr(now[k], k, ref.child(k)), null); });
    else if (l.type === 'child_changed') ks.forEach(function (k) { if (k in prev && prev[k] !== now[k]) l.cb.call(l.ctx, snapStr(now[k], k, ref.child(k)), null); });
    else if (l.type === 'child_removed') Object.keys(prev).forEach(function (k) { if (!(k in now)) l.cb.call(l.ctx, snapStr(prev[k], k, ref.child(k))); });
  };
  // Wait out a reconnect if one is under way (school Wi-Fi drops for a second or two all the time).
  Conn.prototype.whenOpen = function () {
    var self = this;
    return this.join().then(function () {
      var room = self.room;
      if (room && room.connection && room.connection.isOpen) return room;
      // One wait for everything that is waiting, so it all goes out in the order it was written.
      if (self.openP) return self.openP;
      self.openP = new Promise(function (res, rej) {
        var t0 = Date.now(), end = function (fn, v) { self.openP = null; self.endOpen = null; fn(v); };
        self.endOpen = function () { end(rej, noLine()); };      // that connection is given up on: wait for the next
        (function check() {
          if (!self.endOpen || self.room !== room) return self.endOpen && self.endOpen();
          if (room.connection && room.connection.isOpen) return end(res, room);
          if (Date.now() - t0 > 20000) return end(rej, noLine());
          setTimeout(check, 100);
        })();
      });
      return self.openP;
    });
  };
  // Send a request and get the server's answer, resending it if the connection dropped on the way.
  Conn.prototype.req = function (type, msg, job) {
    var self = this, tries = 0;
    return (function go() {
      return (self.had && !self.loaded ? self.wait(job) : self.whenOpen()).then(function (room) { return room || self.whenOpen(); }).then(function (room) {
        if (Date.now() - job.at > 1000) job.again = true;
        var m = job.ask ? msg : self.current(job);
        job.again = job.out = true; job.sent = (job.sent || 0) + 1;
        return m ? new Promise(function (res, rej) {
          var end = function () { rej(noLine()); }; self.flying.push(end);
          room.request(type, m).then(res, rej).then(function () { self.flying = self.flying.filter(function (x) { return x !== end; }); });
        }) : { ok: 1 };
      }).then(function (r) { self.heard = Date.now(); return r; }).catch(function (e) {
        job.out = false;
        if (e && !e.over && !job.once && ++tries < 20 && Date.now() < self.until(job) && (e.noLine ? self.had : /not open|closed|disconnect|timed out|left/i.test(String(e.message)))) return go();
        throw e;
      });
    })();
  };
  // How long a write is tried: 20 seconds for our own entry (after that, keep has it) and to take something away, others 17: long
  // enough for the server to give up on the old seat, but a hit or a round from longer ago should not land on what the others did since.
  Conn.prototype.until = function (job) { return job.at + (!job.ask && job.op.o !== 'r' && this.own(job.op.p) === null ? 17000 : 20000); };
  // While there is no way in, writes wait in one line and go out in order once we are back, without those that a later one has replaced.
  Conn.prototype.wait = function (job) {
    var self = this;
    return new Promise(function (res, rej) {
      var t = 0, w = { job: job, go: function () { clearTimeout(t); res(null); }, no: function (why) { clearTimeout(t); self.waiting = self.waiting.filter(function (x) { return x !== w; }); var e = why || noLine(); e.over = true; rej(e); } };
      job.again = true; self.waiting.push(w);
      t = setTimeout(function () { w.no(); }, Math.max(0, self.until(job) - Date.now()));
      if (!self.joinP && !self.againT) self.rejoin();
    });
  };
  // Writes can wait (no signal) or go out twice (the answer got lost). Before one goes out, take away what a later write
  // has replaced since: otherwise a player who comes back replays every step they took while away, and an old round or
  // score can land on top of the new one. fresh: path -> the number of the last write to it.
  Conn.prototype.newer = function (segs, id) {
    for (var n = 0; n <= segs.length; n++) { var f = this.fresh[segs.slice(0, n).join('/')]; if (f > id && !this.goes(f)) return true; }
    return false;
  };
  // Is write number f a remove of our own entry that hasn't gone out yet? Then what was written before it still goes first: games
  // say "I quit" right before they take their entry out. (Not for anything else: an event that was taken back is not sent late.)
  Conn.prototype.goes = function (f) { var self = this; return this.pending.some(function (j) { return j.id === f && j.op.o === 'r' && !j.out && self.ours[j.op.p]; }); };
  Conn.prototype.inside = function (segs, id) { var self = this, at = segs.length ? segs.join('/') + '/' : ''; return Object.keys(this.fresh).filter(function (p) { return self.fresh[p] > id && p !== '' && p.indexOf(at) === 0; }); };
  // An unconfirmed write of ours, on top of what the server has: without what a later one of ours has replaced since.
  Conn.prototype.lay = function (job) {
    var self = this;
    expand(job.op).forEach(function (w) {
      if (self.newer(w[0], job.id)) return;
      var later = self.inside(w[0], job.id).map(function (p) { return [split(p), copy(getAt(self.tree, split(p)))]; });
      self.tree = applyOp(self.tree, { o: 's', p: w[0].join('/'), v: w[1] }, Date.now() + offset);
      later.forEach(function (l) { self.tree = setAt(self.tree, l[0], l[1]); });
    });
  };
  // Only one that is late or goes out again is left out for a newer one: on a good line everything goes out, as it was written.
  Conn.prototype.replaced = function (job) { var self = this; return !!job.again && !adds(job.op.v) && expand(job.op).every(function (w) { return self.newer(w[0], job.id); }); };
  Conn.prototype.mark = function (op, id) {
    var self = this;
    expand(op).forEach(function (w) {
      var p = w[0].join('/'), plus = adds(w[1]);
      if (!plus) self.fresh[p] = id;      // (one that adds to what is there replaces nothing)
      if (!plus) for (var q in self.unsent) if (under(q, p) || under(p, q)) delete self.unsent[q];
      if (!plus) for (var d in self.redo) if (under(d, p)) delete self.redo[d];
      for (var k in self.gone) {
        if (under(k, p)) delete self.gone[k];
        else if (under(p, k)) self.gone[k] = applyOp(self.gone[k], { o: 's', p: split(p).slice(split(k).length).join('/'), v: copy(w[1]) }, Date.now() + offset) || {};
      }
    });
  };
  Conn.prototype.current = function (job) {
    var self = this, op = job.op, base = split(op.p), v = op.v, o = op.o;
    if (!job.again) return op;
    if (this.replaced(job)) return null;
    if (o === 'u' && isObj(v) && !adds(v)) { v = {}; Object.keys(op.v).forEach(function (k) { if (!self.newer(base.concat(split(k)), job.id)) v[k] = op.v[k]; }); }
    // Going out again (its answer got lost), or late, it replaces everything inside it, also what we sent since: that goes along.
    // (What we wrote since and still have to send comes after it anyway.)
    var later = (o === 'u' ? Object.keys(isObj(v) ? v : {}) : ['']).reduce(function (all, k) { return all.concat(self.inside(base.concat(split(k)), job.id)); }, []);
    later = later.filter(function (p) { return !self.pending.some(function (j) { return j.id === self.fresh[p] && !j.out; }); });
    if (!later.length) return o === 'r' ? op : { o: o, p: op.p, v: v };
    var whole = o === 'r' ? null : copy(v), add = {};
    later.forEach(function (p) {
      var segs = split(p).slice(base.length), now = copy(getAt(self.tree, split(p))); add[segs.join('/')] = now;
      if (o !== 'u') whole = setAt(whole, segs, now);
      else for (var k in whole) { var ks = split(k); if (ks.length < segs.length && overlaps(ks, segs)) whole[k] = setAt(whole[k], segs.slice(ks.length), now); }
    });
    if (weigh(whole) + op.p.length + 40 <= cfg.maxMessage) return { o: o === 'u' ? 'u' : 's', p: op.p, v: whole };
    // too much for one message: as it was, and what came since right after it
    this.write({ o: 'u', p: op.p, v: add }).catch(function () {});
    return o === 'r' ? op : { o: o, p: op.p, v: v };
  };
  Conn.prototype.write = function (op) {
    var self = this, cut = pieces(op, cfg.maxMessage);
    if (cut.length > 1) return Promise.all(cut.map(function (o) { return self.write(o); })).then(function () {});
    if (weigh(op.v) + op.p.length + 40 > cfg.maxMessage) { console.warn('netrelay: too big to send (' + op.p + ')'); return Promise.reject(errOf('Write too large')); }
    var id = ++this.seq;
    var local = { o: op.o, p: op.p, v: op.v };
    var job = { id: id, op: local, at: Date.now() };
    if (!this.jobs++) this.fresh = {};
    this.pending.push(job); this.mark(local, id);
    if (this.loaded || this.had) { this.tree = applyOp(this.tree, local, Date.now() + offset); this.refreshAll(local); }
    this.touch();
    var drop = function () { self.jobs--; self.pending = self.pending.filter(function (p) { return p.id !== id; }); if (!self.pending.length && !self.listeners.length && !hasAny(self.od)) self.touch(); };
    return this.req('op', op, job).then(function (r) {
      drop();
      if (r && r.ok) {
        if ('v' in r) { var fix = { o: op.o, p: op.p, v: r.v }; self.lay({ id: id, op: fix }); self.refreshAll(fix); }
        return;
      }
      // Put back what the server has, so this page doesn't show a write that didn't happen.
      if (r && 'cur' in r) { var back = { o: 's', p: op.p, v: r.cur }; self.lay({ id: id, op: back }); self.refreshAll(back); }
      throw errOf(r && r.err);
    }, function (e) { drop(); self.keep(job); throw e; });
  };
  // once: don't send it again on the next connection (that one starts with it anyway)
  Conn.prototype.ask = function (type, msg, once) {
    if (weigh(msg) + 20 > cfg.maxMessage) { console.warn('netrelay: too big to send (' + msg.p + ')'); return Promise.reject(errOf('Write too large')); }
    var job = { id: ++this.seq, ask: true, once: once, at: Date.now() };
    return this.req(type, msg, job).then(function (r) {
      // It went out twice, and the first one had got there: that is ours, not somebody else's.
      if (r && r.err === 'conflict' && job.sent > 1 && JSON.stringify(sorted(r.cur)) === JSON.stringify(sorted(copy(msg.v)))) return { ok: 1, v: r.cur };
      if (r && (r.ok || r.err === 'conflict')) return r;
      throw errOf(r && r.err);
    });
  };
  // Leave the room a few seconds after nothing on the page is listening to it or relying on it.
  Conn.prototype.touch = function () {
    var self = this;
    clearTimeout(this.idleT);
    this.idleT = setTimeout(function () {
      if (self.listeners.length || Object.keys(self.od).length || self.pending.length || self.flying.length || self.waiting.length || self.asks.length || !self.room && self.joinP) return;
      var r = self.room; self.room = null; self.joinP = null; self.loaded = self.up = false; self.tree = null; self.had = false; self.unsent = {}; self.redo = {};
      if (r) r.leave(true).catch(function () {});
    }, 8000);
  };
  function conn(key) { return conns[key] || (conns[key] = new Conn(key)); }
  // Closing the tab is leaving, not a dropped connection: say so, or the server keeps the player standing there for
  // another 15 seconds (and a round without its host waits that long for a new one). A page the browser brings back
  // with the back button joins again.
  var gone = false, bye = null;
  // After the game's own pagehide listeners, so that what they write still goes out: added again on every way in.
  function byeLast() { if (bye) { G.removeEventListener('pagehide', bye); G.addEventListener('pagehide', bye); } }
  if (G.addEventListener) {
    bye = function () { gone = true; for (var k in conns) if (conns[k].room) try { conns[k].room.leave(true).catch(function () {}); } catch (e) {} };
    byeLast();
    var again = function () { if (!gone || G.document && G.document.hidden) return; gone = false; for (var k in conns) if (conns[k].room ? conns[k].room.leaving : !conns[k].joinP) conns[k].lost(); };
    G.addEventListener('pageshow', again); if (G.document) G.document.addEventListener('visibilitychange', again);
  }

  // ---------------- Snapshots ----------------
  // A snapshot for a listener, made from the JSON text the listener already keeps: val() parses a fresh copy from
  // it, which is half the work of copying an object (text out, then text in) on every position update.
  function snapStr(s, key, ref) {
    var snap = null, full = function () { return snap || (snap = snapOf(JSON.parse(s), key, ref)); };
    var parse = function () { return JSON.parse(s); };
    return {
      key: key == null ? null : key,
      ref: ref,
      val: parse, exportVal: parse, toJSON: parse,
      exists: function () { return s !== 'null'; },
      hasChildren: function () { return full().hasChildren(); },
      numChildren: function () { return full().numChildren(); },
      get size() { return full().size; },
      hasChild: function (p) { return full().hasChild(p); },
      child: function (p) { return full().child(p); },
      forEach: function (fn) { return full().forEach(fn); }
    };
  }
  function snapOf(val, key, ref) {
    return {
      key: key == null ? null : key,
      ref: ref,
      val: function () { return copy(val); },
      exportVal: function () { return copy(val); },
      toJSON: function () { return copy(val); },
      exists: function () { return val !== null && val !== undefined; },
      hasChildren: function () { return keysOf(val).length > 0; },
      numChildren: function () { return keysOf(val).length; },
      get size() { return keysOf(val).length; },
      hasChild: function (p) { return getAt(val, split(p)) !== null; },
      child: function (p) { var s = split(p); return snapOf(copy(getAt(val, s)), s.length ? s[s.length - 1] : key, ref ? ref.child(p) : null); },
      forEach: function (fn) {
        var ks = keysOf(val);
        for (var i = 0; i < ks.length; i++) if (fn(snapOf(copy(val[ks[i]]), ks[i], ref ? ref.child(ks[i]) : null)) === true) return true;
        return false;
      }
    };
  }

  // ---------------- References ----------------
  // segs is the full path ("rooms", code, ...); the relay sees the part after the code.
  function RelayRef(db, segs, q) {
    this._db = db; this._segs = segs; this._q = q || null;
    this.key = segs.length ? segs[segs.length - 1] : null;
    this.path = { toString: function () { return '/' + segs.join('/'); } };
  }
  var R = RelayRef.prototype;
  Object.defineProperty(R, 'parent', { get: function () { return this._db.ref(this._segs.slice(0, -1).join('/')); } });
  Object.defineProperty(R, 'root', { get: function () { return this._db.ref(''); } });
  Object.defineProperty(R, 'ref', { get: function () { return this._q ? new RelayRef(this._db, this._segs) : this; } });
  R._c = function () { return conn(this._segs[1]); };
  R._rel = function () { return this._segs.slice(2).join('/'); };
  R.toString = function () { return httpBase() + '/' + this._segs.join('/'); };
  R.isEqual = function (o) { return !!o && o.toString() === this.toString(); };
  R.child = function (p) { return this._db.ref(this._segs.concat(split(p)).join('/')); };
  function done(p, cb) { if (typeof cb === 'function') p.then(function () { cb(null); }, function (e) { cb(e); }); return p; }
  R.set = function (v, cb) { return done(this._c().write({ o: 's', p: this._rel(), v: clean(v) === null ? null : v }), cb); };
  R.update = function (v, cb) { return done(this._c().write({ o: 'u', p: this._rel(), v: v }), cb); };
  R.remove = function (cb) { return done(this._c().write({ o: 'r', p: this._rel() }), cb); };
  R.setWithPriority = function (v, pr, cb) { return this.set(v, cb); };
  R.push = function (v, cb) {
    var ref = this.child(pushId());
    var p = v === undefined ? Promise.resolve() : ref.set(v, cb);
    ref.then = function (a, b) { return p.then(function () { return ref; }).then(a, b); };
    ref.catch = function (b) { return p.catch(b); };
    return ref;
  };
  R.once = function (type, cb, failCb, ctx) {
    if (typeof failCb === 'object' && failCb) { ctx = failCb; failCb = null; }
    var self = this, c = this._c(), q = this._q;
    var here = function () { return getAt(c.tree, split(self._rel())); }, peek = function () {
      return token().then(function (tok) {
        return fetch(httpBase() + '/peek?room=' + encodeURIComponent(self._segs[1]) + '&path=' + encodeURIComponent(self._rel()), { headers: { Authorization: 'Bearer ' + tok }, cache: 'no-store' });
      }).then(function (r) { if (!r.ok) throw errOf(r.status === 401 ? 'permission_denied' : 'Relay error ' + r.status); return r.json(); }).then(function (j) { return j.v; });
    };
    var read = c.had && !c.loaded      // on the way back in: whichever gets through first, for 20 seconds
      ? new Promise(function (res, rej) { peek().then(res, function () {}); c.wait({ id: ++c.seq, ask: true, at: Date.now() }).then(here).then(res, rej); })
      : c.loaded || c.joinP ? (c.joinP || Promise.resolve()).then(here) : peek();
    return read.then(function (v) {
      v = copy(v);
      if (q) v = q.filter(v);
      var s;
      if (type === 'value') s = snapOf(v, self.key, self.ref);
      else { var ks = keysOf(v); s = ks.length ? snapOf(v[ks[0]], ks[0], self.ref.child(ks[0])) : snapOf(null, null, self.ref); }
      if (typeof cb === 'function') cb.call(ctx, s);
      return s;
    }, function (e) { if (typeof failCb === 'function') failCb(e); throw e; });
  };
  R.on = function (type, cb, failCb, ctx) {
    if (typeof failCb === 'object' && failCb) { ctx = failCb; failCb = null; }
    var c = this._c(), l = { type: type, cb: cb, ctx: ctx, segs: split(this._rel()), ref: this.ref, q: this._q, last: null, at: this._segs.join('/') };
    c.listeners.push(l);
    c.join().then(function () { if (c.listeners.indexOf(l) >= 0) c.refresh(l); }, function (e) {
      if (c.had && !e.signIn) return c.rejoin();      // only out for a moment: it starts with the next hello
      c.listeners = c.listeners.filter(function (x) { return x !== l; });
      if (typeof failCb === 'function') failCb(e); else if (cfg.debug) console.warn('netrelay:', e);
    });
    return cb;
  };
  R.off = function (type, cb) {
    var c = this._c(), at = this._segs.join('/');
    c.listeners = c.listeners.filter(function (l) { return !(l.at === at && (!type || l.type === type) && (!cb || l.cb === cb)); });
    c.touch(); wire();
  };
  R.onDisconnect = function () {
    var c = this._c(), p = this._rel();
    function od(k, v) { if (k === 'c') { Object.keys(c.od).forEach(function (x) { if (!p || x === p || x.indexOf(p + '/') === 0) { delete c.od[x]; delete c.gone[x]; } }); if (G.NetKeep && !hasAny(c.od)) G.NetKeep.quiet(); } else { c.od[p] = { k: k, p: p, v: v }; if (k === 'r') c.ours[p] = true; } return c.ask('od', { k: k, p: p, v: v }).then(function () {}); }
    return {
      set: function (v, cb) { return done(od('s', v), cb); },
      update: function (v, cb) { return done(od('u', v), cb); },
      remove: function (cb) { return done(od('r'), cb); },
      cancel: function (cb) { var r = done(od('c'), cb); c.touch(); wire(); return r; },
      setWithPriority: function (v, pr, cb) { return done(od('s', v), cb); }
    };
  };
  // Transactions: compute from what this page has, let the server accept it only if nothing changed underneath,
  // and try again with the newer value if something did (up to 25 times, like Firebase).
  R.transaction = function (fn, onComplete, applyLocally) {
    var self = this, c = this._c(), p = this._rel(), segs = split(p);
    var run = (c.had && !c.loaded ? c.wait({ id: ++c.seq, ask: true, at: Date.now() }) : c.join()).then(function () {
      var tries = 0;
      return (function attempt() {
        var cur = copy(getAt(c.tree, segs)), nv = fn(copy(cur));
        if (nv === undefined) return { committed: false, snapshot: snapOf(cur, self.key, self) };
        return c.ask('cas', { p: p, expect: cur, v: nv }).then(function (r) {
          if (r.ok) {
            var op = { o: 's', p: p, v: r.v };
            c.tree = applyOp(c.tree, op, 0); c.refreshAll(op);
            return { committed: true, snapshot: snapOf(copy(r.v), self.key, self) };
          }
          var fix = { o: 's', p: p, v: r.cur };
          c.tree = applyOp(c.tree, fix, 0); c.refreshAll(fix);
          if (++tries >= 25) throw new Error('maxretry');
          return attempt();
        });
      })();
    });
    if (typeof onComplete === 'function') run.then(function (r) { onComplete(null, r.committed, r.snapshot); }, function (e) { onComplete(e, false, null); });
    return run;
  };
  // The few query methods the games use: orderByKey().startAt(key), limitToLast(n), limitToFirst(n).
  function Query(o) { this.o = o; }
  Query.prototype.filter = function (v) {
    var o = this.o, ks = keysOf(v);
    if (o.start != null) ks = ks.filter(function (k) { return keyCmp(k, String(o.start)) >= 0; });
    if (o.end != null) ks = ks.filter(function (k) { return keyCmp(k, String(o.end)) <= 0; });
    if (o.last) ks = ks.slice(-o.last);
    if (o.first) ks = ks.slice(0, o.first);
    if (!ks.length) return null;
    var out = {}; ks.forEach(function (k) { out[k] = v[k]; }); return out;
  };
  function withQ(ref, patch) {
    var o = {}, k; var cur = ref._q ? ref._q.o : {};
    for (k in cur) o[k] = cur[k]; for (k in patch) o[k] = patch[k];
    return new RelayRef(ref._db, ref._segs, new Query(o));
  }
  R.orderByKey = function () { return withQ(this, {}); };
  R.orderByChild = function () { return withQ(this, {}); };
  R.orderByValue = function () { return withQ(this, {}); };
  R.startAt = function (k) { return withQ(this, { start: k }); };
  R.endAt = function (k) { return withQ(this, { end: k }); };
  R.limitToLast = function (n) { return withQ(this, { last: n }); };
  R.limitToFirst = function (n) { return withQ(this, { first: n }); };

  // .info/serverTimeOffset and .info/connected, answered by the relay.
  function InfoRef(what) { this.what = what; this.key = what; }
  InfoRef.prototype.on = function (type, cb, failCb, ctx) {
    if (typeof failCb === 'object' && failCb) ctx = failCb;
    var l = { what: this.what, cb: function (s) { cb.call(ctx, s); }, raw: cb, last: undefined };
    infoL.push(l);
    syncTime().then(function () { if (infoL.indexOf(l) >= 0 && l.last === undefined) { l.last = l.what === 'serverTimeOffset' ? offset : connected; l.cb(snapOf(l.last, l.what, null)); } });
    return cb;
  };
  InfoRef.prototype.off = function (type, cb) { var w = this.what; infoL = infoL.filter(function (l) { return !(l.what === w && (!cb || l.raw === cb)); }); };
  InfoRef.prototype.once = function (type, cb) {
    var w = this.what;
    return syncTime().then(function () { var s = snapOf(w === 'serverTimeOffset' ? offset : connected, w, null); if (typeof cb === 'function') cb(s); return s; });
  };

  // ---------------- The database wrapper ----------------
  // A game on the relay needs Firebase only now and then: stats.js and elo.js save or read something through the game's own
  // database object. That opens a connection, and Firebase allows a limited number at once for the whole site, so it is
  // closed again when nobody has asked for anything for REST_MS. The next ref() opens it, before anything is sent. A game
  // that keeps something of its own on Firebase (a queue, ratings) may be listening to it, so from then on it stays open.
  // The home page, the Back Room and the phone page hand over the connection their party, chat and Online list listen on
  // (party.js): never that one.
  var REST_MS = 20000;
  function restful(fb) {
    if (!fb || !fb.ref || !fb.goOffline || !fb.goOnline || fb._stay || window.Party) return;
    var ref = fb.ref, t = 0, uses = 0, resting = false;
    function wake() { uses++; clearTimeout(t); if (resting) { resting = false; fb.goOnline(); } }
    // A save may still be on its way over a bad line, and going offline would leave it waiting. The server answers in order, so
    // one harmless question first: with its answer, everything before it has been answered too. A slow answer: try again later.
    // (Cancelling takes back what is waiting below that path too, so it asks about a place nobody uses.)
    function rest() {
      var at = Date.now(), n = uses, then = function () {
        if (n !== uses) return;
        if (Date.now() - at > 3000) t = setTimeout(rest, REST_MS); else { resting = true; fb.goOffline(); }
      };
      ref.call(fb, 'rooms/none/players/none').onDisconnect().cancel().then(then, then);
    }
    fb._stay = function () { wake(); fb.ref = ref; };
    fb.ref = function () { wake(); t = setTimeout(rest, REST_MS); return ref.apply(fb, arguments); };
  }
  function Wrapped(fb, isRelayRoom) { this._fb = fb; this._is = isRelayRoom; this.app = fb && fb.app; restful(fb); }
  Wrapped.prototype.ref = function (path) {
    var segs = split(path);
    if (segs[0] === '.info' && (segs[1] === 'serverTimeOffset' || segs[1] === 'connected')) return new InfoRef(segs[1]);
    if (segs[0] === 'rooms' && segs.length >= 2 && this._is(segs[1])) return new RelayRef(this, segs);
    if (this._fb && this._fb._stay) this._fb._stay();
    return this._fb.ref(path);
  };
  Wrapped.prototype.refFromURL = function (u) { if (this._fb && this._fb._stay) this._fb._stay(); return this._fb.refFromURL(u); };
  Wrapped.prototype.goOffline = function () { if (this._fb) this._fb.goOffline(); };
  Wrapped.prototype.goOnline = function () { if (this._fb) this._fb.goOnline(); };

  var NetRelay = {
    config: function (o) { for (var k in o) cfg[k] = o[k]; if (cfg.url) syncTime(); return NetRelay; },
    get enabled() { return !!cfg.url; },
    // isRelayRoom: a function (or RegExp) saying which room codes this game keeps on the relay.
    database: function (fbDb, isRelayRoom) {
      if (!cfg.url) return fbDb;
      var test = typeof isRelayRoom === 'function' ? isRelayRoom : isRelayRoom instanceof RegExp ? function (id) { return isRelayRoom.test(id); } : function () { return false; };
      return new Wrapped(fbDb, test);
    },
    now: function () { return Date.now() + offset; },
    // Who went quiet, the others or this page? A page without a signal (or asleep) hears nobody, so everybody looks gone to it,
    // and it would take the round over by itself and come back with its own old copy for everyone. Call keepUp(Net) on every
    // join. It gives Net three things:
    //   ok       how far this page knows the room: when it sent its last write that the server answered
    //   heard(t) call it with that time when a write is answered
    //   asOf()   "now" for judging how long somebody has been quiet. While this page is cut off it stands still.
    // o.clock: which clock those times are from (Net.now by default); o.slack: how much later than ok asOf may be. A game
    // must still work without it, for a browser with an older copy of this file: give Net  ok: Infinity, heard() {}, asOf() { return its own clock }  to begin with.
    keepUp: function (net, o) {
      o = o || {};
      var clock = o.clock || function () { return net.now(); }, slack = o.slack || 2500, backAt = 0, last = performance.now();
      net.ok = Math.ceil(clock());
      net.heard = function (t) {
        // back after a gap: wait until everyone's news has come in too
        var n = performance.now(), now = clock(); if (net.ok > now) net.ok = Math.min(t, now);      // the clock has been put right
        if (backAt ? n - last > 8000 : n - last > 3500 || t - net.ok > 3500) backAt = n;
        last = n; if (backAt && n - backAt < 1500) return;
        backAt = 0; if (t > net.ok) net.ok = t;
      };
      net.asOf = function () { return Math.min(clock(), net.ok + slack); };
    },
    // How a match went, as this page saw it: o = { id, o: [[uid, 1 | 0.5 | 0], ...], won, sg (the newest rating signed here) }.
    // cb(m) comes once the server and the other players' pages agree, with m = { sg, r, d } (the new signed rating, its number
    // and the change), or cb(null) when this room can't say: no relay, results switched off there, or nobody to agree with.
    result: function (g, o, cb) {
      // The room the match was in: the one its id names, or else the one this page is in. One whose line has just dropped
      // counts too, it is asked again when it is back.
      var c = null, best = 0, over = false, k, timer, mine, tries = 0, again, idle;
      for (k in conns) {
        var x = conns[k], n = !x.res || !(x.up && x.room || x.had) ? 0
          : 1 + (x.up && x.room ? 1 : 0) + (hasAny(x.od) ? 2 : 0) + (String(o.id || '').indexOf(k.slice(k.indexOf('-') + 1)) >= 0 ? 4 : 0);
        if (n > best) { best = n; c = x; }
      }
      if (!c) { setTimeout(function () { cb(null); }, 0); return false; }
      var rest = function () { var i = c.asks.indexOf(say); if (i >= 0) { c.asks.splice(i, 1); c.touch(); } };
      var end = function (m) { if (over) return true; over = true; clearTimeout(timer); clearTimeout(again); clearTimeout(idle); rest(); cb(m); return true; };
      var say = function () {
        clearTimeout(again); if (over) return;
        if (!c.room || !c.up) return;            // its line is down: hello() asks again
        c.room.request('res', { g: g, id: o.id, o: o.o, won: !!o.won, sg: o.sg }).then(function (r) {
          if (!r || !r.ok) return end(null);
          if (r.sg && o.newer) o.newer(r.sg);
        }, function () { if (++tries < 6) again = setTimeout(say, 2000); else end(null); });
      };
      settled.push(mine = function (m) { if (over) return true; if (m.g !== g || (o.id && m.id !== o.id)) return false; return end(m); });
      timer = setTimeout(function () { end(null); }, o.wait || 32 * 60000);
      c.asks.push(say); idle = setTimeout(rest, 90000);      // the room stays open this long for the answer, even when the player has left it
      say();
      return true;
    },
    // The key results are signed with here (a promise of it, or of null when there is none).
    key: function () {
      if (!cfg.url) return Promise.resolve(null);
      return fetch(httpBase() + '/key').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { return j && j.key || null; });
    },
    _conns: conns
  };
  G.NetRelay = NetRelay;
})(typeof window !== 'undefined' ? window : globalThis);
