/* A stand-in for the Realtime Database, for the tests: one tree kept here in Node, every write sent to every page in
   the same order. Only what js/mp.js and netrelay.js-free play use: child, once, on, off, set, update, remove, push,
   onDisconnect, the server's time. `attach(page)` before the page opens; `drop(page)` is a player closing it; `cut(page)` and
   `mend(page)` are his line going down (the room removes him, he hears nothing and his writes are lost) and coming back. */
module.exports = function () {
  const tree = {}, pages = new Map(), out = new Set();
  const put = (t, path, v) => { const k = path.split('/'); let o = t; for (let i = 0; i < k.length - 1; i++) { if (typeof o[k[i]] !== 'object' || !o[k[i]]) { if (v === null) return; o[k[i]] = {}; } o = o[k[i]]; } if (v === null) delete o[k[k.length - 1]]; else o[k[k.length - 1]] = v; };
  const write = (ops) => { ops = ops.map(([p, v]) => [p, v && v['.sv'] ? Date.now() : v]); for (const [p, v] of ops) put(tree, p, v); for (const pg of pages.keys()) if (!out.has(pg)) pg.evaluate((o) => window.__dbIn && window.__dbIn(o), ops).catch(() => {}); };
  const client = () => {
    let tree = null; const ls = [], info = []; window.__dbUp = (up) => info.forEach((f) => f(snap('connected', up))); const clean = (v) => (v === undefined ? null : v), at = (p) => { let o = tree; for (const k of p.split('/')) { if (o === null || typeof o !== 'object') return null; o = clean(o[k]); } return o; };
    const copy = (v) => (v === null ? null : JSON.parse(JSON.stringify(v))), snap = (key, v) => ({ key: key, val: () => copy(v), exists: () => v !== null, forEach: (f) => { if (v && typeof v === 'object') Object.keys(v).sort().forEach((k) => f(snap(k, v[k]))); } });
    const last = (p) => p.split('/').pop(), ready = window.__dbAll().then((t) => { tree = t; });
    const put = (path, v) => { const k = path.split('/'); let o = tree; for (let i = 0; i < k.length - 1; i++) { if (typeof o[k[i]] !== 'object' || !o[k[i]]) { if (v === null) return; o[k[i]] = {}; } o = o[k[i]]; } if (v === null) delete o[k[k.length - 1]]; else o[k[k.length - 1]] = v; };
    const fire = (l) => { const v = at(l.p), s = JSON.stringify(v); if (l.ev === 'value') { if (s !== l.was) { l.was = s; l.f(snap(last(l.p), v)); } return; }
      const now = {}; if (v && typeof v === 'object') for (const k of Object.keys(v)) now[k] = JSON.stringify(v[k]); const was = l.was || {}; l.was = now;
      if (l.ev === 'child_added') for (const k of Object.keys(now)) { if (!(k in was)) l.f(snap(k, v[k])); }
      if (l.ev === 'child_changed') for (const k of Object.keys(now)) { if (k in was && was[k] !== now[k]) l.f(snap(k, v[k])); }
      if (l.ev === 'child_removed') for (const k of Object.keys(was)) { if (!(k in now)) l.f(snap(k, JSON.parse(was[k]))); } };
    // (an update is one change, as in the real thing: every field first, then the listeners)
    window.__dbIn = (ops) => { ready.then(() => { for (const [p, v] of ops) put(p, v); ls.slice().forEach((l) => { if (l.on && ops.some(([p]) => p.startsWith(l.p) || l.p.startsWith(p))) fire(l); }); }); };
    const ref = (p) => ({ key: last(p), child: (c) => ref(p + '/' + c), set: (v) => window.__dbPut([[p, v]]), remove: () => window.__dbPut([[p, null]]), update: (o) => window.__dbPut(Object.keys(o).map((k) => [p + '/' + k, clean(o[k])])),
      push: () => ref(p + '/-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)), onDisconnect: () => ({ remove: () => window.__dbGone(p, true), cancel: () => window.__dbGone(p, false) }),
      once: (ev, f) => (p[0] === '.' ? Promise.resolve(snap(last(p), 0)) : window.__dbAll().then((t) => { tree = t; return snap(last(p), at(p)); })).then((s) => { if (f) f(s); return s; }),
      on: (ev, f) => { if (p[0] === '.') { const c = /connected/.test(p); if (c) info.push(f); f(snap(last(p), c ? true : 0)); return f; } const l = { p: p, ev: ev, f: f, on: true, was: undefined }; ls.push(l); ready.then(() => fire(l)); return f; },
      off: (ev, g) => { if (p[0] === '.') { const i = info.indexOf(g); if (i >= 0) info.splice(i, 1); } for (const l of ls) if (l.p === p) l.on = false; } });
    return { ref: ref };
  };
  return {
    script: '(' + client.toString() + ')()', tree: tree, write: write,
    async attach(page) { pages.set(page, new Set()); await page.exposeFunction('__dbAll', () => tree); await page.exposeFunction('__dbPut', (ops) => { if (!out.has(page)) write(ops); }); await page.exposeFunction('__dbGone', (p, on) => { const s = pages.get(page); if (s) { if (on) s.add(p); else s.delete(p); } }); page.on('close', () => this.drop(page)); },
    async cut(page) { out.add(page); const s = pages.get(page); await page.evaluate(() => window.__dbUp(false)); write([...s].map((p) => [p, null])); s.clear(); },
    async mend(page) { out.delete(page); await page.evaluate((o) => { window.__dbIn(o); window.__dbUp(true); }, Object.keys(tree).map((k) => [k, tree[k]])); },
    drop(page) { const s = pages.get(page); if (!s) return; pages.delete(page); write([...s].map((p) => [p, null])); }
  };
};
