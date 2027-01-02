/*
 * Powder Flip: the daily mountain's shared ranking. One mountain a day, the same for everyone, and one line each: your best score on it.
 * It lives in the site's own Firebase Realtime Database under rooms/sj-d<YYYYMMDD>/players/<uid>, where the shared rules let a player write
 * only their own node, which must hold n, c, x, z, h and ts. Ours adds s (score), m (metres), k (best trick), p (its points) and e (core.js's
 * VER). What was pressed in that run goes to rooms/sj-r<YYYYMMDD>/players/<uid> in the same write, as t, with its s.
 * A score isn't taken on trust: this browser rides the run again (check.js) from that player's own start spot, and shows the line only if it
 * comes to the same score and metres. Nothing is loaded or sent until the board is opened or a daily run is ridden.
 */
(function () {
  'use strict';
  const PF = window.PF, CFG = { apiKey: 'AIzaSyDZD_Ku8cixteXfwkDYzGv3GKiZFF8sRSM', authDomain: 'rumblekarts.firebaseapp.com', databaseURL: 'https://rumblekarts-default-rtdb.firebaseio.com', projectId: 'rumblekarts', storageBucket: 'rumblekarts.firebasestorage.app', messagingSenderId: '910009166464', appId: '1:910009166464:web:cb0f8872c8f06749fc9465' }, SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load')); document.head.appendChild(s); });
  const soon = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('timeout')), ms); })]).finally(() => clearTimeout(t)); };
  const clean = (s) => { s = String(s == null ? '' : s).replace(/[<>\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim(); try { if (window.NameFilter) s = NameFilter.clean(s); } catch (e) {} return s; };
  const raw = (k) => { try { let v = localStorage.getItem(k); if (v && v[0] === '"') { try { v = JSON.parse(v); } catch (e) {} } return v || ''; } catch (e) { return ''; } };
  const LIVE = !/^(localhost|127\.|0\.0\.0\.0|\[::1\])|\.localhost$/.test(location.hostname) && !navigator.webdriver; // tests never touch the real board
  const CHECK = new URL('check.js', document.currentScript.src).href, PAIR = (navigator.hardwareConcurrency || 2) > 3 ? 2 : 1; // runs ridden again at once
  PF.Board = {
    p: null, uid: null, cache: {}, live: LIVE, q: Promise.resolve(), seen: {}, at: new Set(), turn: 0, // seen: what riding a run again said
    today() { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return '' + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()); },
    key(day, q) { return [day, q.uid, q.s, q.m].join(); },
    seed(day) { return PF.hashStr('powder-flip ' + day); },
    name() { for (const k of ['ol:name', 'party:name']) { const n = clean(raw(k)).slice(0, 14); if (n) return n; } return 'Skier'; },
    init() { if (!LIVE) return Promise.reject(new Error('local')); if (!this.p) this.p = (async () => {
      if (!window.firebase || !firebase.database) for (const n of ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-database-compat.js']) await load(SDK + n); if (!firebase.apps.length) firebase.initializeApp(CFG);
      const a = firebase.auth(); await soon(new Promise((r) => { const u = a.onAuthStateChanged(() => { u(); r(); }); }), 20000); if (!a.currentUser) await soon(a.signInAnonymously(), 20000); this.uid = a.currentUser.uid; this.db = firebase.database();
    })().catch((e) => { this.p = null; throw e; }); return this.p; },
    ref(day, uid, room) { return this.db.ref('rooms/sj-' + (room || 'd') + day + '/players' + (uid ? '/' + uid : '')); },
    // one at a time, so a lower score can't land on top of a higher one still on its way
    send(day, r, col) { const go = () => this.put(day, r, col), p = this.q.then(go, go); this.q = p.catch(() => {}); return p; },
    async put(day, r, col) {
      const u = r.uid, s = Math.round(r.s), m = Math.round(r.m); if (!r.tape || !u || !(s > 0)) return; await this.init(); if (u !== this.uid) return; // (a run begun before we knew who was riding started from the wrong spot)
      const v = (await soon(this.ref(day, u).once('value'), 15000)).val(); if (v && v.e === PF.VER && +v.s >= s) return; // (asked every time: another tab or computer of yours may have done better since)
      const who = { n: this.name(), c: col || '#ff6a2c', x: 0, z: 0, h: 0, ts: firebase.database.ServerValue.TIMESTAMP, s, m }, w = {};
      w['sj-d' + day + '/players/' + u] = Object.assign({ k: String(r.k || '').slice(0, 40), p: Math.round(r.p || 0), e: PF.VER }, who); w['sj-r' + day + '/players/' + u] = Object.assign({ t: r.tape }, who);
      await soon(this.db.ref('rooms').update(w), 30000); this.seen[this.key(day, { uid: u, s, m })] = true; delete this.cache[day];
      // runs from days nobody can be riding any more aren't needed: take yours away
      const t = new Date(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6) - 2), z = (n) => String(n).padStart(2, '0'), from = '' + t.getFullYear() + z(t.getMonth() + 1) + z(t.getDate()), old = {};
      for (const d of r.days || []) if (/^\d{8}$/.test(d) && d < from) old['sj-r' + d + '/players/' + u] = null; if (Object.keys(old).length) this.db.ref('rooms').update(old).catch(() => {});
    },
    async rows(day) {
      const c = this.cache[day]; if (c && Date.now() - c.at < 20000) return c.v; await this.init(); const s = await soon(this.ref(day).orderByChild('s').limitToLast(400).once('value'), 15000), L = [];
      s.forEach((q) => { const v = q.val(); if (!v || typeof v !== 'object' || v.e !== PF.VER) return; const sc = +v.s, m = +v.m; if (!(Number.isInteger(sc) && Number.isInteger(m) && sc > 0 && m >= 0 && m < 60000 && sc <= 4000 + m * 260)) return; L.push({ uid: q.key, n: clean(v.n).slice(0, 14) || 'Skier', s: sc, m, me: q.key === this.uid }); }); // (a perfect run makes well under 260 points a metre)
      L.sort((a, b) => b.s - a.s); this.cache[day] = { at: Date.now(), v: L }; return L;
    },
    ride(day, uid, tape) {
      return new Promise((ok, no) => {
        const w = new Worker(CHECK), end = (f, v) => { this.at.delete(stop); w.terminate(); f(v); }, stop = () => end(no, new Error('stopped')); this.at.add(stop);
        w.onmessage = (e) => end(ok, e.data); w.onerror = () => end(no, new Error('check')); w.postMessage({ seed: this.seed(day), tape, at: PF.spot(day, uid) });
      });
    },
    // true or false once the run has been ridden again, undefined if it couldn't be (no answer, or the ranking was left)
    async holds(day, q, turn) {
      const k = this.key(day, q); if (k in this.seen) return this.seen[k];
      try { const v = (await soon(this.ref(day, q.uid, 'r').once('value'), 15000)).val(), t = v && v.t; if (turn !== this.turn) return; const r = typeof t === 'string' && t.length <= PF.TAPE_MAX && (v.s > q.s || (v.s === q.s && v.m === q.m)) ? await this.ride(day, q.uid, t) : null; return this.seen[k] = !!r && r.s === v.s && r.m === v.m; } catch (e) {} // (more than the line says: they beat it after this list was read)
    },
    stop() { this.turn++; for (const f of [...this.at]) f(); },
    // the best eight that hold up, and your own line: row(line, place) is called for each as soon as it has been ridden again. Gives n, how many there were, and lost: whether any couldn't be checked
    async top(day, row) {
      this.stop(); const turn = this.turn, L = await this.rows(day), till = Date.now() + 120000, job = [], fresh = [], me = L.findIndex((q) => q.me); let n = 0, at = 0, bad = 0, lost = 0, mine = false;
      const go = (i) => { if (!job[i]) { fresh[i] = !(this.key(day, L[i]) in this.seen); job[i] = this.holds(day, L[i], turn); } return job[i]; }, sure = async (i) => { const ok = await go(i); return ok === undefined && turn === this.turn ? job[i] = this.holds(day, L[i], turn) : ok; }; // (no answer: ask once more)
      for (let i = 0; i < L.length && n < 8; i++) {
        if (bad > 29 || lost > 3 || Date.now() > till) { lost++; break; } // junk can't keep anyone waiting for ever, and what it was is remembered, so the next look gets further down
        for (let j = i; j < Math.min(L.length, i + PAIR); j++) go(j); const ok = await sure(i); if (turn !== this.turn) break;
        if (ok) { row(L[i], at++); n++; if (i === me) mine = true; } else if (ok === undefined) { at++; lost++; } else if (fresh[i]) bad++; // a run that couldn't be checked keeps its place, so nobody is shown higher than they are
      }
      if (me >= 0 && !mine && turn === this.turn) { const ok = await sure(me); if (ok && turn === this.turn) { let up = 0; for (let i = 0; i < me; i++) if (this.seen[this.key(day, L[i])] !== false) up++; row(L[me], up); n++; } }
      if (!n && lost && !bad) throw new Error('check'); return { n, lost };
    }
  };
})();
