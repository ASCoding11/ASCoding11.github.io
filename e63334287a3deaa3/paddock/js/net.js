/*
 * Full Paddock: online rooms, up to eight people. A room is rooms/fp-<code>/players/<uid> in the shared database (through
 * the game relay when it is on). Every browser writes only its own node:
 *   n name, c a number, x, z, h, ts as the shared rules need, then vx, vz, w how fast the path is turning, st steering,
 *   th gas, br brake, d metres driven since the line, l lap, f finish time, b best lap, r the race those belong to,
 *   cr car, pt paint, j when it joined, hd 1 while its page is hidden, rd the room's settings and race (from the host),
 *   bt the computer cars (from whoever is running them).
 * The host is whoever has been in the room longest. The computer cars are driven by the longest-standing person in the race
 * whose page is showing; if they leave, the next one takes the cars over where they are.
 */
(function () {
  'use strict';
  const FP = window.FP, CFG = { apiKey: 'AIzaSyDZD_Ku8cixteXfwkDYzGv3GKiZFF8sRSM', authDomain: 'rumblekarts.firebaseapp.com', databaseURL: 'https://rumblekarts-default-rtdb.firebaseio.com', projectId: 'rumblekarts', storageBucket: 'rumblekarts.firebasestorage.app', messagingSenderId: '910009166464', appId: '1:910009166464:web:cb0f8872c8f06749fc9465' };
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/', FRESH = 8000, MAX = 8, OPEN = 5, FAR = 4000;
  const BLOCKED = 'Couldn’t reach the game server. School and work networks sometimes block it. Try another network, or race the computer.';
  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(BLOCKED)); document.head.appendChild(s); });
  const limit = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(BLOCKED)), ms); })]).finally(() => clearTimeout(t)); };
  const num = (v, a, b) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : 0; }, hex = (p, d) => /^#[0-9a-f]{6}$/i.test(p) ? p : d;

  const N = {
    ready: false, uid: null, db: null, relay: false, off: 0, room: '', j: 0, others: new Map(), rd: null, refs: null, node: null, MAX,
    now() { return Date.now() + N.off; },
    cleanName(n) { n = String(n || '').replace(/[^\p{L}\p{N} \-.'!?]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14); return window.NameFilter ? NameFilter.clean(n) : n; },
    cleanRoom(s) { return String(s || '').toLowerCase().replace(/^.*#/, '').replace(/^fp-/, '').replace(/[^a-z0-9-]/g, '').replace(/^-+/, '').slice(0, 17); },
    init() {
      if (N.ready) return Promise.resolve(); if (N.wait) return N.wait;
      const fb = window.firebase && firebase.database ? Promise.resolve() : load(SDK + 'firebase-app-compat.js').then(() => load(SDK + 'firebase-auth-compat.js')).then(() => load(SDK + 'firebase-database-compat.js'));
      const relay = (window.Colyseus ? Promise.resolve() : load('../colyseus.js')).then(() => window.NetRelay ? 0 : load('../netrelay.js')).then(() => window.RELAY_ROOMS ? 0 : load('../netrelay-config.js?v=fp1')).catch(() => {});
      return (N.wait = Promise.all([fb, relay]).then(() => { if (!firebase.apps.length) firebase.initializeApp(CFG); const a = firebase.auth(); return limit(new Promise((r) => { const un = a.onAuthStateChanged(() => { un(); r(); }); }).then(() => a.currentUser || a.signInAnonymously()), 25000); })
        .then(() => { N.uid = firebase.auth().currentUser.uid; N.db = firebase.database(); if (window.NetRelay && NetRelay.enabled && window.RELAY_ROOMS && window.Colyseus) { try { N.db = NetRelay.database(N.db, window.RELAY_ROOMS); N.relay = !!window.RELAY_ROOMS('fp-test'); } catch (e) { N.db = firebase.database(); N.relay = false; } }
          return new Promise((r) => { setTimeout(r, 3000); N.db.ref('.info/serverTimeOffset').once('value', (s) => { N.off = s.val() || 0; r(); }); }); })
        .then(() => { N.ready = true; N.db.ref('.info/serverTimeOffset').on('value', (s) => { N.off = s.val() || 0; }); }).finally(() => { N.wait = null; }));
    },
    fresh(v) { return !!v && N.now() - (+v.ts || 0) < FRESH; },
    peek(code) { return limit(N.db.ref('rooms/fp-' + code + '/players').once('value'), 10000).then((s) => { const l = {}; s.forEach((c) => { if (c.key !== N.uid && N.fresh(c.val())) l[c.key] = c.val(); }); return l; }); },
    isOpen: () => /^fp-open-\d$/.test(N.room),
    // the fullest open room that still has a seat, or an empty one
    async quick() { await N.init(); const L = await Promise.all(Array.from({ length: OPEN }, (_, i) => N.peek('open-' + (i + 1)).then((l) => ({ c: 'open-' + (i + 1), n: Object.keys(l).length, l })))); L.sort((a, b) => b.n - a.n); const q = L.find((r) => r.n > 0 && r.n < MAX) || L.find((r) => r.n === 0); if (!q) throw new Error('Every open room is full right now. Try again in a minute, or make your own.'); return N.join(q.c, q.l); },
    async join(code, seen) {
      await N.init(); N.leave(); const l = seen || await N.peek(code); if (Object.keys(l).length >= MAX) throw new Error('That room is full. Try another code.');
      N.room = 'fp-' + code; N.others = new Map(); N.rd = null; N.j = Math.round(N.now()); for (const k in l) N.take(k, l[k]);
      const p = N.db.ref('rooms/' + N.room + '/players'), me = p.child(N.uid); N.refs = { p, me };
      try { await limit(me.set(N.node()), 10000); } catch (e) { N.refs = null; N.room = ''; throw e.message === BLOCKED ? e : new Error('The game server turned the room down.'); }
      me.onDisconnect().remove(); const up = (s) => { if (s.key !== N.uid) N.take(s.key, s.val()); }; p.on('child_added', up); p.on('child_changed', up); p.on('child_removed', (s) => { N.others.delete(s.key); });
      N.full = 0; N.timer = setInterval(N.pulse, N.relay ? 66 : 110); return code;
    },
    leave() { clearInterval(N.timer); const r = N.refs; N.refs = null; if (r) { try { r.p.off(); r.me.onDisconnect().cancel(); r.me.remove(); } catch (e) { } } N.room = ''; N.others = new Map(); N.rd = null; },
    // the whole node now and then, and while racing only what moves in between
    pulse() { if (!N.refs) return; const o = N.node(), t = N.now(); if (t - N.full > 2500 || N.dirty) { N.full = t; N.dirty = false; N.refs.me.set(o).catch(() => {}); return; } if (!o.r) return; const m = {}; for (const k of ['x', 'z', 'h', 'vx', 'vz', 'w', 'st', 'th', 'br', 'd', 'l', 'f', 'b', 'r', 'hd', 'ts']) m[k] = o[k]; m.bt = o.bt || null; N.refs.me.update(m).catch(() => {}); },
    // a car's movement out of a message, onto what we already had of it
    motion(o, v, ts) { if (o.x == null) { o.x = num(v.x, -FAR, FAR); o.z = num(v.z, -FAR, FAR); o.h = num(v.h, -9, 9); o.jump = true; } o.ts = ts; o.tx = num(v.x, -FAR, FAR); o.tz = num(v.z, -FAR, FAR); o.th = num(v.h, -9, 9); o.vx = num(v.vx, -130, 130); o.vz = num(v.vz, -130, 130); o.w = num(v.w, -4, 4); o.d = num(v.d, -500, 1e6); o.l = num(v.l, 0, 99) | 0; o.f = num(v.f, 0, 1e5); o.b = num(v.b, 0, 1e4); return o; },
    // another player's node: checked, kept, and turned into where the car is heading
    take(id, v) {
      if (!v || typeof v !== 'object') return; const w = +v.ts || 0; let o = N.others.get(id); if (o && w < o.ts) return; const r = String(v.r || '').slice(0, 24); if (!o) N.others.set(id, o = { id, bots: {} }); if (o.r !== r) { o.x = null; o.bots = {}; o.r = r; }
      N.motion(o, v, w); o.st = num(v.st, -1, 1); o.gas = num(v.th, 0, 1); o.br = num(v.br, 0, 1); o.hd = v.hd === 1; o.n = N.cleanName(v.n) || 'Driver'; o.j = +v.j || w; o.cr = FP.hasCar(v.cr) ? v.cr : 'pim'; o.pt = hex(v.pt, FP.carOf(o.cr).paint);
      const seen = {}; if (typeof v.bt === 'string' && v.bt.length < 1200) for (const s of v.bt.split(';').slice(0, MAX)) { const a = s.split(',').map(Number), i = a[0] | 0; if (a.length < 11 || i < 0 || i >= MAX) continue; const [, x, z, h, vx, vz, q, d, l, f, b] = a; seen[i] = 1; N.motion(o.bots[i] || (o.bots[i] = {}), { x, z, h, vx, vz, w: q, d, l, f, b }, w); } for (const i in o.bots) if (!seen[i]) delete o.bots[i];
      o.rd = v.rd ? N.cleanRd(v.rd) : null;
    },
    // the room's settings and its race, as the host sent them
    cleanRd(q) {
      if (!q || typeof q !== 'object' || !q.id) return null; const T = FP.TRACKS.find((t) => t.id === q.t) || FP.TRACKS[0], cl = FP.CLASSES.some((c) => c.id === q.cl) ? q.cl : '', race = q.s === 'r' && Array.isArray(q.grid);
      const o = { id: String(q.id).slice(0, 24), s: race ? 'r' : 'l', t: T.id, laps: num(q.laps, 1, 12) | 0 || 3, cl, tod: ['morning', 'day', 'evening', 'night'].includes(q.tod) ? q.tod : '', wet: T.oval ? 0 : num(q.wet, 0, 1), fill: q.fill ? 1 : 0, lv: num(q.lv, 0, 3) | 0, at: +q.at || 0, t0: +q.t0 || 0 };
      if (race) o.grid = q.grid.slice(0, MAX).filter((g) => g && FP.hasCar(g.c)).map((g) => ({ u: String(g.u || '').slice(0, 64), c: g.c, p: hex(g.p, FP.carOf(g.c).paint), no: num(g.no, 1, 99) | 0 || 7, n: N.cleanName(g.n) || 'Driver', s: g.s == null ? null : num(g.s, -1, 1), t: FP.cleanTune(g.t) })); return o;
    },
    // everybody here, longest first
    people() { const a = [{ id: N.uid, j: N.j, me: true }]; for (const o of N.others.values()) if (N.fresh(o)) a.push(o); return a.sort((p, q) => p.j - q.j || (p.id < q.id ? -1 : 1)); },
    get host() { return N.people()[0].me === true; },
    // where a car is now: carried on from its last message along the curve it was on, with corrections eased in
    move(o, dt) {
      const age = Math.max(0, Math.min(0.5, (N.now() - o.ts) / 1000)), v = Math.hypot(o.vx, o.vz), c = Math.atan2(o.vx, o.vz) + o.w * age * 0.5, x = o.tx + Math.sin(c) * v * age, z = o.tz + Math.cos(c) * v * age, h = o.th + o.w * age; o.v = v; o.age = age;
      if (o.jump || Math.hypot(x - o.x, z - o.z) > 16) { o.x = x; o.z = z; o.h = h; o.jump = false; } else { o.x += o.vx * dt; o.z += o.vz * dt; const k = 1 - Math.exp(-dt * 8); o.x += (x - o.x) * k; o.z += (z - o.z) * k; o.h = FP.wrap(o.h + FP.wrap(h - o.h) * k); }
    }
  };
  window.Net = N; addEventListener('pagehide', () => N.leave());
})();
