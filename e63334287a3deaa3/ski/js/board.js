/*
 * Powder Flip: the daily mountain's shared ranking. One mountain a day, the same for everyone, and one line each: your best score on it.
 * It lives in the site's own Firebase Realtime Database under rooms/sj-d<YYYYMMDD>/players/<uid>, where the shared rules let a player write
 * only their own node, which must hold n, c, x, z, h and ts. Ours adds s (score), m (metres), k (best trick) and p (its points).
 * Nothing is loaded or sent until the board is opened or a daily run beats your best. Scores can't be proved, so ones no run could reach are left out.
 */
(function () {
  'use strict';
  const PF = window.PF, CFG = { apiKey: 'AIzaSyDZD_Ku8cixteXfwkDYzGv3GKiZFF8sRSM', authDomain: 'rumblekarts.firebaseapp.com', databaseURL: 'https://rumblekarts-default-rtdb.firebaseio.com', projectId: 'rumblekarts', storageBucket: 'rumblekarts.firebasestorage.app', messagingSenderId: '910009166464', appId: '1:910009166464:web:cb0f8872c8f06749fc9465' }, SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load')); document.head.appendChild(s); });
  const soon = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('timeout')), ms); })]).finally(() => clearTimeout(t)); };
  const clean = (s) => { s = String(s == null ? '' : s).replace(/[<>\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim(); try { if (window.NameFilter) s = NameFilter.clean(s); } catch (e) {} return s; };
  const raw = (k) => { try { let v = localStorage.getItem(k); if (v && v[0] === '"') { try { v = JSON.parse(v); } catch (e) {} } return v || ''; } catch (e) { return ''; } };
  const LIVE = !/^(localhost|127\.|0\.0\.0\.0|\[::1\])|\.localhost$/.test(location.hostname) && !navigator.webdriver; // tests never touch the real board
  const B = PF.Board = {
    p: null, uid: null, cache: {}, live: LIVE,
    today() { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return '' + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()); },
    seed(day) { return PF.hashStr('powder-flip ' + day); },
    name() { for (const k of ['ol:name', 'party:name']) { const n = clean(raw(k)).slice(0, 14); if (n) return n; } return 'Skier'; },
    init() { if (!LIVE) return Promise.reject(new Error('local')); if (!this.p) this.p = (async () => {
      if (!window.firebase || !firebase.database) for (const n of ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-database-compat.js']) await load(SDK + n); if (!firebase.apps.length) firebase.initializeApp(CFG);
      const a = firebase.auth(); await soon(new Promise((r) => { const u = a.onAuthStateChanged(() => { u(); r(); }); }), 20000); if (!a.currentUser) await soon(a.signInAnonymously(), 20000); this.uid = a.currentUser.uid; this.db = firebase.database();
    })().catch((e) => { this.p = null; throw e; }); return this.p; },
    ref(day, uid) { return this.db.ref('rooms/sj-d' + day + '/players' + (uid ? '/' + uid : '')); },
    async send(day, r, col) { await this.init(); const me = this.ref(day, this.uid), v = (await soon(me.once('value'), 15000)).val(); if (v && +v.s >= r.s) return; await me.set({ n: this.name(), c: col || '#ff6a2c', x: 0, z: 0, h: 0, ts: firebase.database.ServerValue.TIMESTAMP, s: Math.round(r.s), m: Math.round(r.m), k: String(r.k || '').slice(0, 40), p: Math.round(r.p || 0) }); delete this.cache[day]; },
    async top(day) {
      const c = this.cache[day]; if (c && Date.now() - c.at < 20000) return c.v; await this.init(); const s = await soon(this.ref(day).orderByChild('s').limitToLast(100).once('value'), 15000), L = [];
      s.forEach((q) => { const v = q.val(); if (!v || typeof v !== 'object') return; const sc = Math.round(+v.s), m = Math.round(+v.m); if (!(sc > 0 && m >= 0 && m < 60000 && sc <= 4000 + m * 260)) return; L.push({ uid: q.key, n: clean(v.n).slice(0, 14) || 'Skier', s: sc, m, me: q.key === this.uid }); }); // (a perfect run makes well under 260 points a metre)
      L.sort((a, b) => b.s - a.s); this.cache[day] = { at: Date.now(), v: L }; return L;
    }
  };
})();
