/* A stand-in for the game relay and the Realtime Database, for the online tests: nothing live is ever touched.

     const net = await require('./fakenet.js')({ mode: 'relay' });     // or 'firebase' (the relay's off switch)
     const page = await L.open({ net, uid: 'anna', hash: '#bb-test' }); // tests/lib.js calls net.attach(page, uid)
     net.cond(page, 'phone');  net.cut(page, { notice: 300 });  net.mend(page);  net.close(page);  net.kill(page);

   'relay' runs the game's own ../../netrelay.js; only what is under it is made up: window.Colyseus (join, request,
   drop, reconnect with colyseus.js's own waits) and the server's tree. 'firebase' is a small copy of what the Firebase
   library does: a local copy of what is listened to, your own writes on top of it at once, transactions that run first
   on that copy (null when nothing is known) and again when the server says it has moved on, onDisconnect once only.

   Every page has its own line, each way: delay (ms), jitter (up to this much more or less, always in order, as on one
   connection), and stalls (nothing for a while, then everything at once). Its clock can be wrong by skew ms.
   What is guessed, because the relay's own code is in another repo: it runs a player's onDisconnect as soon as it sees
   the connection close (odAfter 0; give 20000 for a server that holds the seat first), and notices a dead line after
   deadMs (Colyseus pings every 3 s and gives up after two misses). A message over 4096 bytes closes the connection,
   as the real one does (see _docs/games/turf.md). */
'use strict';
const http = require('http'), crypto = require('crypto');

// player to player (and there and back) is twice the delay of one way
const LINES = {
  good: { delay: 12, jitter: 4 },
  school: { delay: 40, jitter: 30 },
  phone: { delay: 125, jitter: 100, stallEvery: 10000, stallFor: [1000, 2000] },
  none: { delay: 0, jitter: 0 }
};

// ---------------- the tree (Firebase's rules: empty is gone) ----------------
const isObj = (v) => v !== null && typeof v === 'object';
const split = (p) => String(p || '').split('/').filter(Boolean);
const clean = (v) => { if (v === undefined || v === null || typeof v === 'number' && !isFinite(v)) return null; if (!isObj(v)) return v; const o = {}; let any = false; for (const k in v) { const c = clean(v[k]); if (c !== null) { o[k] = c; any = true; } } return any ? o : null; };
const getAt = (t, s) => { for (const k of s) { if (!isObj(t) || !Object.prototype.hasOwnProperty.call(t, k)) return null; t = t[k]; } return t === undefined ? null : t; };
const setAt = (t, s, v) => {
  v = clean(v); if (!s.length) return v;
  const root = isObj(t) ? t : {}, kid = setAt(isObj(root[s[0]]) ? root[s[0]] : null, s.slice(1), v);
  if (kid === null) delete root[s[0]]; else root[s[0]] = kid;
  return Object.keys(root).length ? root : null;
};
const stamp = (v, now) => { if (!isObj(v)) return v; if (v['.sv'] === 'timestamp') return now; const o = {}; for (const k in v) o[k] = stamp(v[k], now); return o; };
const canon = (v) => { if (!isObj(v)) return JSON.stringify(v === undefined ? null : v); return '{' + Object.keys(v).sort().map((k) => k + ':' + canon(v[k])).join(',') + '}'; };

// ---------------- a WebSocket server, just enough of one ----------------
function wsAccept(req, sock) {
  sock.setNoDelay(true);
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  const ws = { onmessage() { }, onclose() { }, send(s) { const d = Buffer.from(s), n = d.length; let h; if (n < 126) h = Buffer.from([129, n]); else if (n < 65536) { h = Buffer.alloc(4); h[0] = 129; h[1] = 126; h.writeUInt16BE(n, 2); } else { h = Buffer.alloc(10); h[0] = 129; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); } if (!sock.destroyed) sock.write(Buffer.concat([h, d])); }, end() { sock.destroy(); } };
  let buf = Buffer.alloc(0), parts = [], shut = false; const bye = () => { if (!shut) { shut = true; ws.onclose(); } };
  sock.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 2) return; let n = buf[1] & 127, o = 2; const fin = buf[0] & 128, op = buf[0] & 15;
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); o = 10; }
      if (buf.length < o + 4 + n) return;
      const m = buf.subarray(o, o + 4), b = Buffer.from(buf.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) b[i] ^= m[i & 3]; buf = buf.subarray(o + 4 + n);
      if (op === 8) { sock.end(); return bye(); } if (op > 2) continue; parts.push(b); if (fin) { const s = Buffer.concat(parts).toString(); parts = []; ws.onmessage(s); }
    }
  });
  sock.on('close', bye); sock.on('error', bye);
  return ws;
}

