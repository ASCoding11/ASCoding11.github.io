/*
 * Firsthand's shared rules: the shape of the content, how it's cleaned, and the sync check. Used by the page
 * (index.html) and by the admin page's College tab (e63334287a3deaa3/d06440218d1813a3/college.js), so both agree.
 *
 *   FirsthandKit.tidy(anything) -> a complete, safe content object (unknown fields dropped, sizes capped)
 *   FirsthandKit.words(text), .marks(essay) (where each margin note lands), .KINDS, .LIMITS, .TOPICS
 *
 * CONTENT (window.FIRSTHAND in content.js, and the draft in localStorage `firsthand:draft`):
 *   { v: 1, people: { nico: PERSON, arjun: PERSON }, qa: [QA] }
 *   PERSON { name, school, full, round, major, from, result, numbers, line, change,
 *            activities: [{ role, org, desc, time, why }], honors: [text],
 *            essays: [{ id, title, prompt, limit, text, well, change, ask, notes: [{ q, k, t }] }],
 *            good: [{ t, x, ev, ask }] }
 *     essays[].limit  a word limit (0: none)      notes[].q  the exact words in the essay the note is about
 *     essays[].ask / good[].ask  the question a reader asks of their own essay      good[].ev  an essay id or 'activities'
 *   QA { id, topic, q, basics, link, nico, arjun }   basics: the checked fact; nico and arjun: each one's own answer
 */
(function () {
  'use strict';
  var WHO = ['nico', 'arjun'];
  // Margin note kinds: [id, label]. 'fix' is the honest one: what its writer would change.
  var KINDS = [['detail', 'Specific detail'], ['voice', 'Voice'], ['shape', 'Structure'], ['idea', 'Idea'], ['fit', 'Fit with the school'], ['fix', 'I’d change this']];
  var TOPICS = [['start', 'Getting started'], ['write', 'Essays'], ['list', 'Activities and scores'], ['plan', 'Plans and deadlines'], ['after', 'After you apply']];
  // The Common App's own limits (characters), so an entry here is one that would really fit.
  var LIMITS = { role: 50, org: 100, desc: 150, activities: 10, honor: 100, honors: 5, essays: 12, notes: 14, good: 6, qa: 40, text: 12000 };

  function str(v, n) { return typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, n) : ''; }
  function arr(v, n) { return Array.isArray(v) ? v.slice(0, n) : []; }
  function obj(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function has(list, id) { return list.some(function (k) { return k[0] === id; }); }
  function slug(v) { v = String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30); return v; }

  function person(p) {
    p = obj(p);
    var ids = {};
    return {
      name: str(p.name, 40), school: str(p.school, 60), full: str(p.full, 90),
      round: str(p.round, 60), major: str(p.major, 90), from: str(p.from, 90), result: str(p.result, 90), numbers: str(p.numbers, 160),
      line: str(p.line, 300), change: str(p.change, 1500),
      activities: arr(p.activities, LIMITS.activities).map(function (a) { a = obj(a); return { role: str(a.role, LIMITS.role), org: str(a.org, LIMITS.org), desc: str(a.desc, LIMITS.desc), time: str(a.time, 50), why: str(a.why, 400) }; }),
      honors: arr(p.honors, LIMITS.honors).map(function (h) { return str(h, LIMITS.honor); }),
      essays: arr(p.essays, LIMITS.essays).map(function (e, i) {
        e = obj(e);
        var id = slug(e.id) || 'essay-' + (i + 1); while (ids[id]) id += 'x'; ids[id] = 1;
        return {
          id: id, title: str(e.title, 80), prompt: str(e.prompt, 400), limit: Math.max(0, Math.min(5000, Math.round(+e.limit) || 0)),
          text: str(e.text, LIMITS.text), well: str(e.well, 1500), change: str(e.change, 1500), ask: str(e.ask, 300),
          notes: arr(e.notes, LIMITS.notes).map(function (n) { n = obj(n); return { q: str(n.q, 400), k: has(KINDS, n.k) ? n.k : 'detail', t: str(n.t, 700) }; })
        };
      }),
      good: arr(p.good, LIMITS.good).map(function (g) { g = obj(g); return { t: str(g.t, 100), x: str(g.x, 1200), ev: slug(g.ev), ask: str(g.ask, 300) }; })
    };
  }
  function qa(list) {
    var ids = {};
    return arr(list, LIMITS.qa).map(function (x, i) {
      x = obj(x);
      var id = slug(x.id) || 'q-' + (i + 1); while (ids[id]) id += 'x'; ids[id] = 1;
      return { id: id, topic: has(TOPICS, x.topic) ? x.topic : 'start', q: str(x.q, 200), basics: str(x.basics, 1500), link: /^https:\/\/[^\s"'<>]+$/.test(x.link || '') ? str(x.link, 300) : '', nico: str(x.nico, 2000), arjun: str(x.arjun, 2000) };
    });
  }
  function tidy(c) {
    c = obj(c); var ps = obj(c.people), out = { v: 1, people: {}, qa: qa(c.qa) };
    WHO.forEach(function (w) { out.people[w] = person(ps[w]); });
    return out;
  }
  function words(s) { var m = String(s || '').trim().match(/\S+/g); return m ? m.length : 0; }

  // Where each margin note lands: paragraphs, each with its highlighted runs in order, and the notes whose words aren't
  // in the essay (edited since) or overlap an earlier note. Numbers follow the essay, not the order they were added.
  function marks(e) {
    var ps = e.text.split(/\n+/).map(function (t) { return t.trim(); }).filter(Boolean).map(function (t) { return { text: t, runs: [] }; }), loose = [];
    e.notes.forEach(function (n, i) {
      var q = n.q.trim(); if (!q || !n.t.trim()) { if (n.t.trim()) loose.push({ note: n, i: i, why: 'none' }); return; }
      for (var k = 0; k < ps.length; k++) {
        var at = ps[k].text.indexOf(q);
        if (at < 0) continue;
        var end = at + q.length;
        if (ps[k].runs.some(function (r) { return at < r.end && end > r.at; })) { loose.push({ note: n, i: i, why: 'overlap' }); return; }
        ps[k].runs.push({ at: at, end: end, note: n, i: i }); return;
      }
      loose.push({ note: n, i: i, why: 'gone' });
    });
    var num = 0;
    ps.forEach(function (p) { p.runs.sort(function (a, b) { return a.at - b.at; }); p.runs.forEach(function (r) { r.n = ++num; }); });
    loose.forEach(function (l) { l.n = ++num; });
    return { ps: ps, loose: loose, count: num };
  }

  window.FirsthandKit = { WHO: WHO, KINDS: KINDS, TOPICS: TOPICS, LIMITS: LIMITS, tidy: tidy, words: words, marks: marks,
    kind: function (id) { for (var i = 0; i < KINDS.length; i++) if (KINDS[i][0] === id) return KINDS[i][1]; return ''; },
    DRAFT: 'firsthand:draft', FLAG: 'firsthand:preview' };
})();
