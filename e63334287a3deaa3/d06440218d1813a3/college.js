/*
 * The admin page's College tab: where Nico and Arjun fill in Firsthand (firsthand/), and where its requests land.
 *   index.html (this folder) mounts it: BackRoomCollege.admin(panel, api), api = {
 *     read()            -> every admin's saved node (Realtime Database rooms/fh-draft/players), or null
 *     write(node)       saves this browser's own node there       sign(text) -> base64 signature by the admin key
 *     seal(obj) -> box  open(box) -> obj                          name() -> what to call this admin
 *     list() -> the requests (feedback notes with game 'college')  done(id, bool)  now() }
 *
 * THE DRAFT. This public repo must not hold anyone's real essays until they choose to publish them, so what's typed here
 * is kept in two places. In this browser as you type (localStorage `firsthand:draft`, which the preview page shows; it
 * isn't one of the keys account-nudge.js copies to accounts). And, with "Save for both of us", in the database:
 * rooms/fh-draft/players/<uid> = {n, c, x, z, h, ts, v: 1, r, sig}, where r is JSON {nico, arjun, qa}, each {t, box}: box
 * is that part sealed to the admin key (only the two codes open it; its privacy is as good as the admin password) and
 * sig is the admin key's signature of 'firsthand:' + r, so nobody else can put text in here. Anyone signed in can read a
 * node, see its times and sizes, and nothing else. Each browser writes only its own node, with the newest copy of all
 * three parts; a reader takes the newest of each part. So two people can fill in their own parts at the same time.
 *   nico, arjun  {p: PERSON, a: {question id: that person's answer}}      qa  the questions, without the answers
 * If a part changed here was also saved by someone else since, the tab asks which to keep, and never overwrites silently.
 * A backup file has the draft's shape and may hold only some of it ({people: {nico: {…}}}, say): "Load a backup" replaces
 * the parts it holds and leaves the rest.
 * `firsthand:meta` = {base: {part: the saved time this browser's copy came from}, dirty: {part: 1}}.
 *
 * Nothing here publishes anything. "Download content.js" makes the file that replaces firsthand/content.js.
 */