// ---------------- what runs in the page ----------------
/* global window, WebSocket */
function pageSide(o) {
  if (window !== window.top) return;
  const real = Date.now.bind(Date); window.__real = real; if (o.skew) Date.now = () => real() + o.skew;
  // The one connection to the stand-in: every message, and the word that the line is down or back.
  const hand = {}, wait = []; let ws = null, open = false;
  const send = (m) => { m = JSON.stringify(m); if (open) ws.send(m); else wait.push(m); };
  window.__line = { up: true };
  (() => { ws = new WebSocket(o.url); ws.onopen = () => { open = true; wait.splice(0).forEach((m) => ws.send(m)); }; ws.onmessage = (e) => { const m = JSON.parse(e.data); if (hand[m.t]) hand[m.t](m); }; })();
  const user = { uid: o.uid, getIdToken: () => Promise.resolve('tok-' + o.uid) };
  const auth = { currentUser: null, onAuthStateChanged(cb) { const t = setTimeout(() => cb(auth.currentUser), 5); return () => clearTimeout(t); }, signInAnonymously() { return new Promise((r) => setTimeout(() => { auth.currentUser = user; r({ user }); }, 5)); } };
  const copy = (v) => (v === null || v === undefined ? null : JSON.parse(JSON.stringify(v))), split = (p) => String(p || '').split('/').filter(Boolean), isObj = (v) => v !== null && typeof v === 'object';
  const getAt = (t, s) => { for (const k of s) { if (!isObj(t) || !(k in t)) return null; t = t[k]; } return t === undefined ? null : t; };
  const setAt = (t, s, v) => { if (v === undefined) v = null; if (isObj(v) && !Object.keys(v).length) v = null; if (!s.length) return v; const r = isObj(t) ? Object.assign({}, t) : {}, k = setAt(isObj(r[s[0]]) ? r[s[0]] : null, s.slice(1), v); if (k === null) delete r[s[0]]; else r[s[0]] = k; return Object.keys(r).length ? r : null; };
  const snap = (key, v, ref) => ({ key, ref, val: () => copy(v), exists: () => v !== null && v !== undefined, child: (p) => snap(split(p).pop(), getAt(v, split(p)), ref && ref.child(p)), numChildren: () => (isObj(v) ? Object.keys(v).length : 0), forEach(f) { if (isObj(v)) for (const k of Object.keys(v).sort()) if (f(snap(k, v[k], ref && ref.child(k))) === true) return true; return false; } });

  if (o.mode === 'relay') {
    // ---- colyseus.js, as netrelay.js uses it ----
    let rid = 0, tries = 0; const rooms = new Map(), joins = new Map(), reqs = new Map();
    const closeAll = (room, why) => { for (const [id, q] of reqs) if (q.room === room) { reqs.delete(id); clearTimeout(q.t); q.no(new Error(why)); } };
    const again = (room) => { if (room.left) return; room.n++; if (room.n > 15) { room.left = true; return room.fire('leave', 4003); } setTimeout(() => { if (room.left) return; if (!window.__line.up) return again(room); send({ t: 'reconnect', sid: room.sid }); clearTimeout(room.w); room.w = setTimeout(() => { if (!room.connection.isOpen) again(room); }, 6000); }, Math.min(5000, 100 * Math.pow(2, room.n))); };
    class Room {
      constructor(sid) { this.sid = sid; this.connection = { isOpen: true }; this.reconnection = { minUptime: 5000, maxEnqueuedMessages: 10 }; this.h = {}; this.msgs = {}; this.n = 0; this.at = real(); }
      fire(k, a) { (this.h[k] || []).slice().forEach((f) => f(a)); }
      onDrop(f) { (this.h.drop = this.h.drop || []).push(f); } onReconnect(f) { (this.h.back = this.h.back || []).push(f); } onLeave(f) { (this.h.leave = this.h.leave || []).push(f); } onError() { }
      onMessage(k, f) { this.msgs[k] = f; }
      request(type, msg) { if (!this.connection.isOpen) return Promise.reject(new Error('cannot send request "' + type + '": connection is not open.')); return new Promise((ok, no) => { const id = ++rid, t = setTimeout(() => { reqs.delete(id); no(new Error('request "' + type + '" timed out after 10000ms.')); }, 10000); reqs.set(id, { ok, no, t, room: this }); send({ t: 'req', sid: this.sid, id, type, msg }); }); }
      leave() { this.left = true; send({ t: 'bye', sid: this.sid }); return Promise.resolve(); }
      closed(code) { if (this.left || !this.connection.isOpen) return; this.connection.isOpen = false; closeAll(this, 'connection closed before a response was received.'); if ((code === 1006 || code === 1001) && real() - this.at >= this.reconnection.minUptime) { this.n = 0; this.fire('drop'); again(this); } else { this.left = true; this.fire('leave', code); } }
    }
    hand.joined = (m) => { const j = joins.get(m.id); if (!j) return; joins.delete(m.id); const r = new Room(m.sid); rooms.set(m.sid, r); j.ok(r); };
    hand.res = (m) => { const q = reqs.get(m.id); if (!q) return; reqs.delete(m.id); clearTimeout(q.t); q.ok(m.d); };
    hand.msg = (m) => { const r = rooms.get(m.sid); if (r && !r.left && r.msgs[m.type]) r.msgs[m.type](m.d); };
    hand.down = (m) => { window.__line.up = false; for (const [, j] of joins) j.no(new Error('Network request failed')); joins.clear(); for (const r of rooms.values()) r.closed(m.code || 1006); };
    hand.up = () => { window.__line.up = true; };
    hand.back = (m) => { const r = rooms.get(m.sid); if (!r || r.left) return; clearTimeout(r.w); if (m.ok) { r.connection.isOpen = true; r.fire('back'); } else if (m.gone) { r.left = true; r.fire('leave', 4002); } else again(r); };
    window.__fakeColyseus = { Client: class { joinOrCreate(name, q) { return new Promise((ok, no) => { const id = ++tries; joins.set(id, { ok, no }); send({ t: 'join', id, key: q.room }); }); } } };
    const none = () => Promise.resolve(snap('x', null));
    const nul = { once: none, on() { }, off() { }, set: none, update: none, remove: none, child: () => nul, onDisconnect: () => ({ remove: none, cancel: none }) };
    window.firebase = { apps: [1], initializeApp() { }, auth: () => auth, database: () => ({ ref: () => nul }) };
    window.firebase.database.ServerValue = { TIMESTAMP: { '.sv': 'timestamp' } };
    return;
  }

  // ---- the Firebase library ----
  let base = null, id = 0, up = true, off = 0; const pend = [], ls = [], listens = new Map(), gets = new Map(), info = [], ods = [];
  const has = (p) => { for (const [k, l] of listens) if (l.ready && (p === k || p.startsWith(k + '/'))) return true; return false; };
  const res = (v) => (isObj(v) ? ('.sv' in v ? Date.now() + off : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, res(x)]))) : v);
  const view = (p) => { let t = base; for (const w of pend) if (w.shown) t = setAt(t, split(w.p), res(w.v)); return getAt(t, split(p)); };
  const fire = (l) => {
    if (l.dead || !has(l.p) && !pend.some((w) => w.shown && w.p === l.p)) return; const v = view(l.p), key = split(l.p).pop();
    if (l.ev === 'value') { const s = JSON.stringify(v); if (s !== l.was) { l.was = s; l.f(snap(key, v, ref(l.p))); } return; }
    const now = {}, was = l.was || {}; if (isObj(v)) for (const k of Object.keys(v).sort()) now[k] = JSON.stringify(v[k]); l.was = now;
    for (const k in now) if (!l.dead && (l.ev === 'child_added' ? !(k in was) : l.ev === 'child_changed' && k in was && was[k] !== now[k])) l.f(snap(k, JSON.parse(now[k]), ref(l.p + '/' + k)));
    if (l.ev === 'child_removed') for (const k in was) if (!l.dead && !(k in now)) l.f(snap(k, JSON.parse(was[k]), ref(l.p + '/' + k)));
  };
  const touch = (p) => ls.slice().forEach((l) => { if (!p || l.p === p || l.p.startsWith(p + '/') || p.startsWith(l.p + '/')) fire(l); });
  const listen = (p) => { let l = listens.get(p); if (l) l.n++; else { listens.set(p, l = { n: 1, ready: has(p) }); if (up) send({ t: 'listen', p }); } };
  const unlisten = (p) => { const l = listens.get(p); if (l && !--l.n) { listens.delete(p); if (up) send({ t: 'unlisten', p }); if (![...listens.keys()].some((k) => p === k || p.startsWith(k + '/') || k.startsWith(p + '/'))) base = setAt(base, split(p), null); } };
  const put = (w) => { w.id = ++id; w.sent = up; pend.push(w); if (w.shown) touch(w.p); if (up) send({ t: 'put', id: w.id, p: w.p, v: w.v, h: w.h }); };
  hand.d = (m) => { base = setAt(base, split(m.p), m.v); for (const [k, l] of listens) if (k === m.p) l.ready = true; const g = gets.get(m.p); if (g) { gets.delete(m.p); g.forEach((f) => f(m.v)); } touch(m.p); };
  hand.ack = (m) => { const i = pend.findIndex((w) => w.id === m.id); if (i < 0) return; const w = pend.splice(i, 1)[0]; if (m.ok && has(w.p) && !w.h) base = base; touch(w.p); w.done(m.ok ? null : m.err); };
  hand.hi = (m) => { off = m.ts - Date.now(); info.forEach((l) => l()); };
  hand.down = () => { up = false; window.__line.up = false; for (const w of pend.filter((w) => w.tr && w.sent)) { pend.splice(pend.indexOf(w), 1); touch(w.p); w.done('disconnect'); } info.forEach((l) => l()); };
  hand.up = () => { up = true; window.__line.up = true; for (const p of listens.keys()) send({ t: 'listen', p }); for (const p of gets.keys()) send({ t: 'get', p }); for (const w of pend) { w.sent = true; send({ t: 'put', id: w.id, p: w.p, v: w.v, h: w.h }); } ods.splice(0).forEach((m) => send(m)); info.forEach((l) => l()); };
  const write = (p, v) => new Promise((ok, no) => put({ p, v, shown: true, done: (e) => (e ? no(new Error(e)) : ok()) }));
  const od = (m) => { if (up) send(m); else ods.push(m); return Promise.resolve(); };
  const pushId = () => (Date.now() + off).toString(36).padStart(9, '0') + Math.random().toString(36).slice(2, 10);
  const ref = (p) => ({
    key: split(p).pop() || null, toString: () => p, child: (c) => ref(p + '/' + c), set: (v) => write(p, v), remove: () => write(p, null), update: (v) => Promise.all(Object.keys(v).map((k) => write(p + '/' + k, v[k]))), push: () => ref(p + '/-' + pushId()),
    once: (ev, f) => (p[0] === '.' ? new Promise((r) => { const l = () => { info.splice(info.indexOf(l), 1); r(snap('x', /Offset/.test(p) ? off : up)); }; if (off || !o.first) { info.push(l); l(); } else info.push(l); }) : has(p) ? Promise.resolve(snap(split(p).pop(), view(p), ref(p))) : new Promise((r) => { if (!gets.has(p)) { gets.set(p, []); if (up) send({ t: 'get', p }); } gets.get(p).push((v) => r(snap(split(p).pop(), v, ref(p)))); })).then((s) => { if (f) f(s); return s; }),
    on(ev, f) { if (p[0] === '.') { const l = () => f(snap('x', /Offset/.test(p) ? off : up)); info.push(l); l(); return f; } const l = { p, ev, f }; ls.push(l); listen(p); if (has(p)) setTimeout(() => fire(l), 0); return f; },
    off(ev, f) { for (const l of ls.slice()) if (l.p === p && (!ev || l.ev === ev) && (!f || l.f === f)) { l.dead = true; ls.splice(ls.indexOf(l), 1); unlisten(p); } },
    onDisconnect: () => ({ remove: () => od({ t: 'od', p, on: true }), cancel: () => od({ t: 'od', p, on: false }) }),
    transaction(fn) { return new Promise((ok, no) => { listen(p); let n = 0; const end = (f, a) => { unlisten(p); f(a); }; const run = () => { const cur = view(p), nv = fn(copy(cur)); if (nv === undefined) return end(ok, { committed: false, snapshot: snap(split(p).pop(), cur, ref(p)) }); put({ p, v: nv, shown: true, tr: true, h: { v: cur }, done: (e) => { if (!e) end(ok, { committed: true, snapshot: snap(split(p).pop(), view(p), ref(p)) }); else if (e === 'stale' && ++n < 25) run(); else end(no, new Error(e === 'stale' ? 'maxretry' : e)); } }); }; run(); }); }
  });
  const db = { ref: (p) => ref(split(p).join('/').replace(/^\.info/, '.info')) };
  window.firebase = { apps: [1], initializeApp() { }, auth: () => auth, database: () => db }; window.firebase.database.ServerValue = { TIMESTAMP: { '.sv': 'timestamp' } };
  send({ t: 'hi' });
}

