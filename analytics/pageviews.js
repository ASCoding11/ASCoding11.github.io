/*
 * The page views analytics.html shows, read from Firestore once and then kept in this browser (IndexedDB), because
 * every document read is one of the project's 50,000 free reads a day, shared with the Marketplace, the live quizzes
 * and the wallets. Notes: _docs/site/analytics.md.
 *
 *   createPageviews({ changed, before, disk, now }).load(start) -> { rows, from, stopped, error }
 *     changed(since, n)       up to n views saved at or after `since` (their `last`), oldest first
 *     before(until, start, n) up to n views that began from `start` to `until` (null: no end), newest first
 *     disk                    pageviewDisk(uid), or null to remember only until the page closes
 *   rows: every view since `start` it has. from: how far back it really has them. stopped: today's share of reads is used
 *   up. error: what Firestore said, if a read failed (the rows it already had still come back).
 *
 * A view changes after it is made: the time on the page grows, and `last` moves each time. So asking for what has a
 * newer `last` than the previous read brings the new views and the changed ones, and nothing else.
 */
(function () {
  'use strict';
  var DAILY = 20000;              // reads this page may use a day (Pacific time, when Firebase starts a new day)
  var PAGE = 2000;                // views asked for at a time; each batch is kept before the next is asked for
  var OVERLAP = 60 * 60 * 1000;   // `last` is the visitor's own clock, which may be slow: look back this far again
  var KEEP_DAYS = 91;             // one more than the longest range

  function pacificDay(t) { return new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }); }

  function createPageviews(o) {
    var now = o.now || Date.now, rows = new Map(), meta = null, opened = null;
    // meta: { from: views that began since then are here, synced: changes up to then are here, day, used: reads that day }
    function blank() { return { from: null, synced: 0, day: '', used: 0 }; }
    function open() {
      if (!opened) opened = Promise.resolve(o.disk ? o.disk.read() : null).catch(function () { return null; }).then(function (d) {
        meta = d && d.meta || blank();
        (d && d.rows || []).forEach(function (r) { rows.set(r.id, r); });
      });
      return opened;
    }
    function left() {
      var d = pacificDay(now());
      if (meta.day !== d) { meta.day = d; meta.used = 0; }
      return Math.max(0, DAILY - meta.used);
    }
    function save(put, drop) {
      return Promise.resolve(o.disk ? o.disk.write(put, drop || [], meta) : null).catch(function () {});
    }
    // A failed or empty answer is charged as one read, like Firestore does.
    async function ask(fn) {
      var n = Math.min(PAGE, left()), got;
      try { got = await fn(n); } catch (e) { meta.used += 1; throw e; }
      meta.used += Math.max(1, got.length);
      return { got: got, more: got.length >= n };
    }
    async function catchUp() {
      var since = meta.synced - OVERLAP, t0 = now();
      while (left()) {
        var at = since, a = await ask(function (n) { return o.changed(new Date(at), n); });
        var keep = a.got.filter(function (r) { return +r.ts >= meta.from; });
        keep.forEach(function (r) { rows.set(r.id, r); });
        if (a.got.length) since = Math.max(since, +a.got[a.got.length - 1].last);
        meta.synced = Math.max(meta.synced, Math.min(t0, since));
        await save(keep);
        if (!a.more) return true;
        if (since === at) throw new Error('Too many visits at the same moment.');
      }
      return false;
    }
    async function goBack(start) {
      while (left()) {
        var first = meta.from === null, until = meta.from, t0 = now();
        var a = await ask(function (n) { return o.before(first ? null : new Date(until), new Date(start), n); });
        a.got.forEach(function (r) { rows.set(r.id, r); });
        if (first) meta.synced = a.got.reduce(function (m, r) { return Math.max(m, Math.min(t0, +r.last)); }, a.got.length ? 0 : t0);
        meta.from = a.more ? +a.got[a.got.length - 1].ts : start;
        await save(a.got);
        if (!a.more) return true;
        if (meta.from === until) throw new Error('Too many visits at the same moment.');
      }
      return false;
    }
    async function load(start) {
      start = +start;
      await open();
      var out = { stopped: false, error: null };
      // Away for longer than the range: reading all that was missed could cost more than starting again from the newest.
      var gone = [], old = new Date(now()); old.setHours(0, 0, 0, 0); old.setDate(old.getDate() - (KEEP_DAYS - 1)); old = +old;
      if (meta.from !== null && meta.synced < start) { gone = Array.from(rows.keys()); meta.from = null; meta.synced = 0; }
      else rows.forEach(function (r, id) { if (+r.ts < old) gone.push(id); });
      if (meta.from !== null && meta.from < old) meta.from = old;
      if (gone.length) { gone.forEach(function (id) { rows.delete(id); }); await save([], gone); }
      try {
        var all = meta.from === null || await catchUp();
        if (all && (meta.from === null || meta.from > start)) all = await goBack(start);
        out.stopped = !all;
      } catch (e) { out.error = e; await save([]); }
      out.from = meta.from;
      out.rows = Array.from(rows.values()).filter(function (r) { return +r.ts >= start; }).sort(function (a, b) { return a.ts - b.ts; });
      return out;
    }
    // One at a time, so two quick clicks never read the same views twice.
    var turn = Promise.resolve();
    return { load: function (start) { var p = turn.then(function () { return load(start); }); turn = p.catch(function () {}); return p; } };
  }

  // The copy in this browser. It belongs to one Google account (uid): anyone else's is emptied, and so is it on sign-out.
  var NAME = 'site-analytics';
  function done(tx) { return new Promise(function (res, rej) { tx.oncomplete = function () { res(); }; tx.onerror = tx.onabort = function () { rej(tx.error); }; }); }
  function pageviewDisk(uid) {
    var db = null;
    function open() {
      if (!db) db = new Promise(function (res, rej) {
        var q = indexedDB.open(NAME, 1);
        q.onupgradeneeded = function () { q.result.createObjectStore('pv', { keyPath: 'id' }); q.result.createObjectStore('meta'); };
        q.onsuccess = function () { res(q.result); }; q.onerror = function () { rej(q.error); };
      });
      return db;
    }
    return {
      read: async function () {
        var tx = (await open()).transaction(['pv', 'meta'], 'readwrite'), pv = tx.objectStore('pv'), m = tx.objectStore('meta');
        var out = null, a = m.get('m');
        a.onsuccess = function () {
          if (!a.result) return;
          if (a.result.uid !== uid) { pv.clear(); m.clear(); return; }
          var b = pv.getAll();
          b.onsuccess = function () { out = { meta: a.result, rows: b.result }; };
        };
        await done(tx);
        return out;
      },
      write: async function (put, drop, meta) {
        var tx = (await open()).transaction(['pv', 'meta'], 'readwrite'), pv = tx.objectStore('pv');
        drop.forEach(function (id) { pv.delete(id); });
        put.forEach(function (r) { pv.put(r); });
        tx.objectStore('meta').put(Object.assign({}, meta, { uid: uid }), 'm');
        await done(tx);
      },
      // Keeps today's count of reads, so signing out and in again can't start it over.
      clear: async function () {
        var tx = (await open()).transaction(['pv', 'meta'], 'readwrite'), m = tx.objectStore('meta'), a = m.get('m');
        tx.objectStore('pv').clear();
        a.onsuccess = function () { if (a.result) m.put({ from: null, synced: 0, day: a.result.day, used: a.result.used, uid: a.result.uid }, 'm'); };
        await done(tx);
      }
    };
  }

  var api = { createPageviews: createPageviews, pageviewDisk: pageviewDisk };
  if (typeof module === 'object' && module.exports) module.exports = api; else Object.assign(window, api);
})();
