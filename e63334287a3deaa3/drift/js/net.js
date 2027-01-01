/*
 * Slide Squad: online rooms, up to eight. Rooms live at rooms/df-<code>/players/<uid> in the shared database (through the
 * game relay when it is on). Every browser writes only its own node: { n name, c paint number, x, z, h, ts } as the shared
 * rules need, plus cr car, lk look, y, vx, vz, w how fast its path is turning, st steering, s slide, p points in the bank,
 * ch chain, ml multiplier, r the round those points are for, j when it joined, and rd the round (from the host only).
 * The host is whoever has been in the room longest. If they leave, the next one carries on with the round everybody
 * already has. Bots need no messages: they are worked out from the round's id (makeBot in core.js).
 */
(function () {
  'use strict';
  const CFG = { apiKey: 'AIzaSyDZD_Ku8cixteXfwkDYzGv3GKiZFF8sRSM', authDomain: 'rumblekarts.firebaseapp.com', databaseURL: 'https://rumblekarts-default-rtdb.firebaseio.com', projectId: 'rumblekarts', storageBucket: 'rumblekarts.firebasestorage.app', messagingSenderId: '910009166464', appId: '1:910009166464:web:cb0f8872c8f06749fc9465' };
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/', FRESH = 8000, MAX = 8;
  const BLOCKED = 'Couldn’t reach the game server. School and work networks sometimes block it. Try another network, or play against the bots.';
  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(BLOCKED)); document.head.appendChild(s); });
  const limit = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(BLOCKED)), ms); })]).finally(() => clearTimeout(t)); };
  const num = (v, a, b) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : 0; };

  const N = {
    ready: false, uid: null, db: null, relay: false, off: 0, room: '', j: 0, others: new Map(), rd: null, refs: null, node: null, MAX,
    now() { return Date.now() + N.off; },
    // ok, heard, asOf: tell a page that lost its own signal from others who left (NetRelay.keepUp in netrelay.js fills them in on every join)
    ok: Infinity, heard() {}, asOf() { return N.now(); },
    get lost() { return N.now() > N.asOf(); },
    cleanName(n) { n = String(n || '').replace(/[^\p{L}\p{N} \-.'!?]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14); return window.NameFilter ? NameFilter.clean(n) : n; },
    cleanRoom(s) { return String(s || '').toLowerCase().replace(/^.*#/, '').replace(/^df-/, '').replace(/[^a-z0-9-]/g, '').replace(/^-+/, '').slice(0, 17); },
    init() {
      if (N.ready) return Promise.resolve(); if (N.wait) return N.wait;
      const fb = window.firebase && firebase.database ? Promise.resolve() : load(SDK + 'firebase-app-compat.js').then(() => load(SDK + 'firebase-auth-compat.js')).then(() => load(SDK + 'firebase-database-compat.js'));
      const relay = (window.Colyseus ? Promise.resolve() : load('../colyseus.js')).then(() => window.NetRelay ? 0 : load('../netrelay.js')).then(() => window.RELAY_ROOMS ? 0 : load('../netrelay-config.js?v=20261224')).catch(() => {});
      return (N.wait = Promise.all([fb, relay]).then(() => { if (!firebase.apps.length) firebase.initializeApp(CFG); const a = firebase.auth(); return limit(new Promise((r) => { const un = a.onAuthStateChanged(() => { un(); r(); }); }).then(() => a.currentUser || a.signInAnonymously()), 25000); })
        .then(() => { N.uid = firebase.auth().currentUser.uid; N.db = firebase.database(); if (window.NetRelay && NetRelay.enabled && window.RELAY_ROOMS && window.Colyseus) { try { N.db = NetRelay.database(N.db, window.RELAY_ROOMS); N.relay = !!window.RELAY_ROOMS('df-test'); } catch (e) { N.db = firebase.database(); N.relay = false; } }
          return new Promise((r) => { setTimeout(r, 3000); N.db.ref('.info/serverTimeOffset').once('value', (s) => { N.off = s.val() || 0; r(); }); }); })
        .then(() => { N.ready = true; N.db.ref('.info/serverTimeOffset').on('value', (s) => { N.off = s.val() || 0; }); }).finally(() => { N.wait = null; }));
    },
    fresh(v, t) { return !!v && (t || N.asOf()) - (+v.ts || 0) < FRESH; },
    peek(code) { return limit(N.db.ref('rooms/df-' + code + '/players').once('value'), 10000).then((s) => { const l = {}; s.forEach((c) => { if (c.key !== N.uid && N.fresh(c.val(), N.now())) l[c.key] = c.val(); }); return l; }); },
    // the fullest open room that still has a seat, or an empty one
    async quick(kind) { await N.init(); const base = kind === 'battle' ? 'clash-' : 'cruise-', L = await Promise.all([1, 2, 3, 4, 5].map((i) => N.peek(base + i).then((l) => ({ c: base + i, n: Object.keys(l).length, l })))); L.sort((a, b) => b.n - a.n); const q = L.find((r) => r.n > 0 && r.n < MAX) || L.find((r) => r.n === 0); if (!q) throw new Error('Every open room is full right now. Try again in a minute, or make your own.'); return N.join(q.c, q.l); },
    async join(code, seen) {
      await N.init(); N.leave(); const l = seen || await N.peek(code); if (Object.keys(l).length >= MAX) throw new Error('That room is full. Try another code.');
      N.room = 'df-' + code; N.others = new Map(); N.rd = null; N.j = Math.round(N.now()); if (window.NetRelay && NetRelay.keepUp) NetRelay.keepUp(N); for (const k in l) N.take(k, l[k]);
      const p = N.db.ref('rooms/' + N.room + '/players'), me = p.child(N.uid); N.refs = { p, me };
      // The check for the last seat is shared (netkeep.js): two people can press Join for it at the same moment.
      try { await limit(window.NetKeep && NetKeep.enter ? NetKeep.enter({ players: p, me }, N.uid, N.node(), MAX, N.now(), FRESH) : me.set(N.node()), 10000); } catch (e) { N.refs = null; N.room = ''; throw e.message === BLOCKED ? e : new Error(e.full ? 'That room is full. Try another code.' : 'The game server turned the room down.'); }
      me.onDisconnect().remove(); const up = (s) => { if (s.key !== N.uid) N.take(s.key, s.val()); }; p.on('child_added', up); p.on('child_changed', up); p.on('child_removed', (s) => { if (s.key === N.uid) N.dirty = true; else N.others.delete(s.key); });
      N.full = 0; N.timer = setInterval(N.pulse, N.relay ? 66 : 110); return code;
    },
    leave() { clearInterval(N.timer); const r = N.refs; N.refs = null; if (r) { try { r.p.off(); r.me.onDisconnect().cancel(); r.me.remove(); } catch (e) { } } N.room = ''; N.others = new Map(); N.rd = null; },
    // the whole node now and then, and in between only what moves
    pulse() { if (!N.refs) return; if (document.hidden && N.hid) N.hid(); const o = N.node(), t = N.now(), ok = () => N.heard(t); if (t - N.full > 2500 || N.dirty) { N.full = t; N.dirty = false; N.refs.me.set(o).then(ok).catch(() => {}); return; } const m = {}; for (const k of ['x', 'y', 'z', 'h', 'vx', 'vz', 'w', 'st', 's', 'p', 'ch', 'ml', 'r', 'ts']) m[k] = o[k]; N.refs.me.update(m).then(ok).catch(() => {}); },
    // another player's node: checked, kept, and turned into where the car is heading
    take(id, v) {
      if (!v || typeof v !== 'object') return; const w = +v.ts || 0; let o = N.others.get(id); if (o && w < o.ts) return; if (!o) N.others.set(id, o = { id, x: num(v.x, -900, 900), y: num(v.y, -50, 90), z: num(v.z, -900, 900), h: num(v.h, -9, 9), fresh: true });
      o.ts = w; o.n = N.cleanName(v.n) || 'Driver'; o.j = +v.j || w; o.cr = String(v.cr || 'sprig').slice(0, 12); if (v.lk && typeof v.lk === 'object') o.lk = v.lk; o.tx = num(v.x, -900, 900); o.ty = num(v.y, -50, 90); o.tz = num(v.z, -900, 900); o.th = num(v.h, -9, 9); o.vx = num(v.vx, -110, 110); o.vz = num(v.vz, -110, 110); o.w = num(v.w, -4, 4); o.st = num(v.st, -1, 1); o.s = num(v.s, 0, 6); o.p = Math.round(num(v.p, 0, 1e8)); o.ch = Math.round(num(v.ch, 0, 1e8)); o.ml = num(v.ml, 1, 8); o.r = String(v.r || '');
      if (v.rd && typeof v.rd === 'object' && v.rd.id) o.rd = { id: String(v.rd.id).slice(0, 24), k: v.rd.k === 'battle' ? 'battle' : 'free', p: DR.PLACES.some((q) => q.id === v.rd.p) ? v.rd.p : 'lot', t0: +v.rd.t0 || 0 };
    },
    // everybody here, longest first
    people() { const a = [{ id: N.uid, j: N.j, me: true }]; for (const o of N.others.values()) if (N.fresh(o)) a.push(o); return a.sort((p, q) => p.j - q.j || (p.id < q.id ? -1 : 1)); },
    get host() { return N.people()[0].me === true; },
    // where that car is now: carried on from its last message along the curve it was on, with corrections eased in
    move(o, dt) {
      const age = Math.max(0, Math.min(0.5, (N.now() - o.ts) / 1000)), v = Math.hypot(o.vx, o.vz), c = Math.atan2(o.vx, o.vz) + o.w * age * 0.5, x = o.tx + Math.sin(c) * v * age, z = o.tz + Math.cos(c) * v * age, h = o.th + o.w * age, D = window.DR;
      if (o.fresh || Math.hypot(x - o.x, z - o.z) > 14) { o.x = x; o.z = z; o.h = h; o.y = o.ty; o.fresh = false; } else { o.x += o.vx * dt; o.z += o.vz * dt; const k = 1 - Math.exp(-dt * 9); o.x += (x - o.x) * k; o.z += (z - o.z) * k; o.y += (o.ty - o.y) * k; o.h = D.wrap(o.h + D.wrap(h - o.h) * k); }
      o.v = v; o.slip = v > 1.5 ? D.wrap(o.h - Math.atan2(o.vx, o.vz)) : 0;
    }
  };
  window.Net = N; addEventListener('pagehide', () => N.leave());
})();
