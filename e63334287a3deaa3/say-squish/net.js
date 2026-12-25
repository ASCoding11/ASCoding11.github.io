/*
 * Say Squish!: playing together (window.SQNet). The site's usual way: Firebase anonymous sign-in, a room at rooms/sq-<word>-<number>, and every phone writes only
 * its own node, players/<uid>. Traffic goes over the game relay (netrelay.js) with our own test for the prefix, so no shared file had to change.
 *
 * Whoever has been in the room longest runs the show, and says so (g); everybody else follows it. If the runner's phone goes quiet for 3.5 s, or its page is put
 * away, the one who has been there longest carries on from the last thing it heard, scores and all. If two say they run it (one had lost the Wi-Fi and is back),
 * the one with a show going does, and of two of those the one who took over last, because the others have been following that one. Somebody new never takes over
 * before hearing from the runner (grace).
 * A node: n name, c colour, x z h (where you stand; the rules want them), ts, j when you came in, l look, i your thumb "mx,mz,hops,number", k the card you have
 * tapped Ready on, a 1 while your page is put away, f the photo on the last page you put a heart on (show:round.shot).
 * The runner's node also has g the room's settings, when it took over and whether a show is going, s the show (SQShow.packShow), b where everybody is (SQ.pack, then # and the last thumb number it used from each seat), p the last photo. Each update stays far under the relay's 4 KB.
 * Your own person moves on your own phone at once (SQ.solo) and is nudged to where the runner has them; the others are shown a moment in the past (netsmooth.js).
 */