// ---------------- the server ----------------
module.exports = async function fakenet(opt) {
  opt = Object.assign({ mode: 'relay', odAfter: 0, deadMs: 9000, line: 'good' }, opt);
  let tree = null, seq = 0; const pages = new Map(), sessions = new Map(), watchers = [], stats = { big: 0, up: 0, down: 0, most: 0 };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const api = {
    mode: opt.mode, stats, LINES, get tree() { return tree; }, get(p) { return clean(getAt(tree, split(p)) === null ? null : JSON.parse(JSON.stringify(getAt(tree, split(p))))); },
    // the server's own hand: a write everybody hears about
    put(p, v) { commit(null, [[p, v]]); }, patch(p, o) { const v = Object.assign({}, api.get(p), o); api.put(p, v); return v; },
    watch(f) { watchers.push(f); return () => watchers.splice(watchers.indexOf(f), 1); },
    // the line: a name from LINES, or { delay, jitter, stallEvery, stallFor }; up / down can be given apart
    cond(page, c) { const P = pages.get(page); c = typeof c === 'string' ? LINES[c] : c; P.c = Object.assign({ delay: 0, jitter: 0 }, c); clearTimeout(P.st); const next = () => { if (!P.c.stallEvery) return; P.st = setTimeout(() => { api.stall(page, rnd(P.c.stallFor[0], P.c.stallFor[1])); next(); }, P.c.stallEvery * rnd(.7, 1.3)); }; next(); },
    // nothing for ms, then everything at once
    stall(page, ms) { const P = pages.get(page); P.stall = Math.max(P.stall, Date.now() + ms); P.stalls = (P.stalls || 0) + 1; },
    // The line goes. notice: ms until the page is told its connection closed (a phone that changes network knows at once); without it the
    // page is not told and the connection survives a cut shorter than deadMs, its messages only late, as TCP does.
    cut(page, o) { const P = pages.get(page); o = o || {}; P.cut = true; P.quiet = o.notice === undefined; if (!P.quiet) { P.q.up = []; P.q.down = []; setTimeout(() => { if (P.cut) { P.lost = true; ctl(P, { t: 'down' }); } }, o.notice); } P.dead = setTimeout(() => { P.lost = true; P.q.up = []; P.q.down = []; dropAll(P); }, o.dead === undefined ? opt.deadMs : o.dead); },
    mend(page) { const P = pages.get(page); if (!P.cut) return; clearTimeout(P.dead); P.cut = false; if (!P.lost) { P.last = { up: 0, down: 0 }; return; } P.lost = false; if (P.quiet) ctl(P, { t: 'down' }); else if (!P.dropped) dropAll(P); P.dropped = false; setTimeout(() => ctl(P, { t: 'up' }), opt.mode === 'firebase' ? 500 + P.c.delay * 3 : 0); },
    // the tab is closed (the server hears of it after one trip), or the machine simply stops (it hears nothing until deadMs)
    async close(page) { const P = pages.get(page); if (P) { pages.delete(page); clearTimeout(P.st); const d = P.c.delay; setTimeout(() => dropAll(P), d); } await page.context().close(); },
    async kill(page) { const P = pages.get(page); if (P) { P.cut = true; P.q.up = []; pages.delete(page); clearTimeout(P.st); setTimeout(() => dropAll(P), opt.deadMs); } await page.context().close(); },
    // the relay restarts: the room comes back empty and nobody is told
    resetRoom(room) { const p = 'rooms/' + room; tree = setAt(tree, split(p), null); for (const [sid, s] of sessions) if (s.key === room) { sessions.delete(sid); s.P.gone.add(sid); } for (const P of pages.values()) ctl(P, { t: 'down', code: 1001 }); for (const P of pages.values()) ctl(P, { t: 'up' }); },
    async attach(page, uid, c) {
      const pid = 'p' + (++seq), P = { pid, uid, page, c: { delay: 0, jitter: 0 }, q: { up: [], down: [] }, last: { up: 0, down: 0 }, stall: 0, cut: false, ods: new Map(), listens: new Set(), ws: null, gone: new Set() };
      byPid.set(pid, P); pages.set(page, P); page.uid = uid; page.net = api; api.cond(page, c && c.line || opt.line);
      if (opt.mode === 'relay') {
        await page.route(/\/colyseus\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.Colyseus=window.__fakeColyseus;' }));
        await page.route(/\/netrelay-config\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: 'NetRelay.config({url:' + JSON.stringify('ws://127.0.0.1:' + port + '/' + pid) + '});window.RELAY_ROOMS=function(id){return /^bb-/.test(id)};' }));
      }
      await page.addInitScript('(' + pageSide.toString() + ')(' + JSON.stringify({ mode: opt.mode, uid, url: 'ws://127.0.0.1:' + port + '/' + pid, skew: c && c.skew || opt.skew || 0, first: 1 }) + ')');
    },
    stop() { clearInterval(pump); server.closeAllConnections && server.closeAllConnections(); server.close(); }
  };
  const byPid = new Map();
  const ctl = (P, m) => { if (P.ws) P.ws.send(JSON.stringify(m)); };   // word of the line itself, not a message on it
  const lane = (P, dir, f) => { const now = Date.now(), at = Math.max(now + P.c.delay + rnd(-1, 1) * P.c.jitter, P.last[dir], P.stall > now ? P.stall : 0); P.last[dir] = at; P.q[dir].push({ at, f }); };
  const pump = setInterval(() => { const now = Date.now(); for (const P of byPid.values()) { if (P.cut) continue; for (const d of ['up', 'down']) { const q = P.q[d]; if (P.stall > now) continue; while (q.length && q[0].at <= now) q.shift().f(); } } }, 2);
  const down = (P, m) => { if (P.cut && !P.quiet || P.lost) return; const s = JSON.stringify(m); stats.down += s.length; lane(P, 'down', () => { if (P.ws) P.ws.send(s); }); };
  // A write, in the order the server hears them; everyone who should know is told.
  function commit(from, ops, sid) {
    const now = Date.now(); ops = ops.map(([p, v]) => [p, clean(stamp(v, now))]);
    for (const [p, v] of ops) { const was = watchers.length ? getAt(tree, split(p)) : null; for (const f of watchers.slice()) f({ at: now, p, v, was, by: from && from.uid }); tree = setAt(tree, split(p), v === null ? null : JSON.parse(JSON.stringify(v))); }
    if (opt.mode === 'relay') { for (const [id, s] of sessions) { if (id === sid) continue; for (const [p, v] of ops) { const pre = 'rooms/' + s.key; if (p === pre || p.startsWith(pre + '/')) down(s.P, { t: 'msg', sid: id, type: 'x', d: { o: v === null ? 'r' : 's', p: p.slice(pre.length + 1), v } }); } } }
    else for (const P of byPid.values()) for (const [p, v] of ops) for (const l of P.listens) { if (p === l || p.startsWith(l + '/')) down(P, { t: 'd', p, v }); else if (l.startsWith(p + '/')) down(P, { t: 'd', p: l, v: getAt(tree, split(l)) }); }
    return ops;
  }
  // The server sees a connection go: that player's onDisconnect runs (once), after odAfter for a server that holds the seat.
  function dropAll(P) {
    P.dropped = true; P.listens.clear(); const ops = [...P.ods].filter(([k]) => opt.mode === 'firebase').map(([k]) => [k, null]); if (opt.mode === 'firebase') P.ods.clear(); if (ops.length) commit(P, ops);
    for (const [sid, s] of sessions) if (s.P === P) { s.open = false; const go = () => { if (s.open || !sessions.has(sid)) return; sessions.delete(sid); P.gone.add(sid); const o = [...s.od].map((k) => [k, null]); if (o.length) commit(P, o, sid); }; if (opt.odAfter) setTimeout(go, opt.odAfter); else { const o = [...s.od].map((k) => [k, null]); s.od.clear(); if (o.length) commit(P, o, sid); s.hold = setTimeout(go, 20000); } }
  }
  const full = (s, p) => 'rooms/' + s.key + (p ? '/' + p : '');
  function heard(P, m) {
    if (opt.mode === 'relay') {
      if (m.t === 'join') { const sid = 's' + (++seq), s = { P, key: m.key, open: true, od: new Set() }; sessions.set(sid, s); down(P, { t: 'joined', id: m.id, sid }); return down(P, { t: 'msg', sid, type: 'hello', d: { tree: api.get('rooms/' + m.key) } }); }
      const s = sessions.get(m.sid);
      if (m.t === 'reconnect') { if (!s) return down(P, { t: 'back', sid: m.sid, ok: false, gone: true }); clearTimeout(s.hold); s.open = true; down(P, { t: 'back', sid: m.sid, ok: true }); return down(P, { t: 'msg', sid: m.sid, type: 'hello', d: { tree: api.get('rooms/' + s.key) } }); }
      if (!s || !s.open) return;
      if (m.t === 'bye') { sessions.delete(m.sid); const o = [...s.od].map((k) => [k, null]); if (o.length) commit(P, o); return; }
      const q = m.msg, say = (d) => down(P, { t: 'res', id: m.id, d });
      if (m.type === 'sync') return say({ tree: api.get('rooms/' + s.key) });
      if (m.type === 'od') { const p = full(s, q.p); if (q.k === 'c') s.od.delete(p); else s.od.add(p); return say({ ok: true }); }
      if (m.type === 'op') { const ops = q.o === 'u' ? Object.keys(q.v).map((k) => [full(s, q.p + '/' + k), q.v[k]]) : [[full(s, q.p), q.o === 'r' ? null : q.v]]; const r = commit(P, ops, m.sid); return say(/"\.sv"/.test(JSON.stringify(q.v || null)) ? { ok: true, v: r[0][1] } : { ok: true }); }
      if (m.type === 'cas') { const p = full(s, q.p), cur = api.get(p); if (canon(clean(q.expect)) !== canon(cur)) return say({ ok: false, err: 'conflict', cur }); const r = commit(P, [[p, q.v]], m.sid); return say({ ok: true, v: r[0][1] }); }
      return;
    }
    if (m.t === 'hi') return down(P, { t: 'hi', ts: Date.now() });
    if (m.t === 'listen') { P.listens.add(m.p); return down(P, { t: 'd', p: m.p, v: api.get(m.p) }); }
    if (m.t === 'unlisten') return P.listens.delete(m.p);
    if (m.t === 'get') return down(P, { t: 'd', p: m.p, v: api.get(m.p) });
    if (m.t === 'od') { if (m.on) P.ods.set(m.p, 1); else P.ods.delete(m.p); return; }
    if (m.t === 'put') { if (m.h && canon(clean(m.h.v)) !== canon(api.get(m.p))) return down(P, { t: 'ack', id: m.id, ok: false, err: 'stale' }); commit(P, [[m.p, m.v]]); return down(P, { t: 'ack', id: m.id, ok: true }); }
  }
  const server = http.createServer((q, r) => {
    const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-max-age': '600', 'content-type': 'application/json', 'cache-control': 'no-store' };
    if (q.method === 'OPTIONS') { r.writeHead(204, h); return r.end(); }
    const u = new URL(q.url, 'http://x'), [, pid, what] = u.pathname.split('/'), P = byPid.get(pid); if (!P) { r.writeHead(404, h); return r.end(); }
    const say = (f) => lane(P, 'up', () => { const s = JSON.stringify(f()); lane(P, 'down', () => { r.writeHead(200, h); r.end(s); }); });
    if (what === 'time') return say(() => ({ now: Date.now() })); if (what === 'peek') return say(() => ({ v: api.get('rooms/' + u.searchParams.get('room') + '/' + u.searchParams.get('path')) }));
    r.writeHead(404, h); r.end();
  });
  server.on('upgrade', (q, sock) => {
    const P = byPid.get(q.url.split('/')[1]); if (!P) return sock.destroy(); const ws = wsAccept(q, sock); P.ws = ws;
    ws.onmessage = (s) => { if (P.cut && !P.quiet || P.lost) return; stats.up += s.length; stats.most = Math.max(stats.most, s.length); if (s.length > 4096) { stats.big++; if (opt.mode === 'relay') { dropAll(P); return ctl(P, { t: 'down', code: 1009 }); } } const m = JSON.parse(s); lane(P, 'up', () => heard(P, m)); };
    ws.onclose = () => { if (P.ws === ws) { P.ws = null; if (pages.get(P.page) === P && !P.cut) dropAll(P); } };
  });
  const port = await new Promise((r) => server.listen(0, '127.0.0.1', () => r(server.address().port)));
  api.port = port;
  return api;
};
module.exports.LINES = LINES;