(function () {
  'use strict';
  if (window.BackRoomCollege) return;
  var AT = '/firsthand/', META = 'firsthand:meta', PARTS = ['nico', 'arjun', 'qa'];
  var K, api, box, D, M, R = {}, view = 'nico', reqs = null, openIds = {}, clash = [], busy = false, timer = 0, ui = {};
  var PARTNAME = { personal: 'Personal statement', supplement: 'School essay', short: 'Short answers', activities: 'Activities list', list: 'School list or plan', other: 'Something else' };

  var CSS = '.cl{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}' +
    '.cl-bar{position:sticky;top:0;z-index:6;display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;background:#0a121c;border:1px solid var(--line);border-radius:12px;padding:10px 14px}' +
    '.cl-bar p{flex:1 1 240px;margin:0;font-size:14px;color:var(--ink-2)}.cl-bar p.err{color:var(--down)}' +
    '.cl .main{background:#38bdf8;border-color:#38bdf8;color:var(--accent-ink)}.cl .main:hover{color:var(--accent-ink)}' +
    '.cl-nav{display:flex;flex-wrap:wrap;gap:6px}.cl-nav button{font:500 14.5px/1.2 var(--body);color:var(--ink-2);background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px 14px;min-height:42px;cursor:pointer}' +
    '.cl-nav button[aria-pressed=true]{color:var(--ink);border-color:var(--accent);background:var(--panel-2)}.cl-nav small{color:var(--accent);margin-left:6px;font-size:12.5px}' +
    '.cl h3{font:600 17px/1.3 var(--body);margin:22px 0 4px}.cl h3:first-child{margin-top:0}' +
    '.cl .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px 14px;margin:0 0 12px}' +
    '.cl label.f{display:grid;gap:5px;min-width:0;font-size:14px;font-weight:600;align-content:start;margin:0 0 12px}.cl .g label.f{margin:0}' +
    '.cl label.f small{font-weight:400;color:var(--ink-2);font-size:13px}' +
    '.cl label.f input,.cl label.f select,.cl label.f textarea{font:400 16px/1.5 var(--body);color:var(--ink);background:var(--panel-2);border:1px solid var(--line);border-radius:9px;padding:9px 11px;width:100%;min-width:0;min-height:44px}' +
    '.cl label.f textarea{resize:vertical;min-height:72px}.cl label.f textarea.big{min-height:300px;font-family:Charter,Georgia,serif;font-size:17px;line-height:1.6}' +
    '.cl :is(input,select,textarea):focus{outline:2px solid var(--accent);outline-offset:0;border-color:transparent}' +
    '.cl .n{justify-self:end;font-weight:400;font-size:12.5px;color:var(--ink-2);font-variant-numeric:tabular-nums}.cl .n.over{color:var(--down);font-weight:600}' +
    '.cl details.it{border:1px solid var(--line);border-radius:12px;margin:0 0 8px;background:var(--panel)}' +
    '.cl details.it>summary{cursor:pointer;padding:12px 14px;font-weight:600;list-style-position:inside;overflow-wrap:anywhere}.cl details.it>summary small{font-weight:400;color:var(--ink-2);margin-left:8px}' +
    '.cl details.it>div{padding:4px 14px 14px}.cl .r{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.cl .r .sm{min-height:38px}' +
    '.cl .note{border-left:3px solid var(--accent);padding:2px 0 2px 12px;margin:0 0 16px}.cl .note.bad{border-color:var(--down)}.cl .note q{display:block;font:italic 15.5px/1.45 Georgia,serif;margin:0 0 6px;overflow-wrap:anywhere}' +
    '.cl .warn{color:var(--down);font-size:13.5px;margin:0 0 6px}.cl .clash{border:1px solid var(--down);border-radius:12px;padding:12px 14px;background:var(--panel)}.cl .clash p{margin:0 0 8px}' +
    '.cl .ch{list-style:none;margin:0 0 14px;padding:0}.cl .ch li{display:grid;grid-template-columns:26px minmax(0,1fr);gap:8px;padding:9px 0;border-top:1px solid var(--line)}.cl .ch i{font-style:normal;font-weight:600;color:var(--down)}.cl .ch li.ok i{color:var(--up)}.cl .ch input{margin-top:3px}' +
    '.cl .rq{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;max-width:75ch}.cl .rq.cut{max-height:9.2em;overflow:hidden;-webkit-mask-image:linear-gradient(#000 60%,transparent);mask-image:linear-gradient(#000 60%,transparent)}.cl .rq.e{font:17px/1.6 Charter,Georgia,serif}' +
    '@media (max-width:600px){.cl-bar{padding:8px 10px}.cl-bar p{flex-basis:100%;font-size:13px}.cl-bar .sm{flex:1 1 auto;justify-content:center;text-align:center;padding:7px 8px}.cl-nav button{padding:9px 11px;font-size:14px}}' +
    '.cl ol.st{margin:0;padding-left:20px;display:grid;gap:8px}.cl .up input{position:absolute;opacity:0;width:1px;height:1px}.cl .up{cursor:pointer;display:inline-flex;align-items:center}.cl .up:focus-within{outline:2px solid var(--accent);outline-offset:2px}';

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function btn(x, fn, c) { var b = el('button', c || 'sm', x); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return null; } }
  function json(s) { try { return JSON.parse(s); } catch (e) { return null; } }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function say(t, err) { ui.say.textContent = t; ui.say.classList.toggle('err', !!err); }
  function person(w) { return D.people[w].name || w; }
  function ago(t) { var s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 90 ? 'just now' : s < 5400 ? Math.round(s / 60) + ' min ago' : s < 129600 ? Math.round(s / 3600) + ' h ago' : new Date(t).toLocaleDateString(); }
  function partName(x) { return x === 'qa' ? 'The questions' : person(x) + '’s part'; }

  // ================= The three parts =================
  function get(x, from) {
    var D0 = D; if (from) D = from;
    try { return part(x); } finally { D = D0; }
  }
  function part(x) {
    if (x === 'qa') return D.qa.map(function (q) { return { id: q.id, topic: q.topic, q: q.q, basics: q.basics, link: q.link }; });
    var a = {}; D.qa.forEach(function (q) { if (q[x]) a[q.id] = q[x]; });
    return { p: copy(D.people[x]), a: a };
  }
  function put(x, v) {
    var c = copy(D);
    if (x === 'qa') { var by = {}; D.qa.forEach(function (q) { by[q.id] = q; }); c.qa = (Array.isArray(v) ? v : []).map(function (q) { var o = by[q && q.id] || {}; return Object.assign({}, q, { nico: o.nico || '', arjun: o.arjun || '' }); }); }
    else { v = v || {}; c.people[x] = v.p; c.qa.forEach(function (q) { q[x] = (v.a || {})[q.id] || ''; }); }
    D = K.tidy(c);
  }

  // ================= A backup: only the parts it holds =================
  function held(o) {
    var t = K.tidy(o), none = JSON.stringify(K.tidy({}).people.nico);
    return PARTS.filter(function (x) { return x === 'qa' ? t.qa.some(function (q) { return q.q.trim(); }) : JSON.stringify(t.people[x]) !== none; });
  }
  // A person's answers are in the file's question list and come in with their part. A field or answer the file doesn't
  // have stays as it is here. The questions go first, so answers to the new ones have somewhere to go.
  function load(o, parts) {
    var t = K.tidy(o);
    if (parts.indexOf('qa') >= 0) put('qa', t.qa);
    parts.forEach(function (x) {
      M.dirty[x] = 1; if (x === 'qa') return;
      var a = get(x).a; t.qa.forEach(function (q, i) { if (typeof (o.qa[i] || {})[x] === 'string') a[q.id] = q[x]; });
      put(x, { p: Object.assign({}, D.people[x], o.people[x]), a: a });
    });
  }

  // ================= Keeping it: this browser as you type, the database when asked =================
  function keep() { clearTimeout(timer); timer = 0; if ((dirty().length || PARTS.some(function (x) { return M.base[x]; })) && !store(K.DRAFT, JSON.stringify(D)) || !store(META, JSON.stringify(M))) say('This browser won’t keep your changes (private window or full storage). Use “Save for both of us” before you close the page.', true); }
  function touch(x) { M.dirty[x] = 1; if (!timer) timer = setTimeout(keep, 250); state(); }
  function dirty() { return PARTS.filter(function (x) { return M.dirty[x]; }); }
  function state() {
    ui.save.disabled = busy || !dirty().length;
    if (busy) return;
    var d = dirty(), t = Math.max(M.base.nico || 0, M.base.arjun || 0, M.base.qa || 0);
    say(d.length ? 'Kept in this browser. Not saved for both of you yet: ' + d.map(function (x) { return x === 'qa' ? 'the questions' : person(x) + '’s part'; }).join(', ') + '.' : t ? 'Everything is saved for both of you (' + ago(t) + ').' : 'Nothing saved yet. Your typing is kept in this browser.');
    [].forEach.call(ui.nav.children, function (b) { var n = left(b.dataset.v); b.querySelector('small').textContent = n; });
  }
  var pubKey = null;
  async function check(v) {
    if (!v || typeof v.r !== 'string' || typeof v.sig !== 'string' || v.r.length > 2e6) return null;
    if (!pubKey) { var p = window.BackRoomAdminKey.pub; pubKey = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: p.x, y: p.y, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); }
    try {
      var b = atob(v.sig), g = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) g[i] = b.charCodeAt(i);
      if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pubKey, g, new TextEncoder().encode('firsthand:' + v.r))) return null;
      return JSON.parse(v.r);
    } catch (e) { return null; }
  }
  // Every admin's node -> the newest saved copy of each part, opened.
  async function newest() {
    var all = await api.read() || {}, best = {};
    for (var u in all) { var o = await check(all[u]); if (!o) continue; PARTS.forEach(function (x) { var c = o[x]; if (c && typeof c.box === 'string' && c.t > 0 && c.t < api.now() + 6e5 && (!best[x] || c.t > best[x].t)) best[x] = { t: c.t, box: c.box }; }); }
    for (var i = 0; i < PARTS.length; i++) { var x = PARTS[i], c = best[x]; if (!c) continue; if (R[x] && R[x].box === c.box) { best[x] = R[x]; continue; } var v = await api.open(c.box).catch(function () { return null; }); if (v) { c.by = String(v.by || '').slice(0, 30); c.v = v.v; } else delete best[x]; }
    return best;
  }
  // Take newer saved parts. One that was also changed here is a clash: ask, don't choose.
  function merge(best) {
    var took = [], order = ['qa', 'nico', 'arjun']; R = best; clash = [];
    order.forEach(function (x) { var c = best[x]; if (!c || c.t <= (M.base[x] || 0)) return; if (M.dirty[x]) { if (JSON.stringify(c.v) === JSON.stringify(get(x))) { M.base[x] = c.t; delete M.dirty[x]; } else clash.push(x); return; } put(x, c.v); M.base[x] = c.t; took.push(x); });
    // answers whose questions only just arrived
    if (took.indexOf('qa') >= 0) ['nico', 'arjun'].forEach(function (w) { if (best[w] && best[w].t === M.base[w] && !M.dirty[w]) put(w, best[w].v); });
    return took;
  }
  async function pull(first) {
    busy = true; state(); say('Looking for saved changes…');
    try {
      var took = merge(await newest()); busy = false; keep();
      if (took.length || clash.length || first) draw(); else state();
      if (took.length) say('Loaded what was saved' + (R[took[0]].by ? ' by ' + R[took[0]].by : '') + ' ' + ago(R[took[0]].t) + '.');
    } catch (e) { busy = false; state(); say('Couldn’t check for saved changes: ' + ((e && e.message) || 'no connection') + '. You can keep typing; it’s kept in this browser.', true); }
  }
  async function save() {
    if (busy) return; var parts = dirty(); if (!parts.length) return;
    keep(); busy = true; state(); say('Saving…');
    try {
      merge(await newest());
      if (clash.length) { busy = false; keep(); draw(); say('Not saved: someone else saved a part you changed too. Choose which to keep.', true); return; }
      parts = dirty(); var t = Math.round(api.now()), r = {}, sent = {};
      PARTS.forEach(function (x) { if (R[x]) { r[x] = { t: R[x].t, box: R[x].box }; t = Math.max(t, R[x].t + 1); } });
      for (var i = 0; i < parts.length; i++) { sent[parts[i]] = get(parts[i]); r[parts[i]] = { t: t, box: await api.seal({ v: sent[parts[i]], by: api.name() }) }; }
      var s = JSON.stringify(r), sig = await api.sign('firsthand:' + s);
      await api.write({ n: 'Admin', c: '#7dd3fc', x: 0, z: 0, h: 0, ts: Math.round(api.now()), v: 1, r: s, sig: sig });
      parts.forEach(function (x) { R[x] = { t: t, box: r[x].box, v: sent[x], by: api.name() }; M.base[x] = t; if (JSON.stringify(get(x)) === JSON.stringify(sent[x])) delete M.dirty[x]; });
      busy = false; keep(); state();
    } catch (e) { busy = false; state(); say('Couldn’t save: ' + ((e && e.message) || 'no connection') + '. It’s still kept in this browser.', true); }
  }

  // ================= Fields =================
  // f(part, object, key, label, {max, rows, big, hint, words, limit, after})
  function f(x, o, k, label, p) {
    p = p || {};
    var l = el('label', 'f'), h = el('span', '', label), i = el(p.rows || p.big ? 'textarea' : 'input', p.big ? 'big' : ''); if (p.hint) h.append(' ', el('small', '', p.hint));
    if (p.rows) i.rows = p.rows; if (p.max) i.maxLength = p.max; i.value = o[k] == null ? '' : o[k]; if (p.num) { i.inputMode = 'numeric'; i.value = o[k] || ''; }
    l.append(h, i); var n = null; if (p.max && !p.quiet || p.words) { n = el('span', 'n'); l.appendChild(n); }
    function count() { if (!n) return; if (p.words) { var w = K.words(i.value), m = p.limit ? p.limit() : 0; n.textContent = w + (m ? ' of ' + m : '') + ' words'; n.classList.toggle('over', !!m && w > m); } else n.textContent = i.value.length + ' / ' + p.max; }
    i.addEventListener('input', function () { o[k] = p.num ? Math.max(0, Math.round(+i.value) || 0) : i.value; count(); touch(x); if (p.after) p.after(); }); count(); l.input = i; l.count = count;
    return l;
  }
  function pick(x, o, k, label, list) { var l = el('label', 'f', label), s = el('select'); list.forEach(function (v) { var q = el('option', '', v[1]); q.value = v[0]; s.appendChild(q); }); s.value = o[k]; s.addEventListener('change', function () { o[k] = s.value; touch(x); }); l.appendChild(s); return l; }
  function move(x, list, i, by) { var j = i + by; if (j < 0 || j >= list.length) return; var t = list[i]; list[i] = list[j]; list[j] = t; touch(x); draw(); }
  function tools(x, list, i, what) {
    var r = el('div', 'r'), up = btn('Up', function () { move(x, list, i, -1); }), dn = btn('Down', function () { move(x, list, i, 1); }); up.disabled = !i; dn.disabled = i === list.length - 1;
    r.append(up, dn, btn('Remove', function () { if (!confirm('Remove this ' + what + '?')) return; list.splice(i, 1); touch(x); draw(); }, 'sm danger')); return r;
  }
  function item(id, title, sub, fill) {
    var d = el('details', 'it'), s = el('summary', '', title), sm = el('small', '', sub || ''), b = el('div'), made = 0; s.appendChild(sm); d.append(s, b); d.title2 = function (t, u) { s.firstChild.nodeValue = t; sm.textContent = u || ''; };
    function make() { if (!made) { made = 1; fill(b, d); } }
    if (openIds[id]) { d.open = true; make(); }
    d.addEventListener('toggle', function () { openIds[id] = d.open; if (d.open) make(); }); return d;
  }
  function add(label, fn) { return btn('+ ' + label, fn); }

  // ================= One person =================
  function drawPerson(w) {
    var p = D.people[w], c = el('div', 'card'), L = K.LIMITS;
    c.appendChild(el('h2', '', p.name + ', ' + p.school));
    c.appendChild(el('p', 'hint', 'Only fill in what you’d be happy for anyone to read. Leave anything blank and visitors won’t see it. The preview can fill the gaps with made-up samples, so you can see how each part will look.'));
    c.appendChild(el('h3', '', 'At a glance'));
    var g = el('div', 'g'); g.append(f(w, p, 'name', 'Name on the page', { max: 40, quiet: 1 }), f(w, p, 'round', 'How you applied', { max: 60, quiet: 1, hint: '(early action, for example)' }), f(w, p, 'major', 'What you want to study', { max: 90, quiet: 1 }), f(w, p, 'from', 'Where you’re from', { max: 90, quiet: 1, hint: '(a state is plenty)' }), f(w, p, 'result', 'Result', { max: 90, quiet: 1, hint: '(once you have it)' }), f(w, p, 'numbers', 'Grades and scores', { max: 160, quiet: 1, hint: '(optional)' })); c.appendChild(g);
    c.appendChild(f(w, p, 'line', 'If a reader remembered one line about you, what should it be?', { max: 300, rows: 2 }));

    c.appendChild(el('h3', '', 'Activities')); c.appendChild(el('p', 'hint', 'The Common App’s own limits: ten at most, with 50, 100 and 150 characters. Put them in the order you did.'));
    p.activities.forEach(function (a, i) {
      c.appendChild(item(w + 'a' + i, a.role || a.org || 'Activity ' + (i + 1), a.role ? a.org : '', function (b, d) {
        var nm = function () { d.title2(a.role || a.org || 'Activity ' + (i + 1), a.role ? a.org : ''); }, h = el('div', 'g');
        h.append(f(w, a, 'role', 'Position', { max: L.role, after: nm }), f(w, a, 'org', 'Organization', { max: L.org, after: nm }), f(w, a, 'time', 'Time', { max: 50, quiet: 1, hint: '(3 hr/wk, 30 wk/yr)' }));
        b.append(h, f(w, a, 'desc', 'What you did', { max: L.desc, rows: 2 }), f(w, a, 'why', 'Why this line works', { max: 400, rows: 2, hint: '(for the reader, beside it)' }), tools(w, p.activities, i, 'activity'));
      }));
    });
    if (p.activities.length < L.activities) c.appendChild(add('Add an activity', function () { p.activities.push({ role: '', org: '', desc: '', time: '', why: '' }); openIds[w + 'a' + (p.activities.length - 1)] = true; touch(w); draw(); }));

    c.appendChild(el('h3', '', 'Honors')); c.appendChild(el('p', 'hint', 'Up to five. Optional.'));
    p.honors.forEach(function (h, i) { var o = { v: h }, r = el('div', 'g'), l = f(w, o, 'v', 'Honor ' + (i + 1), { max: L.honor, after: function () { p.honors[i] = o.v; } }), z = el('div', 'r'); z.style.alignSelf = 'center'; z.appendChild(btn('Remove', function () { p.honors.splice(i, 1); touch(w); draw(); }, 'sm danger')); r.append(l, z); c.appendChild(r); });
    if (p.honors.length < L.honors) c.appendChild(add('Add an honor', function () { p.honors.push(''); touch(w); draw(); }));

    c.appendChild(el('h3', '', 'Essays')); c.appendChild(el('p', 'hint', 'Paste each essay as you sent it. Then select some words in it and add a note about why they’re there. Mark at least one thing you’d change: it’s what makes the rest believable.'));
    p.essays.forEach(function (e, i) { c.appendChild(item(w + 'e-' + e.id, e.title || 'Essay', essaySub(e), function (b, d) { drawEssay(b, d, w, p, e, i); })); });
    if (p.essays.length < L.essays) c.appendChild(add('Add an essay', function () { var n = 1; while (p.essays.some(function (e) { return e.id === 'essay-' + n; })) n++; p.essays.push({ id: 'essay-' + n, title: '', prompt: '', limit: 0, text: '', well: '', change: '', ask: '', notes: [] }); openIds[w + 'e-essay-' + n] = true; touch(w); draw(); }));

    c.appendChild(el('h3', '', 'What this application does well')); c.appendChild(el('p', 'hint', 'Three is plenty. Say what a reader would notice across the whole thing, not one essay at a time.'));
    p.good.forEach(function (o, i) {
      c.appendChild(item(w + 'g' + i, o.t || 'Point ' + (i + 1), '', function (b, d) {
        b.append(f(w, o, 't', 'The point', { max: 100, after: function () { d.title2(o.t || 'Point ' + (i + 1)); } }), f(w, o, 'x', 'Explain it', { max: 1200, rows: 4 }), pick(w, o, 'ev', 'Where to see it', [['', 'Nowhere in particular'], ['activities', 'The activities list']].concat(p.essays.map(function (e) { return [e.id, e.title || 'Essay']; }))), f(w, o, 'ask', 'A question for the reader’s own application', { max: 300, rows: 2 }), tools(w, p.good, i, 'point'));
      }));
    });
    if (p.good.length < L.good) c.appendChild(add('Add a point', function () { p.good.push({ t: '', x: '', ev: '', ask: '' }); openIds[w + 'g' + (p.good.length - 1)] = true; touch(w); draw(); }));
    c.appendChild(el('h3', '', 'What you’d do differently')); c.appendChild(f(w, p, 'change', 'Looking back', { max: 1500, rows: 4 }));
    return c;
  }
  function essaySub(e) { return e.text.trim() ? K.words(e.text) + ' words, ' + e.notes.length + (e.notes.length === 1 ? ' note' : ' notes') : 'empty'; }
  function drawEssay(b, d, w, p, e, i) {
    var sub = function () { d.title2(e.title || 'Essay', essaySub(e)); }, g = el('div', 'g'), notes = el('div'), text;
    var lim = f(w, e, 'limit', 'Word limit', { num: 1, hint: '(empty if none)', after: function () { text.count(); } });
    g.append(f(w, e, 'title', 'Title', { max: 80, quiet: 1, after: sub }), lim); b.appendChild(g);
    b.appendChild(f(w, e, 'prompt', 'What it asks', { max: 400, rows: 2, quiet: 1, hint: '(in your own words, not the school’s)' }));
    text = f(w, e, 'text', 'The essay', { big: 1, words: 1, limit: function () { return e.limit; }, after: function () { sub(); clearTimeout(text.t); text.t = setTimeout(list, 500); } }); b.appendChild(text);
    var ta = text.input, say2 = el('p', 'warn'); say2.setAttribute('role', 'status');
    function sel() { var s = ta.value.slice(ta.selectionStart, ta.selectionEnd).trim(); say2.textContent = !s ? 'Select the words in the essay first.' : /\n/.test(s) ? 'Select words from one paragraph only.' : s.length > 400 ? 'That’s a long stretch. Pick the few words that matter.' : ''; return say2.textContent ? '' : s; }
    var nb = btn('+ Note on the selected words', function () { var q = sel(); if (!q) return; if (e.notes.length >= K.LIMITS.notes) { say2.textContent = 'That’s the most notes an essay can have. Fewer, better ones read best.'; return; } var n = { q: q, k: 'detail', t: '' }; e.notes.push(n); touch(w); sub(); list(); var x = notes.querySelector('[data-i="' + (e.notes.length - 1) + '"] textarea'); if (x) x.focus(); });
    nb.addEventListener('mousedown', function (ev) { ev.preventDefault(); });   // keep the selection visible
    var r = el('div', 'r'); r.style.margin = '0 0 12px'; r.appendChild(nb); b.append(r, say2, notes);
    function list() {
      if (notes.contains(document.activeElement)) return; notes.textContent = '';
      var ps = e.text.split(/\n+/), used = K.marks({ text: e.text, notes: e.notes.map(function (n) { return { q: n.q, k: n.k, t: n.t || '…' }; }) }), order = [];
      used.ps.forEach(function (q) { q.runs.forEach(function (x) { order.push({ i: x.i }); }); }); used.loose.forEach(function (x) { order.push({ i: x.i, why: x.why }); });
      order.forEach(function (o) {
        var n = e.notes[o.i], x = el('div', 'note' + (o.why ? ' bad' : '')); x.dataset.i = o.i; if (n.q) x.appendChild(el('q', '', n.q));
        if (o.why) x.appendChild(el('p', 'warn', o.why === 'overlap' ? 'These words overlap another note, so they won’t be highlighted.' : 'These words aren’t in one paragraph of the essay any more. Select the new ones, then move the note to them.'));
        var h = el('div', 'r'); h.append(btn('Move to the selected words', function () { var q = sel(); if (!q) return; n.q = q; touch(w); this.blur(); list(); }), btn('Remove', function () { e.notes.splice(o.i, 1); touch(w); sub(); this.blur(); list(); }, 'sm danger'));
        x.append(pick(w, n, 'k', 'Kind', K.KINDS), f(w, n, 't', 'Your note', { max: 700, rows: 2 }), h); notes.appendChild(x);
      });
    }
    list();
    b.append(f(w, e, 'well', 'What this essay does well', { max: 1500, rows: 3 }), f(w, e, 'change', 'What you’d change', { max: 1500, rows: 3 }), f(w, e, 'ask', 'A question for the reader’s own essay', { max: 300, rows: 2 }), tools(w, p.essays, i, 'essay'));
  }

  // ================= Questions =================
  function drawQa() {
    var c = el('div', 'card'); c.appendChild(el('h2', '', 'Common questions'));
    c.appendChild(el('p', 'hint', 'The basics are filled in and were checked in December 2026. What’s missing is you: answer in your own words, and leave any you’ve nothing to add to. Your answers save with your own part, so you can both do this at once.'));
    K.TOPICS.forEach(function (t) {
      var l = D.qa.filter(function (q) { return q.topic === t[0]; }); if (!l.length) return; c.appendChild(el('h3', '', t[1]));
      l.forEach(function (q) {
        var sub = function () { var m = K.WHO.filter(function (w) { return !q[w].trim(); }).map(person); return m.length ? 'needs ' + m.join(' and ') : 'answered'; };
        c.appendChild(item('q-' + q.id, q.q || 'New question', sub(), function (b, d) {
          var up = function () { d.title2(q.q || 'New question', sub()); };
          b.append(f('qa', q, 'q', 'Question', { max: 200, after: up }), f('qa', q, 'basics', 'The basics', { max: 1500, rows: 4, hint: '(facts only)' }));
          K.WHO.forEach(function (w) { b.appendChild(f(w, q, w, person(w) + '’s answer', { max: 2000, rows: 4, after: up })); });
          var g = el('div', 'g'), i = D.qa.indexOf(q); g.append(pick('qa', q, 'topic', 'Under', K.TOPICS), f('qa', q, 'link', 'Where to check it', { max: 300, quiet: 1, hint: '(https link, optional)' })); b.append(g, tools('qa', D.qa, i, 'question'));
        }));
      });
    });
    if (D.qa.length < K.LIMITS.qa) c.appendChild(add('Add a question', function () { newQ(''); }));
    return c;
  }
  function newQ(text) { var n = 1; while (D.qa.some(function (q) { return q.id === 'q-' + n; })) n++; D.qa.push({ id: 'q-' + n, topic: 'start', q: text.slice(0, 200), basics: '', link: '', nico: '', arjun: '' }); openIds['q-q-' + n] = true; touch('qa'); view = 'qa'; draw(); var d = box.querySelector('details[open] input'); [].forEach.call(box.querySelectorAll('details.it'), function (x) { if (x.open && x.querySelector('input') && x.querySelector('input').value === text.slice(0, 200)) d = x.querySelector('input'); }); if (d) { d.scrollIntoView({ block: 'center' }); d.focus(); } }

  // ================= Requests =================
  function drawReqs() {
    var c = el('div', 'card'), st = el('p', 'status'), l = el('ul', 'list'), all = el('label', 'r'), cb = el('input'); c.appendChild(el('h2', '', 'Requests'));
    c.appendChild(el('p', 'hint', 'What people send from the page, soonest deadline first. Replies go from your own email, so check who it’s for before you answer. These don’t show on the Feedback tab.'));
    cb.type = 'checkbox'; all.append(cb, 'Show answered ones'); var r = el('div', 'r'); r.style.marginBottom = '12px'; r.append(btn('Refresh', load), all); c.append(r, st, l);
    cb.addEventListener('change', show);
    function show() {
      l.textContent = ''; if (!reqs) return;
      var s = reqs.filter(function (q) { return cb.checked || !q.done; }).sort(function (a, b) { return (a.done - b.done) || ((a.c.due || '9') < (b.c.due || '9') ? -1 : (a.c.due || '9') > (b.c.due || '9') ? 1 : (b.ts || 0) - (a.ts || 0)); });
      if (!s.length) l.appendChild(el('li', 'empty-l', reqs.length ? 'All answered.' : 'No requests yet. Send one from the preview page to try it.'));
      s.forEach(function (q) {
        var li = el('li', 'item' + (q.done ? ' done' : '')), m = el('div', 'meta'), help = q.c.type === 'help';
        m.append(el('span', 'badge', help ? PARTNAME[q.c.part] || 'Application help' : 'Question'), el('b', '', q.name || 'No name'), el('span', '', q.c.who === 'either' ? 'for either of you' : 'for ' + person(q.c.who))); if (q.ts) m.appendChild(el('span', '', ago(+q.ts)));
        if (q.c.due) { var n = Math.ceil((new Date(q.c.due + 'T23:59:59') - Date.now()) / 864e5); m.appendChild(el('span', n >= 0 && n <= 3 ? 'badge report' : '', n < 0 ? 'was due ' + q.c.due : n <= 1 ? 'due today' : 'due in ' + (n - 1) + (n === 2 ? ' day' : ' days'))); }
        li.appendChild(m); if (q.c.school) li.appendChild(el('p', 'hint', q.c.school)); if (q.c.q) { var a = el('p', 'rq'); a.append(el('b', '', 'Wants to know: '), q.c.q); li.appendChild(a); }
        var t = el('p', 'rq' + (help ? ' e' : '') + (q.msg.length > 700 ? ' cut' : ''), q.msg); li.appendChild(t);
        var h = el('div', 'r'); if (q.msg.length > 700) h.appendChild(btn('Show all of it', function () { this.textContent = t.classList.toggle('cut') ? 'Show all of it' : 'Show less'; }));
        if (/^[^\s@<>"'()\\,;:]+@[^\s@<>"'()\\,;:]+\.[A-Za-z]{2,}$/.test(q.contact)) { var e = el('a', 'sm', 'Email ' + q.contact); e.style.cssText = 'text-decoration:none;text-transform:none;letter-spacing:0;display:inline-flex;align-items:center'; e.href = 'mailto:' + q.contact + '?subject=' + encodeURIComponent(help ? 'About your ' + (PARTNAME[q.c.part] || 'application').toLowerCase() : 'Your question') + '&body=' + encodeURIComponent('Hi' + (q.name ? ' ' + q.name : '') + ',\n\n'); h.appendChild(e); }
        else h.appendChild(el('span', 'hint', 'No email, so there’s nowhere to reply.'));
        h.appendChild(btn(q.done ? 'Not answered yet' : 'Mark as answered', function () { var b = this; b.disabled = true; api.done(q.id, !q.done).then(function () { q.done = !q.done; show(); state(); }, function (er) { b.disabled = false; st.textContent = 'Couldn’t change it: ' + ((er && er.message) || 'error'); }); }));
        if (!help) h.appendChild(btn('Add to common questions', function () { if (!q.c.ok && !confirm('They didn’t tick the box that lets you put their question on the page. Add it anyway, reworded so nobody could tell it’s theirs?')) return; newQ(q.msg); }));
        li.appendChild(h); l.appendChild(li);
      });
    }
    function load() { st.textContent = 'Loading…'; api.list().then(function (x) { reqs = x; st.textContent = ''; show(); state(); }, function (e) { st.textContent = 'Couldn’t load requests: ' + ((e && e.message) || 'error'); }); }
    if (reqs) show(); else load(); return c;
  }

  // ================= Before it goes live =================
  function checks() {
    var out = [], bad = /[^\s@]+@[^\s@]+\.[a-z]{2,}|\b\d{3}[-. ]\d{3}[-. ]\d{4}\b|\b(?:caid|ceeb|ssn)\b/i;
    K.WHO.forEach(function (w) {
      var p = D.people[w], e = p.essays.filter(function (x) { return !x.text.trim(); }), full = p.essays.filter(function (x) { return x.text.trim(); }), lost = 0, over = [];
      full.forEach(function (x) { lost += K.marks(x).loose.length + x.notes.filter(function (n) { return !n.t.trim(); }).length; if (x.limit && K.words(x.text) > x.limit) over.push(x.title); });
      out.push([!!(p.round && p.major && p.result), p.name + ': how you applied, what for, and the result']); out.push([p.activities.length > 0, p.name + ': the activities list']);
      out.push([!e.length, p.name + ': every essay' + (e.length ? '. Still empty: ' + e.map(function (x) { return x.title || 'untitled'; }).join(', ') : '')]);
      out.push([full.length > 0 && full.every(function (x) { return x.text.length < 400 || x.notes.length > 1; }), p.name + ': at least two notes on each longer essay']);
      out.push([full.some(function (x) { return x.change.trim() || x.notes.some(function (n) { return n.k === 'fix'; }); }), p.name + ': at least one honest “I’d change this”']);
      out.push([p.good.length > 1, p.name + ': what the application does well']); if (lost) out.push([false, p.name + ': ' + lost + (lost === 1 ? ' note is' : ' notes are') + ' empty or no longer match the essay']);
      if (over.length) out.push([false, p.name + ': over the word limit: ' + over.join(', ')]); if (bad.test(JSON.stringify(p))) out.push([false, p.name + ': there’s an email address, phone number or ID in there']);
    });
    var un = D.qa.filter(function (q) { return !q.nico.trim() && !q.arjun.trim(); }).length; out.push([un === 0, 'Every common question answered by at least one of you' + (un ? '. ' + un + ' to go' : '')]);
    return out;
  }
  var ASK = [['decided', 'All our decisions are in, and neither of us is still sending these essays anywhere. Colleges check essays against what’s online, so publishing early could make your own look copied.'], ['people', 'Anyone we wrote about is fine with it being public, or can’t be recognized.'], ['us', 'We’ve each read the other’s page as a stranger would, and taken out anything we’d regret in five years.'], ['reply', 'We’ve agreed who answers requests and how fast, and what the page promises matches that.'], ['privacy', 'The privacy policy mentions the request form.']];
  function drawLive() {
    var c = el('div', 'card'), u = el('ul', 'ch'), l = checks(), n = l.filter(function (x) { return !x[0]; }).length; c.appendChild(el('h2', '', 'Before it goes live')); c.appendChild(el('p', 'hint', n ? n + ' of ' + l.length + ' still to do.' : 'Everything’s filled in.'));
    l.forEach(function (x) { var li = el('li', x[0] ? 'ok' : ''); li.append(el('i', '', x[0] ? '✓' : '•'), el('span', '', x[1])); u.appendChild(li); }); c.append(u, el('h3', '', 'Only you two can check these'));
    var a = el('ul', 'ch'); M.ticks = M.ticks || {}; ASK.forEach(function (x) { var li = el('li'), b = el('input'), lb = el('label', '', x[1]); b.type = 'checkbox'; b.id = 'cl-' + x[0]; lb.htmlFor = b.id; b.checked = !!M.ticks[x[0]]; b.addEventListener('change', function () { M.ticks[x[0]] = b.checked ? 1 : 0; keep(); }); li.append(b, lb); a.appendChild(li); }); c.appendChild(a);
    c.append(el('h3', '', 'Then'), (function () { var o = el('ol', 'st'); ['Download content.js below and put it in place of firsthand/content.js.', 'In firsthand/index.html, set FH_PREVIEW to false and the robots tag to index,follow, and add a canonical link.', 'Add its card to the Productivity page and the home page, an entry in sitemap.xml, a line in privacy.html, and a What’s new entry.'].forEach(function (t) { o.appendChild(el('li', '', t)); }); return o; })());
    var r = el('div', 'r'); r.style.marginTop = '14px'; r.appendChild(btn('Download content.js', function () { if (n && !confirm(n + ' things on the list aren’t done. Download it anyway?')) return; file('content.js', content(), 'text/javascript'); })); c.appendChild(r);
    c.append(el('h3', '', 'Backup'), el('p', 'hint', 'A copy of everything typed here, essays included. Keep it somewhere private. Loading one replaces only the parts it holds.'));
    var r2 = el('div', 'r'), up = el('label', 'sm up', 'Load a backup'), fi = el('input'); fi.type = 'file'; fi.accept = '.json,application/json'; up.appendChild(fi); r2.append(btn('Download a backup', function () { file('firsthand-backup.json', JSON.stringify(D, null, 2), 'application/json'); }), up); c.appendChild(r2);
    c.append(el('h3', '', 'On a shared computer'), el('p', 'hint', 'What you type stays readable in this browser, even after you lock this page. Save for both of us first, then remove it.'));
    var r3 = el('div', 'r'); r3.appendChild(btn('Remove the copy in this browser', function () {
      if (!confirm(dirty().length ? 'You have changes that aren’t saved for both of you. Remove them for good?' : 'Remove the copy in this browser? What’s saved for both of you stays.')) return;
      clearTimeout(timer); timer = 0; [K.DRAFT, META, 'firsthand:view'].forEach(function (k) { store(k, null); }); box.textContent = ''; box.appendChild(el('p', 'status', 'Removed from this browser. Reload the page to open it again.'));
    }, 'sm danger')); c.appendChild(r3);
    fi.addEventListener('change', async function () { var x = fi.files[0]; fi.value = ''; if (!x) return; var o = x.size < 3e6 ? json(await x.text()) : null; var ps = o ? held(o) : [], what = ps.map(function (p) { return p === 'qa' ? 'the questions' : partName(p); }).join(', ').replace(/, ([^,]*)$/, ' and $1');
      if (!ps.length) { say('That file isn’t a Firsthand backup.', true); return; } if (!confirm('Replace ' + what + ' with what’s in the backup? Nothing else in this tab changes, and it isn’t saved for both of you until you say so.')) return; load(o, ps); draw(); keep(); });
    return c;
  }
  function content() { return '/*\n * Firsthand’s content: the two applications and the questions. This file is public.\n * Made on the admin page (College tab, "Download content.js"). Change it there, not here. Its shape is in kit.js.\n */\nwindow.FIRSTHAND = ' + JSON.stringify(D, null, 2).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029') + ';\n'; }
  function file(name, text, type) { var a = el('a'); a.href = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

  // ================= The tab =================
  function left(v) {
    if (v === 'reqs') { var n = (reqs || []).filter(function (q) { return !q.done; }).length; return reqs ? n + ' open' : ''; }
    if (v === 'live') { var c = checks(), d = c.filter(function (x) { return x[0]; }).length; return d + ' of ' + c.length; }
    if (v === 'qa') return D.qa.filter(function (q) { return q.nico.trim() || q.arjun.trim(); }).length + ' of ' + D.qa.length;
    var p = D.people[v]; return p.essays.filter(function (e) { return e.text.trim(); }).length + ' of ' + p.essays.length + ' essays';
  }
  function draw() {
    var y = scrollY, w = ui.body.offsetHeight; ui.body.style.minHeight = w + 'px'; ui.clash.textContent = '';
    clash.forEach(function (x) {
      var c = R[x], b = el('div', 'clash'); b.setAttribute('role', 'alert'); b.appendChild(el('p', '', partName(x) + ' was changed here and also saved by ' + (c.by || 'someone else') + ' ' + ago(c.t) + '. Which should stay?'));
      var r = el('div', 'r'); r.append(btn('Keep what’s here', function () { M.base[x] = c.t; clash = clash.filter(function (y) { return y !== x; }); keep(); draw(); }), btn('Use the saved one', function () { put(x, c.v); M.base[x] = c.t; delete M.dirty[x]; clash = clash.filter(function (y) { return y !== x; }); keep(); draw(); })); b.appendChild(r); ui.clash.appendChild(b);
    });
    ui.nav.textContent = '';
    [['nico', person('nico')], ['arjun', person('arjun')], ['qa', 'Questions'], ['reqs', 'Requests'], ['live', 'Before it goes live']].forEach(function (v) { var b = btn(v[1], function () { if (view === v[0]) return; view = v[0]; store('firsthand:view', view); draw(); }, ' '); b.className = ''; b.dataset.v = v[0]; b.setAttribute('aria-pressed', view === v[0]); b.appendChild(el('small')); ui.nav.appendChild(b); });
    ui.body.textContent = ''; ui.body.appendChild(view === 'qa' ? drawQa() : view === 'reqs' ? drawReqs() : view === 'live' ? drawLive() : drawPerson(view)); ui.body.style.minHeight = ''; scrollTo(0, y); state();
  }
  function script(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Couldn’t load ' + src)); }; document.head.appendChild(s); }); }
  async function admin(panel, a) {
    api = a; box = panel; box.textContent = 'Loading…';
    try { if (!window.FirsthandKit) await script(AT + 'kit.js'); if (!window.FIRSTHAND) await script(AT + 'content.js'); } catch (e) { box.textContent = e.message + '. Reload the page.'; return; }
    K = window.FirsthandKit; var d = json(store(K.DRAFT) || 'null'), m = json(store(META) || 'null') || {}, v = store('firsthand:view');
    D = K.tidy(d && d.people ? d : window.FIRSTHAND); M = { base: d ? m.base || {} : {}, dirty: d ? m.dirty || {} : {}, ticks: m.ticks || {} }; R = {}; clash = []; reqs = null; busy = false;
    if (d) { var fresh = K.tidy(window.FIRSTHAND); PARTS.slice().reverse().forEach(function (x) { if (!M.dirty[x] && !M.base[x]) put(x, get(x, fresh)); }); }   // a part nobody touched follows content.js
    if (['nico', 'arjun', 'qa', 'reqs', 'live'].indexOf(v) >= 0) view = v;
    if (!document.getElementById('cl-css')) { var s = el('style', '', CSS); s.id = 'cl-css'; document.head.appendChild(s); }
    box.textContent = ''; var root = el('div', 'cl'), bar = el('div', 'cl-bar'); ui = { say: el('p'), save: btn('Save for both of us', save, 'sm main'), clash: el('div'), nav: el('div', 'cl-nav'), body: el('div') }; ui.say.setAttribute('role', 'status'); ui.say.setAttribute('aria-live', 'polite');
    var pv = el('a', 'sm', 'Preview'); pv.href = AT; pv.target = '_blank'; pv.rel = 'noopener'; pv.style.cssText = 'text-decoration:none;display:inline-flex;align-items:center'; pv.addEventListener('click', function () { store(K.FLAG, '1'); keep(); });
    bar.append(ui.say, pv, ui.save); root.append(bar, ui.clash, ui.nav, ui.body); box.appendChild(root); draw(); await pull(true);
    if (!admin.on) { admin.on = 1; addEventListener('pagehide', function () { if (timer) keep(); }); addEventListener('beforeunload', function (e) { if (busy) e.preventDefault(); }); }
  }
  window.BackRoomCollege = { admin: admin };
})();
