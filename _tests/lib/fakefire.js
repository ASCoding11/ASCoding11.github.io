/* Stands in for Firebase in the page: the same names (firebase.auth(), .database(), .firestore()), but the data lives in the test (lib/
   db.mjs), in memory, for one test only. The real database is never spoken to. netrelay-config.js is served with its address blank, so
   the games that normally use the relay come here too. */
(() => {
  if (window.firebase) return;
  const isObj = v => v !== null && typeof v === 'object', split = p => String(p || '').split('/').filter(Boolean), last = p => split(p).pop() || null, copy = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
  let tree = JSON.parse(window.__fireTree || '{}'); const listeners = [];
  const at = p => { let o = tree; for (const k of split(p)) { if (!isObj(o)) return null; o = o[k]; if (o === undefined) return null; } return o === undefined ? null : o; };
  // what the real one does with values: nothing empty is kept, {'.sv': …} is filled in, a list is an object with numbered keys
  const clean = (v, p, was) => {
    if (v === undefined || (typeof v === 'number' && !isFinite(v))) { const m = /^rooms\/([^/]+)/.exec(p); if (!(window.RELAY_ROOMS && m && RELAY_ROOMS(m[1]))) throw new Error(`Firebase would refuse this: ${p} is ${v}`); return null; }
    if (!isObj(v)) return v;
    if ('.sv' in v) { const s = v['.sv']; return s === 'timestamp' ? Date.now() : (+was || 0) + s.increment; }
    const o = {}; for (const k of Object.keys(v)) { if (/[.#$/[\]]/.test(k)) throw new Error('Firebase would refuse this key: ' + p + '/' + k); const c = clean(v[k], p + '/' + k, isObj(was) ? was[k] : null); if (c !== null) o[k] = c; }
    return Object.keys(o).length ? o : null;
  };
  const put = (p, v) => {
    const k = split(p); if (!k.length) { tree = v || {}; return; } const line = [tree]; let o = tree;
    for (let i = 0; i < k.length - 1; i++) { if (!isObj(o[k[i]])) { if (v === null) return; o[k[i]] = {}; } o = o[k[i]]; line.push(o); }
    if (v === null) delete o[k[k.length - 1]]; else o[k[k.length - 1]] = v;
    for (let i = line.length - 1; i > 0 && !Object.keys(line[i]).length; i--) delete line[i - 1][k[i - 1]];
  };
  const lists = v => { if (!isObj(v)) return v; const k = Object.keys(v), n = k.length && k.every(x => /^(0|[1-9]\d*)$/.test(x)) ? Math.max(...k) : -1; if (n >= 0 && n < 2 * k.length) { const a = Array(n + 1).fill(null); for (const x of k) a[x] = lists(v[x]); return a; } const o = {}; for (const x of k) o[x] = lists(v[x]); return o; };
  const order = (a, b) => { const x = /^-?\d+$/.test(a), y = /^-?\d+$/.test(b); return x && y ? a - b : x ? -1 : y ? 1 : a < b ? -1 : a > b ? 1 : 0; };
  const snap = (p, v, only) => ({ key: last(p), ref: ref(p), val: () => lists(copy(v)), exists: () => v !== null, hasChild: k => { let o = v; for (const x of split(k)) o = isObj(o) ? o[x] : undefined; return o != null; }, hasChildren: () => isObj(v), numChildren: () => (isObj(v) ? Object.keys(v).length : 0), child: k => { let o = v; for (const x of split(k)) o = isObj(o) && o[x] !== undefined ? o[x] : null; return snap(p + '/' + k, o); }, toJSON: () => copy(v),
    forEach: f => { if (isObj(v)) for (const k of only || Object.keys(v).sort(order)) if (f(snap(p + '/' + k, v[k])) === true) return true; return false; } });
  // the part of a list a query asks for
  const pick = (v, q) => { if (!q || !isObj(v)) return v; const by = k => (q.by ? (isObj(v[k]) ? split(q.by).reduce((o, x) => (isObj(o) ? o[x] : undefined), v[k]) ?? null : null) : q.value ? v[k] : k), cmp = (a, b) => (typeof a === 'string' && typeof b === 'string' ? order(a, b) : a === b ? 0 : a === null ? -1 : b === null ? 1 : a < b ? -1 : 1); let l = Object.keys(v).sort((a, b) => cmp(by(a), by(b)) || order(a, b)); if ('from' in q) l = l.filter(k => cmp(by(k), q.from) >= 0); if ('to' in q) l = l.filter(k => cmp(by(k), q.to) <= 0); if (q.first) l = l.slice(0, q.first); if (q.last) l = l.slice(-q.last); const o = {}; l.forEach(k => { o[k] = v[k]; }); Object.defineProperty(o, '__l', { value: l }); return l.length ? o : null; };
  let linked = true;      // .info/connected: __line(false) is a page that lost its signal
  const info = p => { const s = split(p); return s[0] === '.info' ? (s[1] === 'connected' ? linked : 0) : undefined; };
  const look = l => { const i = info(l.p); return i !== undefined ? i : pick(at(l.p), l.q); };
  const fire = l => {
    if (!l.on) return; const v = look(l), s = JSON.stringify(v), was = l.was;
    if (l.ev === 'value') { if (s !== was) { l.was = s; l.f(snap(l.p, v, v && v.__l)); } return; }
    const now = {}; if (isObj(v)) for (const k of v.__l || Object.keys(v).sort(order)) now[k] = JSON.stringify(v[k]); l.was = now; const old = was || {}; let prev = null;
    if (l.ev === 'child_removed') { for (const k of Object.keys(old)) if (!(k in now)) l.f(snap(l.p + '/' + k, JSON.parse(old[k]))); return; }
    for (const k of Object.keys(now)) { if (l.ev === 'child_added' ? !(k in old) : l.ev === 'child_changed' && k in old && old[k] !== now[k]) l.f(snap(l.p + '/' + k, isObj(at(l.p)) ? at(l.p)[k] : null), prev); prev = k; }
  };
  const near = (a, b) => a === b || a.startsWith(b + '/') || b.startsWith(a + '/') || !a || !b;
  const news = ops => { for (const [p, v] of ops) put(p, v); for (const l of listeners.slice()) if (l.started && ops.some(([p]) => near(p, l.p))) { try { fire(l); } catch (e) { reportError(e); } } };
  window.__fireIn = news;
  window.__line = up => { linked = up; for (const l of listeners.slice()) if (l.started && l.p === '.info/connected') fire(l); };
  const write = ops => { ops = ops.map(([p, v]) => [split(p).join('/'), clean(v, p, at(p))]); news(copy(ops)); const done = window.__clk ? __clk.expect() : () => {}; return window.__fireOut(ops).finally(done).then(() => {}); };
  let keyN = 0; const newKey = () => '-T' + Date.now().toString(36) + (keyN++).toString(36).padStart(4, '0') + Math.floor(Math.random() * 1e6).toString(36);
  const ref = (p, q) => {
    p = p === '.info' || p[0] === '.' ? p : split(p).join('/');
    const R = { key: last(p), path: p, toString: () => 'https://test.invalid/' + p, get ref() { return ref(p); }, get parent() { return ref(split(p).slice(0, -1).join('/')); }, get root() { return ref(''); }, child: c => ref(p + '/' + c),
      set: (v, f) => { const w = write([[p, v]]); if (f) w.then(() => f(null)); return w; }, remove: f => { const w = write([[p, null]]); if (f) w.then(() => f(null)); return w; }, update: (o, f) => { const w = write(Object.keys(o).map(k => [p + '/' + k, o[k]])); if (f) w.then(() => f(null)); return w; },
      push: v => { const r = ref(p + '/' + newKey()), w = v === undefined ? Promise.resolve() : r.set(v); r.then = (a, b) => w.then(() => { delete r.then; return r; }).then(a, b); r.catch = b => w.catch(b); return r; },
      transaction: async (f, cb) => { const v = f(lists(copy(at(p)))); if (v !== undefined) await write([[p, v]]); const s = snap(p, at(p)); if (cb) cb(null, v !== undefined, s); return { committed: v !== undefined, snapshot: s }; },
      onDisconnect: () => { const say = v => { window.__fireLater(p, v); return Promise.resolve(); }; return { remove: () => say(null), set: v => say(clean(v, p, null)), update: o => { for (const k in o) window.__fireLater(p + '/' + k, clean(o[k], p, null)); return Promise.resolve(); }, cancel: () => { window.__fireLater(p, undefined); return Promise.resolve(); } }; },
      once: (ev, f, bad) => { const one = new Promise(ok => { const l = { p, q, ev, on: true, f: s => { l.on = false; const i = listeners.indexOf(l); if (i >= 0) listeners.splice(i, 1); ok(s); } }; listeners.push(l); setTimeout(() => { l.started = true; fire(l); }, 5); }); if (typeof f === 'function') one.then(f, typeof bad === 'function' ? bad : undefined); return one; },
      on: (ev, f, bad, ctx) => { const c = typeof bad === 'object' ? bad : ctx, l = { p, q, ev, f: c ? (...a) => f.apply(c, a) : f, raw: f, on: true }; listeners.push(l); setTimeout(() => { if (l.on) { l.started = true; fire(l); } }, 5); return f; },
      off: (ev, f) => { for (const l of listeners.slice()) if (l.p === p && (!ev || l.ev === ev) && (!f || l.raw === f)) { l.on = false; listeners.splice(listeners.indexOf(l), 1); } },
      get: () => R.once('value'), isEqual: o => !!o && o.path === p, setWithPriority: v => R.set(v) };
    const Q = o => ref(p, { ...(q || {}), ...o });
    return Object.assign(R, { orderByKey: () => Q({}), orderByChild: by => Q({ by }), orderByValue: () => Q({ value: true }), startAt: from => Q({ from }), endAt: to => Q({ to }), equalTo: v => Q({ from: v, to: v }), limitToFirst: first => Q({ first }), limitToLast: last => Q({ last }) });
  };
  // child_changed and child_removed need to know what was there before the listener began
  const db = { ref: p => ref(p || ''), refFromURL: u => ref(new URL(u).pathname), goOnline() {}, goOffline() {}, useEmulator() {} };
  const database = () => db; database.ServerValue = { TIMESTAMP: { '.sv': 'timestamp' }, increment: n => ({ '.sv': { increment: n } }) }; database.enableLogging = () => {};

  // ---- signing in: a made-up guest, the same one after the page is opened again
  let user = null; const watch = new Set(), KEY = '__uid';
  const makeUser = uid => ({ uid, isAnonymous: true, displayName: null, email: null, photoURL: null, providerData: [], getIdToken: () => Promise.resolve('test'), getIdTokenResult: () => Promise.resolve({ claims: {} }), updateProfile: () => Promise.resolve() });
  try { const u = localStorage.getItem(KEY); if (u) user = makeUser(u); } catch (e) {}
  const tell = () => watch.forEach(f => f(user));
  const auth = { get currentUser() { return user; }, onAuthStateChanged: f => { const g = typeof f === 'function' ? f : f.next; watch.add(g); setTimeout(() => { if (watch.has(g)) g(user); }, 5); return () => watch.delete(g); }, signInAnonymously: async () => { if (!user) { user = makeUser(window.__fireUid); try { localStorage.setItem(KEY, user.uid); } catch (e) {} setTimeout(tell, 5); } return { user }; }, signOut: async () => { user = null; localStorage.removeItem(KEY); tell(); }, setPersistence: async () => {}, getRedirectResult: async () => ({ user: null }), signInWithPopup: async () => { throw Object.assign(new Error('no Google here'), { code: 'auth/popup-blocked' }); }, useDeviceLanguage() {} };
  auth.onIdTokenChanged = auth.onAuthStateChanged; const authFn = () => auth; authFn.Auth = { Persistence: { LOCAL: 'local', SESSION: 'session', NONE: 'none' } }; authFn.GoogleAuthProvider = class { setCustomParameters() {} addScope() {} };

  // ---- Firestore, kept in the same tree under fs/: a document's fields are one JSON text, so nothing in them is changed
  const TIME = { toMillis() { return this.seconds * 1000 + this.nanoseconds / 1e6; }, toDate() { return new Date(this.toMillis()); }, valueOf() { return this.toMillis(); } };
  const stamp = ms => Object.assign(Object.create(TIME), { seconds: Math.floor(ms / 1000), nanoseconds: Math.round(ms % 1000 * 1e6) }), isStamp = x => isObj(x) && 'seconds' in x && 'nanoseconds' in x;
  const read = s => JSON.parse(s, (k, x) => (isStamp(x) ? stamp(x.seconds * 1000 + x.nanoseconds / 1e6) : x));
  const doc = p => { const at0 = () => { const v = at('fs/' + p + '/__doc'); return v === null ? undefined : read(v); }, S = () => { const d = at0(); return { id: last(p), exists: d !== undefined, data: () => (d === undefined ? undefined : d), get: k => d && d[k], ref: D, metadata: { fromCache: false, hasPendingWrites: false } }; };
    const fill = (v, was) => { if (isObj(v) && '__fv' in v) return v.__fv === 'time' ? stamp(Date.now()) : v.__fv === 'inc' ? (+was || 0) + v.n : v.__fv === 'union' ? [...(was || []), ...v.a] : undefined; if (Array.isArray(v)) return v.map(x => fill(x)); if (isStamp(v)) return v; if (isObj(v)) { const o = {}; for (const k in v) { const c = fill(v[k], isObj(was) ? was[k] : undefined); if (c !== undefined) o[k] = c; } return o; } return v; };
    const merge = (was, v) => { const o = { ...(isObj(was) && !Array.isArray(was) ? was : {}) }; for (const k in v) { if (isObj(v[k]) && !Array.isArray(v[k]) && !('__fv' in v[k]) && !isStamp(v[k])) { o[k] = merge(o[k], v[k]); continue; } const c = fill(v[k], o[k]); if (c === undefined) delete o[k]; else o[k] = c; } return o; };   // all the way down
    const D = { id: last(p), path: p, collection: c => col(p + '/' + c), get: async () => { await new Promise(r => setTimeout(r, 5)); return S(); },
      __op: (v, o) => { if (v === null) return ['fs/' + p + '/__doc', null]; const was = at0(); let n; if (o === 'update') { n = { ...(was || {}) }; for (const k in v) { const s = k.split('.'); let q = n; for (const x of s.slice(0, -1)) q = q[x] = { ...(q[x] || {}) }; const c = fill(v[k], q[s[s.length - 1]]); if (c === undefined) delete q[s[s.length - 1]]; else q[s[s.length - 1]] = c; } } else { n = o && o.merge ? merge(was, v) : fill(v); } return ['fs/' + p + '/__doc', JSON.stringify(n)]; },
      set: (v, o) => write([D.__op(v, o)]), update: v => write([D.__op(v, 'update')]), delete: () => write([D.__op(null)]), onSnapshot: (a, b) => { const f = typeof a === 'function' ? a : a.next || b; const g = db.ref('fs/' + p + '/__doc'), h = () => f(S()); g.on('value', h); return () => g.off('value', h); } }; return D; };
  const col = (p, q = {}) => { const all = () => { const v = at('fs/' + p); let l = isObj(v) ? Object.keys(v).filter(k => isObj(v[k]) && '__doc' in v[k]).sort().map(k => { const d = read(v[k].__doc); return { id: k, exists: true, data: () => d, get: f => d[f], ref: doc(p + '/' + k) }; }) : []; for (const [f, op, x] of q.where || []) l = l.filter(d => { const y = d.get(f); return op === '==' ? y === x : op === '>=' ? y >= x : op === '<=' ? y <= x : op === '>' ? y > x : op === '<' ? y < x : op === 'in' ? x.includes(y) : true; }); if (q.order) l.sort((a, b) => (a.get(q.order[0]) < b.get(q.order[0]) ? -1 : 1) * (q.order[1] === 'desc' ? -1 : 1)); if (q.limit) l = l.slice(0, q.limit); return { docs: l, size: l.length, empty: !l.length, forEach: f => l.forEach(f), docChanges: () => l.map(d => ({ type: 'added', doc: d })) }; };
    return { doc: id => doc(p + '/' + (id || newKey())), add: async v => { const d = doc(p + '/' + newKey()); await d.set(v); return d; }, get: async () => { await new Promise(r => setTimeout(r, 5)); return all(); }, where: (...w) => col(p, { ...q, where: [...(q.where || []), w] }), orderBy: (...o) => col(p, { ...q, order: o }), limit: limit => col(p, { ...q, limit }), onSnapshot: (a, b) => { const f = typeof a === 'function' ? a : a.next || b, g = db.ref('fs/' + p), h = () => f(all()); g.on('value', h); return () => g.off('value', h); } }; };
  const fsdb = { collection: p => col(p), doc: p => doc(p), batch: () => { const ops = [], B = { set: (d, v, o) => { ops.push(d.__op(v, o)); return B; }, update: (d, v) => { ops.push(d.__op(v, 'update')); return B; }, delete: d => { ops.push(d.__op(null)); return B; }, commit: () => write(ops) }; return B; }, runTransaction: async f => f({ get: d => d.get(), set: (d, v, o) => d.set(v, o), update: (d, v) => d.update(v), delete: d => d.delete() }), settings() {}, enablePersistence: async () => {} };
  const firestore = () => fsdb; firestore.FieldValue = { serverTimestamp: () => ({ __fv: 'time' }), increment: n => ({ __fv: 'inc', n }), delete: () => ({ __fv: 'del' }), arrayUnion: (...a) => ({ __fv: 'union', a }) }; firestore.Timestamp = { now: () => stamp(Date.now()), fromDate: d => stamp(+d), fromMillis: stamp };

  const app = name => ({ name: name || '[DEFAULT]', options: {}, auth: authFn, database, firestore, delete: async () => {} }), apps = [];
  window.firebase = { apps, SDK_VERSION: 'test', initializeApp: (o, name) => { const a = app(name); a.options = o; apps.push(a); return a; }, app: name => apps.find(a => a.name === (name || '[DEFAULT]')) || apps[0], auth: authFn, database, firestore };
})();