(function (G) {
  'use strict';
  var SQ = G.SQ, Sh = G.SQShow, MAXP = 8, SEND = 66, FRESH = 9000, HOSTFRESH = 3500, LIVE = 1e14, SDK = 'https://www.gstatic.com/firebasejs/10.12.2/', BLOCKED = 'Can\'t reach the game server. Check the Wi-Fi and try again.';
  // the same project and database rules as every other game on the site
  var CONFIG = { apiKey: 'AIzaSyDZD_Ku8cixteXfwkDYzGv3GKiZFF8sRSM', authDomain: 'rumblekarts.firebaseapp.com', databaseURL: 'https://rumblekarts-default-rtdb.firebaseio.com', projectId: 'rumblekarts', storageBucket: 'rumblekarts.firebasestorage.app', messagingSenderId: '910009166464', appId: '1:910009166464:web:cb0f8872c8f06749fc9465' };
  var WORDS = ['mop', 'fig', 'pea', 'bun', 'sock', 'jam', 'wig', 'plum', 'toast', 'duck', 'crumb', 'pickle', 'noodle', 'custard'];
  var Game = null, clean = function (s) { s = String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); return (G.NameFilter ? G.NameFilter.clean(s) : s) || 'Guest'; };
  function load(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { s.remove(); no(new Error(BLOCKED)); }; document.head.append(s); }); }
  function within(p, ms) { return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no(new Error(BLOCKED)); }, ms); })]); }
  // "mop 123", "SQ-MOP-123" or the whole link: 'mop-123', or '' if it isn't a code
  function code(t) { var m = /(?:^|[^a-z])(?:sq-)?([a-z]{3,8})[\s-]*(\d{3})$/.exec(String(t || '').toLowerCase().trim()); return m ? m[1] + '-' + m[2] : ''; }
  function newCode() { return WORDS[Math.floor(Math.random() * WORDS.length)] + '-' + Math.floor(100 + Math.random() * 900); }

  var N = {
    uid: null, db: null, ref: null, all: null, room: '', j: 0, host: false, hostId: null, others: new Map(), away: false, offset: 0, set: { r: 3, f: 6 }, ready: 0, seq: 0, hops: 0, sent: {}, sendT: 0, fullT: 0, elT: 0, seatT: 0, rtt: 0, stats: { b: 0, big: 0, take: 0 },
    code: code, newCode: newCode, clean: clean, start: function (g) { Game = g; },
    now: function () { return Date.now() + N.offset; }, get on() { return !!N.ref; },
    init: async function () {
      if (N.db) return;
      if (!G.firebase || !G.firebase.database) { await within(load(SDK + 'firebase-app-compat.js'), 20000); await within(Promise.all([load(SDK + 'firebase-auth-compat.js'), load(SDK + 'firebase-database-compat.js')]), 20000); }
      if (!G.NetRelay) { await load('../colyseus.js'); await load('../netrelay.js'); await load('../netrelay-config.js'); }
      if (!firebase.apps.length) firebase.initializeApp(CONFIG); var a = firebase.auth();
      try { await within(new Promise(function (ok) { var s = a.onAuthStateChanged(function () { s(); ok(); }); }).then(function () { return a.currentUser || a.signInAnonymously(); }), 25000); } catch (e) { throw new Error(BLOCKED); } N.uid = a.currentUser.uid;
      var db = NetRelay.database(firebase.database(), function (id) { return /^sq-/.test(id); }); await new Promise(function (ok) { setTimeout(ok, 3000); db.ref('.info/serverTimeOffset').once('value', function (s) { N.offset = s.val() || 0; ok(); }); }); db.ref('.info/serverTimeOffset').on('value', function (s) { N.offset = s.val() || 0; }); N.db = db;
    },
    // anything that goes wrong on the way in is said in our own words
    join: function (c) { return N.enter(c).catch(function (e) { throw e && e.ours ? e : new Error(BLOCKED); }); },
    // a room of your own: a code that nobody is using
    create: function () { return (async function () { await N.init(); for (var i = 0; i < 6; i++) { var c = newCode(); if (!(await N.count(c)).n) return c; } throw new Error(BLOCKED); })().catch(function () { throw new Error(BLOCKED); }).then(N.join); },
    // how many others are in a room, and how many of them were heard from just now
    count: async function (c) { var s = await within(N.db.ref('rooms/sq-' + c + '/players').once('value'), 12000), k = { n: 0, near: 0 }; s.forEach(function (q) { var v = q.val(), t = v && N.now() - (+v.ts || 0); if (q.key === N.uid || !v) return; if (t < FRESH) k.n++; if (t < HOSTFRESH) k.near++; }); return k; },
    enter: async function (c) {
      N.leave(); await N.init(); var path = 'rooms/sq-' + c + '/players', k = await N.count(c); if (k.n >= MAXP) throw Object.assign(new Error('That room is full. Eight is the most.'), { ours: true });
      N.room = c; N.others.clear(); N.host = false; N.hostId = null; N.sent = {}; N.fullT = N.sendT = 0; N.ready = 0; N.away = document.hidden; N.elT = N.grace = N.now() + (k.near ? 6000 : 150); N.j = Math.round(N.now()); N.G = null; N.sTxt = N.bTxt = N.pTxt = null; N.out = {}; N.newest = null; N.seen = new Map(); N.hist = [];
      N.ref = N.db.ref(path + '/' + N.uid); N.all = N.db.ref(path); await within(N.ref.set(N.base()), 12000); N.ref.onDisconnect().remove();
      var up = function (s) { if (s.key !== N.uid) N.node(s.key, s.val()); }; N.all.on('child_added', up); N.all.on('child_changed', up); N.all.on('child_removed', function (s) { if (s.key === N.uid) N.again(); else { N.others.delete(s.key); N.elect(); } });
    },
    leave: function () { if (!N.ref) return; try { N.all.off(); N.ref.onDisconnect().cancel(); N.ref.remove(); } catch (e) {} N.ref = N.all = null; N.host = false; N.hostId = null; N.others.clear(); N.room = ''; },
    again: function () { if (!N.ref) return; N.fullT = 0; try { N.ref.onDisconnect().remove(); } catch (e) {} },
    base: function () { var M = Game.M, S = M && M.S, i = Game.me, p = S && i >= 0 ? S.ps[i] : null, t = N.thumb || { mx: 0, mz: 0 }; return { n: Game.name, c: G.SQDraw.LOOKS[Game.look].c, x: p ? Math.round(p.x * 100) / 100 : 0, z: p ? Math.round(p.z * 100) / 100 : 0, h: 0, ts: Math.round(N.now()), j: N.j, l: Game.look, i: Math.round(t.mx * 50) + ',' + Math.round(t.mz * 50) + ',' + N.hops + ',' + N.seq, k: N.ready, a: N.away ? 1 : 0, f: Game.fav }; },
    // everybody who is really here, longest first
    people: function () { var t = N.now(), l = [{ uid: N.uid, name: Game.name, look: Game.look, j: N.j, me: true, k: N.ready, a: N.away }]; N.others.forEach(function (o) { if (t - o.ts < FRESH) l.push(o); }); return l.sort(function (a, b) { return a.j - b.j || (a.uid < b.uid ? -1 : 1); }); },

    // ------------------------------------------------------------------ hearing from the others
    node: function (uid, v) {
      if (!v || typeof v.ts !== 'number') return; var o = N.others.get(uid), i = String(v.i || '').split(',').map(Number), fresh = !o; if (!o) { o = { uid: uid }; N.others.set(uid, o); }
      if (v.ts !== o.ts) o.at = performance.now(); o.ts = v.ts; o.name = clean(v.n); o.look = Math.abs(v.l | 0) % 8; o.j = +v.j || v.ts; o.k = +v.k || 0; o.a = !!v.a; o.mx = SQ.clamp((i[0] || 0) / 50, -1, 1); o.mz = SQ.clamp((i[1] || 0) / 50, -1, 1); o.hops = i[2] | 0; o.q = i[3] | 0; o.v = v.s || v.g ? v : null; i = String(v.g || '').split(','); o.tk = v.g ? (+i[2] || 1) + (i[3] === '1' ? LIVE : 0) : 0;
      Game.voted(uid, v.f); if (fresh || uid === N.hostId && (!o.tk || o.a) || N.host && o.tk) N.elect(); if (uid === N.hostId && !N.host) N.follow(v); if (fresh) Game.people();
    },
    elect: function () {
      if (!N.ref) return; var t = N.now(), live = !!(Game.M && Game.M.ph !== 'end'), best = null, top = 0; N.people().forEach(function (o) { if (!o.me && t - o.ts > HOSTFRESH || live && o.a) return; var k = o.me ? N.host ? N.tk + (live ? LIVE : 0) : 0 : o.tk; if (!best || k > top) { best = o; top = k; } }); var id = best ? best.uid : N.uid; if (id === N.hostId || id === N.uid && !N.host && t < N.grace) return;
      N.hostId = id; if (id === N.uid) N.take(); else { if (N.host) { N.host = false; N.sent = {}; N.ref.update({ s: null, b: null, p: null, g: null }).catch(function () {}); } N.sTxt = N.bTxt = null; N.newest = null; N.snaps = []; N.hist = []; N.lag = G.NetSmooth.lag({ start: 110 }); var o = N.others.get(id); if (o && o.v) N.follow(o.v); } Game.people();
    },
    // the show is ours to run now
    take: function () {
      N.host = true; N.tk = Math.round(N.now()); N.sTxt = null; N.out = {}; N.sent = {}; N.seen = new Map(); N.acc = 0; var M = Game.M; if (!M || M.ph === 'end') return; N.stats.take++;
      if (M.ph === 'play' && N.newest) { var S = N.newest.S, D = M.S; S.said = D.said; S.pics = D.pics; S.ps.forEach(function (p, i) { p.step = D.ps[i].step || 0; p.jig = p.vj = 0; p.st = SQ.stats(); }); M.S = S; Game.swap(); } N.newest = null; N.snaps = []; if (N.last) N.out.p = N.last;
    },
    show: function (M) { N.ready = 0; N.out = {}; N.last = null; delete N.sent.s; N.seen = new Map(); N.seats(M); },
    awake: function (o) { return !!o && !o.a && (o.me || N.now() - o.ts < 4000); },
    // who sits where: a phone that went away leaves its seat to a bot, a new friend takes a bot's
    seats: function (M) {
      var here = new Map(N.people().map(function (o) { return [o.uid, o]; })), free = M.seats.filter(function (s) { return s.bot && (!s.uid || !here.has(s.uid)); }).sort(function (a, b) { return (a.uid ? 1 : 0) - (b.uid ? 1 : 0); });
      M.seats.forEach(function (s) { if (s.uid) { var o = here.get(s.uid); s.bot = !N.awake(o); here.delete(s.uid); } }); here.forEach(function (o) { if (!N.awake(o)) return; var s = free.shift(); if (s) { s.uid = o.uid; s.name = o.name; s.bot = false; } else if (M.ph === 'intro' && M.seats.length < MAXP) Sh.add(M, { uid: o.uid, name: o.name, look: Game.freeLook(M, o.look), bot: false }); });
    },
    inputs: function (M) { return M.seats.map(function (s) { if (s.bot) return null; if (s.uid === N.uid) return N.thumb; var o = N.others.get(s.uid), h, now = performance.now(); if (!o) return null; h = N.seen.get(s.uid); if (!h) N.seen.set(s.uid, h = { n: o.hops, t: 0 }); if (o.hops !== h.n) { h.n = o.hops; h.t = now + 260; } var hop = now < h.t; if (hop && M.S && M.S.ps[M.seats.indexOf(s)].air) { h.t = 0; hop = false; } return { mx: o.mx, mz: o.mz, hop: hop }; }); },
    token: function (M) { return (M.id % 1e6) * 10 + M.at + 1; },
    allReady: function (M) { var k = N.token(M), l = N.people().filter(N.awake); return l.length > 0 && l.every(function (o) { return o.k === k; }); },

    // ------------------------------------------------------------------ following the runner
    follow: function (v) {
      if (v.g) { var g = String(v.g).split(','); N.set = { r: SQ.clamp(+g[0] || 3, 1, 9), f: SQ.clamp(g[1] | 0, 0, 8) }; } if (!v.g) return; if (!v.s) { if (N.sTxt) { N.sTxt = null; Game.follow(null); } return; }
      if (v.s !== N.sTxt) { var M = Sh.unpackShow(v.s, clean); if (!M) return; var was = Game.M, key = M.id + ':' + M.at; if (!was || was.id !== M.id) { M.pics = []; } else { M.pics = was.pics; M.S = was.at === M.at ? was.S : null; ['shown', 'boards', 'stomps', 'bonks', 'favs'].forEach(function (k) { M[k] = was[k]; }); } if (N.key !== key) { N.key = key; N.newest = null; N.snaps = []; M.S = null; N.lag = G.NetSmooth.lag({ start: 110 }); N.hist = []; } N.sTxt = v.s; Game.follow(M); }
      if (v.p && v.p !== N.pTxt) { N.pTxt = v.p; N.pic(v.p); } if (v.b && v.b !== N.bTxt) { N.bTxt = v.b; N.snapshot(v.b); }
    },
    pic: function (t) { var M = Game.M, i = t.indexOf('!'), p; if (!M || +t.slice(0, i) !== M.id % 1e6) return; p = Sh.unpackPic(t.slice(i + 1)); if (!p || p.at.length > M.seats.length) return; N.last = t; i = M.pics.findIndex(function (q) { return q.r === p.r && q.s === p.s; }); if (i < 0) M.pics.push(p); else if (Sh.packPic(M.pics[i]) !== t.slice(t.indexOf('!') + 1)) M.pics[i] = p; },
    snapshot: function (t) {
      var M = Game.M, a = t.split('#'), S = SQ.unpack(a[0]), now = performance.now(); if (!S || !M || M.ph !== 'play' || S.n !== M.seats.length || S.seed !== ((M.seed + M.at * 7919) >>> 0)) return; if (N.newest && S.tick <= N.newest.S.tick) return;
      var ms = S.tick * 1000 / 60, q = (a[1] || '').split(','), i = Game.me, ack = i >= 0 ? parseInt(q[i], 36) : NaN; N.lag.note(ms, now); N.newest = { S: S, t: ms, at: now, ack: ack }; N.snaps.push(N.newest); if (N.snaps.length > 30) N.snaps.shift();
      if (!M.S) { M.S = SQ.unpack(a[0]); M.S.pics = []; Game.swap(true); } if (ack >= 0) { var r = (N.seq - ack) / 60; N.rtt += (SQ.clamp(r, 0, 1) - N.rtt) * (N.rtt ? 0.12 : 1); } if (i >= 0) N.mend(M.S, S, i, ack);
    },
    // where the runner has me against where I was then: close the gap gently, and take a knock at once
    mend: function (D, S, i, ack) {
      var p = D.ps[i], h = S.ps[i], was = N.hist[ack % 256], hit = h.down > p.down + 0.25 || h.flat > p.flat + 0.25 || h.ouch > p.ouch + 0.25, dx, dz, k; D.fx = D.fx || []; p.sum = h.sum; p.safe = h.safe;
      if (h.off > 0 || p.off > 0) { if (!p.off && h.off > 0) { D.fx.push({ k: 'off', p: i, s: h.x < 0 ? -1 : 1 }); } else if (p.off > 0 && !h.off) D.fx.push({ k: 'back', p: i }); p.off = h.off; if (!h.off) { p.x = h.x; p.z = h.z; p.y = p.vx = p.vz = p.vy = 0; p.air = false; N.hist = []; } return; }
      if (!was || was.n !== ack) { dx = h.x - p.x; dz = h.z - p.z; k = 0.5; } else { dx = h.x - was.x; dz = h.z - was.z; k = Math.hypot(dx, dz) > 1.1 ? 1 : hit ? 0.8 : 0.16; } p.x += dx * k; p.z += dz * k; N.hist.forEach(function (q) { q.x += dx * k; q.z += dz * k; });
      if (hit) { p.vx = h.vx; p.vz = h.vz; p.smile = h.smile; D.fx.push(h.flat > p.flat + 0.25 ? { k: 'flat', p: i, by: N.near(S, i) } : { k: 'bonk', p: i, by: N.near(S, i), v: h.down > 0 ? 1 : 0.5 }); if (h.down > p.down + 0.25) D.fx.push({ k: 'fell', p: i }); p.down = h.down; p.flat = h.flat; p.ouch = h.ouch; p.side = h.side; } if (h.smile < p.smile - 0.4) p.smile = h.smile;
    },
    near: function (S, i) { var b = -1, d = 9; S.ps.forEach(function (q, k) { if (k === i || q.off) return; var e = Math.hypot(q.x - S.ps[i].x, q.z - S.ps[i].z) - (q.air ? 0.8 : 0) - (q.used ? 0.8 : 0); if (e < d) { d = e; b = k; } }); return b; },
    mirror: function (M, dt, thumb) {
      var D = M.S, n = N.newest, now = performance.now(), i, a, b, k, me = Game.me, l = N.snaps; if (!D || !n) return; D.fx = D.fx || []; D.ev.length = 0; var S = n.S, was = D.ph;
      var T = N.lag.time(now); for (i = l.length - 1; i > 0 && l[i].t > T; i--); a = l[i]; b = l[i + 1] || a; k = b === a ? 0 : SQ.clamp((T - a.t) / (b.t - a.t), 0, 1); var over = b === a ? SQ.clamp((T - a.t) / 1000, 0, 0.12) : 0;
      ['shot', 'len', 'star', 'order', 'hold', 'phone', 'shots'].forEach(function (f) { D[f] = S[f]; }); ['x', 'y', 'w', 'h'].forEach(function (f) { D.frame[f] = a.S.frame[f] + (b.S.frame[f] - a.S.frame[f]) * k; D.to[f] = S.to[f]; });
      S.props.forEach(function (q, j) { if (!D.props[j] || D.props[j].x !== q.x) D.props[j] = { x: q.x, z: q.z, k: q.k, down: q.down }; else if (q.down && !D.props[j].down) { D.props[j].down = q.down; D.fx.push({ k: 'board', b: j }); } }); D.props.length = S.props.length;
      // the clock is shown as it will be when a thumb moved now gets there
      D.ph = S.ph; D.t = Math.max(0, S.t - (now - n.at) / 1000 - (S.ph === 'go' ? N.rtt : 0));
      for (i = 0; i < D.ps.length; i++) {
        var p = D.ps[i], A = a.S.ps[i], B = b.S.ps[i], jump = Math.hypot(A.x - B.x, A.z - B.z) > 1.4 || !!A.off !== !!B.off; if (i === me) continue; var q = jump && k > 0.5 ? B : A, w = jump ? 0 : k; p.x = q.x + (B.x - A.x) * w + q.vx * over; p.y = Math.max(0, q.y + (B.y - A.y) * w); p.z = q.z + (B.z - A.z) * w + q.vz * over; p.vx = q.vx; p.vz = q.vz; p.vy = q.vy;
        if (q.down > p.down + 0.2) D.fx.push({ k: 'fell', p: i }, { k: 'bonk', p: i, by: N.near(a.S, i), v: 1 }); if (q.flat > p.flat + 0.2) D.fx.push({ k: 'flat', p: i, by: N.near(a.S, i) }); if (q.air && !p.air) D.fx.push({ k: 'hop', p: i }); if (!q.air && p.air) D.fx.push({ k: 'land', p: i }); if (q.off && !p.off) D.fx.push({ k: 'off', p: i, s: q.x < 0 ? -1 : 1 });
        ['flat', 'down', 'side', 'off', 'held', 'ouch', 'air', 'face', 'safe', 'used', 'calm', 'mx', 'mz', 'cd'].forEach(function (f) { p[f] = q[f]; }); p.sum = S.ps[i].sum; p.smile = A.smile + (B.smile - A.smile) * w;
      }
      if (D.hold !== D.was && D.hold >= 0) D.fx.push({ k: 'phone', p: D.hold }); D.was = D.hold;
      N.acc = Math.min(0.12, (N.acc || 0) + dt); while (N.acc >= SQ.DT) { N.acc -= SQ.DT; N.seq++; if (me >= 0 && D.ph !== 'show' && D.ph !== 'over') { SQ.solo(D, me, thumb()); D.ev.forEach(function (e) { if (e.k === 'hop') N.hops++; if (e.k === 'hop' || e.k === 'land') D.fx.push(e); }); } if (me >= 0) N.hist[N.seq % 256] = { n: N.seq, x: D.ps[me].x, z: D.ps[me].z }; }
      if (was !== D.ph) { if (D.ph === 'go') D.fx.push({ k: 'go' }); if (D.ph === 'over') D.fx.push({ k: 'over' }); } if (D.ph === 'show' || D.ph === 'over') { var pic = M.pics.filter(function (q) { return q.r === M.at && q.s === S.shot; })[0]; if (pic && D.pics.indexOf(pic) < 0) { D.pics.push(pic); D.fx.push({ k: 'snap', pic: pic }); } }
      D.ev = D.fx; D.fx = []; D.tick = S.tick;
    },

    // ------------------------------------------------------------------ every frame. thumb(): {mx, mz, hop} now
    frame: function (dt, thumb) {
      if (!N.ref) return; var now = N.now(), M = Game.M, S; if (now > N.elT) { N.elT = now + 500; N.elect(); }
      if (N.host && M) {
        if (now > (N.seatT || 0)) { N.seatT = now + 500; if (M.ph !== 'end') N.seats(M); }
        N.acc = Math.min(0.15, (N.acc || 0) + dt); while (N.acc >= SQ.DT) { N.acc -= SQ.DT; N.seq++; var t = thumb(); N.thumb = { mx: t.mx, mz: t.mz, hop: t.hop }; var go = M.ph === 'intro' && N.allReady(M); Sh.step(M, N.inputs(M), go); S = M.S; if (M.ph === 'play' && S && S.ev.length) { S.ev.slice().forEach(Game.event); if (S.ev.some(function (e) { return e.k === 'snap'; })) { Game.words(M.pics[M.pics.length - 1]); N.out.p = N.last = M.id % 1e6 + '!' + Sh.packPic(M.pics[M.pics.length - 1]); } } if (M.ev.length) { delete N.sent.s; N.sendT = 0; } }
      } else { var h = null; if (M && M.ph === 'play') { N.mirror(M, dt, function () { h = thumb(); return h; }); if (M.S && M.S.ev.length) { var l = M.S.ev; M.S.ev = []; l.forEach(Game.event); } } else if (M) M.t = Math.max(0, M.t - dt); h = h || thumb(); N.thumb = { mx: h.mx, mz: h.mz }; }
      if (now - N.sendT >= (M && M.ph === 'play' ? G.NetRelay.enabled ? SEND : 100 : 400)) { N.sendT = now; N.send(); }
    },
    send: function () {
      if (!N.ref) return; var u = N.base(), now = u.ts, M = Game.M, k, o = N.out || {};
      if (N.host) { u.g = N.set.r + ',' + N.set.f + ',' + N.tk + ',' + (M && M.ph !== 'end' ? 1 : 0); if (M) { if (!N.sent.s || now > (N.showT || 0) || M.seats.map(function (s) { return s.uid + s.bot; }).join() !== N.seatTxt) { N.showT = now + 1500; N.seatTxt = M.seats.map(function (s) { return s.uid + s.bot; }).join(); u.s = Sh.packShow(M); } if (M.ph === 'play' && M.S) u.b = SQ.pack(M.S) + '#' + M.seats.map(function (s) { var q = N.others.get(s.uid); return q && !s.bot ? (q.q + Math.min(30, Math.round((performance.now() - q.at) * 0.06))).toString(36) : ''; }).join(','); if (o.p) u.p = o.p; N.out = {}; } else u.s = null; }
      // only what changed; everything every 3 s, in case the server dropped us while the Wi-Fi was away
      var keep = {}; for (k in u) keep[k] = u[k]; if (now > N.fullT) { N.fullT = now + 3000; if (N.host && M) { u.s = u.s || N.sent.s || Sh.packShow(M); if (N.last) u.p = N.last; } } else for (k in u) if (k !== 'ts' && N.sent[k] === u[k]) delete u[k]; for (k in keep) N.sent[k] = keep[k]; if (u.s) N.sent.s = u.s;
      var z = JSON.stringify(u).length; N.stats.b++; N.stats.big = Math.max(N.stats.big, z); N.ref.update(u).catch(function () { N.again(); });
    }
  };
  document.addEventListener('visibilitychange', function () { if (!N.ref) return; N.away = document.hidden; if (!N.away) N.hist = []; N.sendT = N.fullT = 0; if (N.away && N.host) { delete N.sent.s; } N.send(); N.elT = N.now() + (N.away ? 0 : 700); if (N.away) N.elect(); });
  setInterval(function () { if (N.ref && document.hidden) { N.elect(); N.send(); } }, 1000); addEventListener('pagehide', function () { if (N.ref) try { N.ref.remove(); } catch (e) {} }); addEventListener('pageshow', function (e) { if (e.persisted && N.ref) { N.fullT = 0; N.again(); } });
  G.SQNet = N;
})(window);
