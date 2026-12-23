/*
 * Firsthand's page: draws the two applications, the questions and the request form from content.js (see kit.js for its
 * shape). Everything people typed is put in as text, never as HTML.
 *
 * PREVIEW (FH_PREVIEW in index.html). The page shows this browser's draft (localStorage `firsthand:draft`, written by the
 * admin page's College tab) instead of content.js, updates as the draft changes in another tab, and can fill empty parts
 * with made-up text from sample.js, tagged "Sample". Visitors get content.js only, and empty parts are left out.
 *
 * REQUESTS are saved like a Contact message (contact/index.html): one Firestore document in `feedback` =
 * {uid, ts, game: 'college', kind: 'other', box}, with box = {msg, name, contact, page, c} sealed to the admin public key.
 * msg is the pasted text or the question; c = {type, who, part, school, due, q, ok}. They show on the College tab. The
 * public key is the one in the Back Room's adminkey.js; if that is ever replaced, replace PUB here too. Shares the site's
 * limit of one message a minute and five a day per browser (localStorage `fbk:sent`).
 */
(function () {
  'use strict';
  var K = window.FirsthandKit, PV = !!window.FH_PREVIEW, $ = function (id) { return document.getElementById(id); };
  var C = K.tidy(window.FIRSTHAND), who = 'nico', notesOff = {};

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function store(k, v, s) { try { s = s || localStorage; if (v === undefined) return s.getItem(k); if (v === null) s.removeItem(k); else s.setItem(k, v); } catch (e) { return null; } }
  function sampleTag() { var t = el('span', 'tag', 'Sample'); t.title = 'Made-up text, only in the preview'; return t; }
  function samples() { return PV && store('firsthand:samples') !== '0' && window.FIRSTHAND_SAMPLE; }

  // ================= What to show for one person: their content, with sample text in the gaps if that's on =================
  function shown(w) {
    var p = JSON.parse(JSON.stringify(C.people[w])), s = (samples() || {})[w];
    p.activities = p.activities.filter(function (a) { return a.role || a.org || a.desc; });
    p.honors = p.honors.filter(Boolean);
    p.good = p.good.filter(function (g) { return g.t || g.x; });
    p.s = {};
    if (s) {
      ['line', 'change'].forEach(function (k) { if (!p[k] && s[k]) { p[k] = s[k]; p.s[k] = 1; } });
      if (!p.activities.length) { p.activities = s.activities; p.s.activities = 1; }
      if (!p.good.length) { p.good = s.good; p.s.good = 1; }
      p.essays.forEach(function (e) { var x = s.essays[e.id]; if (!e.text.trim() && x) { Object.keys(x).forEach(function (k) { e[k] = x[k]; }); e.s = 1; } });
    }
    return p;
  }
  function empty(p) { return !p.activities.length && !p.good.length && !p.line && !p.essays.some(function (e) { return e.text.trim(); }); }

  // ================= One application =================
  function facts(p) {
    var rows = [['Applied', p.round], ['To study', p.major], ['From', p.from], ['Result', p.result], ['Numbers', p.numbers]], d = el('dl', 'facts'), n = 0;
    rows.forEach(function (r) {
      if (!r[1] && (!samples() || r[0] === 'Numbers')) return;
      var b = el('div'); b.append(el('dt', '', r[0]), el('dd', r[1] ? '' : 'todo', r[1] || 'To fill in')); d.appendChild(b); n++;
    });
    return n ? d : null;
  }
  function essay(p, w, e) {
    var a = el('article', 'essay'); a.id = w + '-' + e.id;
    var h = el('header'), t = el('div'), h3 = el('h3', '', e.title || 'Essay');
    if (e.s) h3.appendChild(sampleTag());
    t.appendChild(h3); if (e.prompt) t.appendChild(el('p', '', e.prompt)); h.appendChild(t); a.appendChild(h);
    if (!e.text.trim()) { a.appendChild(el('p', 'slot', p.name + ' hasn’t added this one yet. Visitors won’t see an empty spot like this.')); return a; }
    var n = K.words(e.text), m = K.marks(e);
    h.appendChild(el('span', 'len', n + ' words' + (e.limit ? ' of ' + e.limit : '')));
    var sheet = el('div', 'sheet'), paper = el('div', 'paper');
    function note(r) {
      var x = el('aside', 'nt' + (r.note.k === 'fix' ? ' fix' : '')), b = el('b'); x.dataset.n = r.n;
      b.append(el('i', '', r.n), K.kind(r.note.k)); x.appendChild(b);
      if (r.why && r.note.q) x.appendChild(el('q', '', r.note.q));
      x.appendChild(el('span', '', r.note.t)); return x;
    }
    m.ps.forEach(function (q) {
      var para = el('p'), at = 0;
      q.runs.forEach(function (r) {
        para.append(q.text.slice(at, r.at));
        // The number stays on the same line as the last word (and any full stop after it).
        var t2 = q.text.slice(r.at, r.end), cutAt = Math.max(t2.lastIndexOf(' '), t2.length - 24) + 1, dot = (/^[.,;:!?…”’)]{1,3}/.exec(q.text.slice(r.end)) || [''])[0];
        var m1 = el('mark', 'm1', t2.slice(0, cutAt)), m2 = el('mark', '', t2.slice(cutAt)), nw = el('span', 'nw'), b = el('button', 'mk', r.n); b.type = 'button';
        m1.dataset.n = m2.dataset.n = b.dataset.n = r.n; b.setAttribute('aria-label', 'Note ' + r.n + ', ' + K.kind(r.note.k));
        nw.append(m2, dot, b); if (cutAt) para.appendChild(m1); para.appendChild(nw); at = r.end + dot.length;
      });
      para.append(q.text.slice(at)); paper.appendChild(para);
      q.runs.forEach(function (r) { paper.appendChild(note(r)); });
    });
    m.loose.forEach(function (r) { paper.appendChild(note(r)); });
    sheet.appendChild(paper);
    if (m.count) {
      var tg = el('button', 'tog'); tg.type = 'button';
      var set = function (off) { notesOff[a.id] = off; sheet.classList.toggle('off', off); tg.textContent = off ? 'Show the notes' : 'Hide the notes'; place(sheet); };
      tg.addEventListener('click', function () { set(!sheet.classList.contains('off')); });
      h.appendChild(tg); set(!!notesOff[a.id]);
    } else sheet.classList.add('off');
    a.appendChild(sheet);
    var af = el('div', 'after'), any = 0;
    [['What it does well', e.well], ['What I’d change', e.change], ['Try it on yours', e.ask]].forEach(function (x) {
      if (!x[1].trim()) return; any = 1; var d = el('div'); d.append(el('h4', '', x[0]), el('p', '', x[1])); af.appendChild(d);
    });
    if (any) a.appendChild(af);
    return a;
  }
  function block(id, title, s) { var b = el('div', 'block'), h = el('h3', '', title); b.id = id; if (s) h.appendChild(sampleTag()); b.appendChild(h); return b; }
  function panel(w) {
    var p = shown(w), box = el('div', w), jump = el('nav', 'jump'); box.id = 'panel-' + w; box.setAttribute('role', 'tabpanel'); box.setAttribute('aria-labelledby', 'tab-' + w); box.tabIndex = -1;
    jump.setAttribute('aria-label', p.name + '’s application');
    function link(id, t) { var a = el('a', '', t); a.href = '#' + id; jump.appendChild(a); }
    box.appendChild(jump);
    if (empty(p)) { jump.hidden = true; box.appendChild(el('p', 'slot', 'This application isn’t here yet.')); return box; }

    var top = block(w + '-glance', 'At a glance'), f = facts(p); link(w + '-glance', 'At a glance');
    if (f) top.appendChild(f);
    if (p.line) { var l = el('p', 'line', p.line), ln = el('p', 'line-n', 'The one line a reader should remember '); if (p.s.line) ln.appendChild(sampleTag()); top.append(l, ln); }
    if (f || p.line) box.appendChild(top); else jump.lastChild.remove();

    if (p.activities.length) {
      var ab = block(w + '-activities', 'Activities', p.s.activities), ul = el('ul', 'acts-l'); link(w + '-activities', 'Activities');
      p.activities.forEach(function (a) {
        var li = el('li'), d = el('div'), hd = el('div'); hd.appendChild(el('b', '', a.role || a.org)); if (a.role && a.org) hd.appendChild(el('span', 'o', ', ' + a.org)); d.appendChild(hd);
        if (a.desc) d.appendChild(el('p', '', a.desc)); if (a.time) d.appendChild(el('div', 't', a.time)); li.appendChild(d);
        if (a.why) li.appendChild(el('p', 'y', a.why)); ul.appendChild(li);
      });
      ab.appendChild(ul); box.appendChild(ab);
    }
    if (p.honors.length) {
      var hb = block(w + '-honors', 'Honors'), hl = el('ul', 'hon'); link(w + '-honors', 'Honors');
      p.honors.forEach(function (h) { hl.appendChild(el('li', '', h)); }); hb.appendChild(hl); box.appendChild(hb);
    }
    p.essays.forEach(function (e) { if (!e.text.trim() && !samples()) return; link(w + '-' + e.id, e.title || 'Essay'); box.appendChild(essay(p, w, e)); });
    if (p.good.length) {
      var gb = block(w + '-good', 'What this application does well', p.s.good), ol = el('ol', 'good'); link(w + '-good', 'What it does well');
      p.good.forEach(function (g) {
        var li = el('li'), d = el('div'); li.appendChild(el('h4', '', g.t)); d.appendChild(el('p', '', g.x));
        var es = p.essays.filter(function (e) { return e.id === g.ev && e.text.trim(); })[0], to = g.ev === 'activities' && p.activities.length ? [w + '-activities', 'the activities list'] : es ? [w + '-' + es.id, es.title] : null;
        if (to) { var ev = el('p', 'ev', 'See it in '), a = el('a', '', to[1]); a.href = '#' + to[0]; ev.appendChild(a); d.appendChild(ev); }
        if (g.ask) { var t = el('p', 'try'); t.append(el('b', '', 'Try it on yours'), g.ask); d.appendChild(t); }
        li.appendChild(d); ol.appendChild(li);
      });
      gb.appendChild(ol); box.appendChild(gb);
    }
    if (p.change) { var cb = block(w + '-change', 'What I’d do differently', p.s.change); link(w + '-change', 'What I’d do differently'); var cp = el('p', '', p.change); cp.style.cssText = 'margin:0;max-width:62ch;white-space:pre-line'; cb.appendChild(cp); box.appendChild(cb); }
    return box;
  }

  // On a wide screen each note sits level with the words it's about, pushed down only when the one above is in the way.
  var wide = matchMedia('(min-width:1000px)');
  function place(sheet) {
    var ns = [].slice.call(sheet.querySelectorAll('.nt'));
    if (!wide.matches || sheet.classList.contains('off') || !sheet.offsetParent) { ns.forEach(function (n) { n.style.top = ''; }); sheet.style.minHeight = ''; return; }
    var top = sheet.getBoundingClientRect().top, y = 0, at = ns.map(function (n) { var m = sheet.querySelector('mark[data-n="' + n.dataset.n + '"]'); return m ? m.getClientRects()[0].top - top : null; }), hs = ns.map(function (n) { return n.offsetHeight; });
    ns.forEach(function (n, i) { var t = Math.max(at[i] == null ? y : at[i] - 2, y); n.style.top = t + 'px'; y = t + hs[i] + 18; });
    sheet.style.minHeight = ns.length ? (y - 18) + 'px' : '';
  }
  function placeAll() { [].forEach.call(document.querySelectorAll('.sheet'), place); }
  function light(sheet, n) { [].forEach.call(sheet.querySelectorAll('mark,.nt'), function (x) { x.classList.toggle('on', !!n && x.dataset.n === n); }); }

  // ================= Drawing it all =================
  function draw() {
    var pick = $('pick'), panels = $('panels'), had = document.activeElement && document.activeElement.id; pick.textContent = ''; panels.textContent = '';
    K.WHO.forEach(function (w) {
      var p = C.people[w], b = el('button', w); b.type = 'button'; b.id = 'tab-' + w; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'panel-' + w);
      b.append(el('span', 'w', p.name + '’s application'), el('b', '', p.full || p.school)); var s = [p.round, p.major].filter(Boolean).join(', '); if (s) b.appendChild(el('small', '', s));
      b.addEventListener('click', function () { open(w); }); pick.appendChild(b); panels.appendChild(panel(w));
    });
    open(who, true); if (/^tab-/.test(had || '')) $(had).focus({ preventScroll: true });
    drawQa(); drawWho(); if (PV) bar();
  }
  function open(w, quiet) {
    who = w;
    K.WHO.forEach(function (x) { var on = x === w, b = $('tab-' + x); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('panel-' + x).hidden = !on; });
    placeAll(); spy(); if (!quiet) store('firsthand:who', w);
  }
  $('pick').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); var n = K.WHO.length, w = K.WHO[(K.WHO.indexOf(who) + (e.key === 'ArrowRight' ? 1 : n - 1)) % n]; open(w); $('tab-' + w).focus();
  });
  $('panels').addEventListener('click', function (e) { var b = e.target.closest('mark,.mk'); if (!b) return; var s = b.closest('.sheet'), on = s._pin === b.dataset.n; s._pin = on ? '' : b.dataset.n; light(s, s._pin); });
  $('panels').addEventListener('pointerover', function (e) { if (e.pointerType !== 'mouse') return; var s = e.target.closest('.sheet'), x = e.target.closest('mark,.mk,.nt'); if (s) light(s, x ? x.dataset.n : s._pin); });
  $('panels').addEventListener('pointerout', function (e) { var s = e.target.closest('.sheet'); if (s && e.pointerType === 'mouse' && !s.contains(e.relatedTarget)) light(s, s._pin); });

  // The row of links under the two cards marks the part you're reading.
  var tick = 0;
  function spy() {
    tick = 0;
    var pn = $('panel-' + who), nav = pn && pn.querySelector('.jump'); if (!nav || nav.hidden) return;
    var cur = null, ls = [].slice.call(nav.children);
    ls.forEach(function (a) { var t = $(a.hash.slice(1)); if (t && t.getBoundingClientRect().top < innerHeight * .35) cur = a; });
    ls.forEach(function (a) {
      if (a === cur) { if (a.hasAttribute('aria-current')) return; a.setAttribute('aria-current', 'true'); nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: 'auto' }); }
      else a.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(spy); }, { passive: true });
  addEventListener('resize', placeAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeAll);
  // A link straight to a part (…/#arjun-voice) opens the right application first.
  function toHash() { var h = location.hash.slice(1), w = h.split('-')[0]; if (K.WHO.indexOf(w) < 0) return; if (w !== who) open(w, true); var t = $(h === w ? 'panel-' + w : h); if (t) t.scrollIntoView(); }
  addEventListener('hashchange', toHash);

  // ================= Questions =================
  function drawQa() {
    var box = $('qa'), was = {}; [].forEach.call(box.querySelectorAll('details[open]'), function (d) { was[d.dataset.id] = 1; }); box.textContent = '';
    K.TOPICS.forEach(function (t) {
      var l = C.qa.filter(function (q) { return q.topic === t[0] && q.q && (q.basics || q.nico || q.arjun || PV); }); if (!l.length) return;
      var g = el('div', 'qg'); g.appendChild(el('h3', '', t[1]));
      l.forEach(function (q) {
        var d = el('details', 'q'), n = el('div', 'in'); d.dataset.id = q.id; d.open = !!was[q.id]; d.appendChild(el('summary', '', q.q));
        if (q.basics) {
          var b = el('div'); b.append(el('h4', '', 'The basics'), el('p', '', q.basics));
          if (q.link) { var lk = el('p', 'lk'), a = el('a', '', 'Check it at ' + q.link.split('/')[2].replace(/^www\./, '')); a.href = q.link; a.rel = 'noopener'; lk.appendChild(a); b.appendChild(lk); }
          n.appendChild(b);
        }
        K.WHO.forEach(function (w) {
          if (!q[w] && !samples()) return;
          var x = el('div', w); x.append(el('h4', '', C.people[w].name), el('p', q[w] ? '' : 'none', q[w] || 'Not answered yet.')); n.appendChild(x);
        });
        d.appendChild(n); g.appendChild(d);
      });
      box.appendChild(g);
    });
    $('questions').hidden = !box.children.length;
  }

  // ================= Preview =================
  function draft() { var d = null; try { d = JSON.parse(store(K.DRAFT) || 'null'); } catch (e) {} return d && d.people ? d : null; }
  function bar() { $('pvbar').hidden = false; $('pvs').checked = !!samples(); var d = draft(); $('pvmsg').textContent = ''; $('pvmsg').append(el('b', '', 'Private preview. '), d ? 'Showing the draft from the admin page in this browser. It updates as you type there.' : 'Nothing is filled in yet. Add your applications on the admin page’s College tab.', samples() ? ' Anything tagged Sample is made up.' : ' This is what visitors would see.'); }
  function load() { C = K.tidy((PV && draft()) || window.FIRSTHAND); }
  function begin() {
    var w = store('firsthand:who'); if (K.WHO.indexOf(w) >= 0) who = w;
    load(); draw(); toHash();
    if (!PV) return;
    $('pvs').addEventListener('change', function () { store('firsthand:samples', this.checked ? null : '0'); draw(); });
    addEventListener('storage', function (e) { if (e.key === K.DRAFT || e.key === null) { load(); draw(); } });
  }

  // ================= The form =================
  var CFG = { apiKey: 'AIzaSyDZD_Ku8cixteXfwkDYzGv3GKiZFF8sRSM', authDomain: 'rumblekarts.firebaseapp.com', projectId: 'rumblekarts' };
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/', DOCS = 'projects/' + CFG.projectId + '/databases/(default)/documents';
  var PUB = { kty: 'EC', crv: 'P-256', x: 'VAh7CmKunTDc5_xPpYpUpu2WfRfkUsere2siGp1zLUI', y: 'xaKoujQa7Ta8M74miPSUEnH3zh3_nEiGdA-VKgCKZDc' };
  var GAP = 60e3, PER_DAY = 5, TEXT = 6000, ROOM = 8800;   // ROOM: bytes that still fit the rules' 12,000 characters once sealed
  var form = $('ak'), F = form.elements, msg = $('ak-msg'), send = $('ak-send'), FINE = msg.textContent, KEEP = 'firsthand:ask';
  var DRAFTED = ['part', 'due', 'school', 'text', 'q', 'name', 'contact'], memSent = [];

  function say(t, err) { msg.textContent = t || FINE; msg.classList.toggle('err', !!err); }
  function type() { return F.type.value === 'question' ? 'question' : 'help'; }
  function drawWho() {
    var box = $('ak-who'), cur = (box.querySelector(':checked') || {}).value || 'either'; box.textContent = '';
    [['either', 'Either of you']].concat(K.WHO.map(function (w) { return [w, C.people[w].name]; })).forEach(function (o) { var l = el('label'), i = el('input'); i.type = 'radio'; i.name = 'who'; i.value = o[0]; i.checked = o[0] === cur; l.append(i, o[1]); box.appendChild(l); });
  }
  function mode() {
    var t = type(); [].forEach.call(form.querySelectorAll('[data-for]'), function (x) { x.hidden = x.dataset.for !== t; });
    $('ak-ql').textContent = t === 'help' ? 'What would you like to know about it?' : 'What’s your question?';
    F.q.placeholder = t === 'help' ? 'Does the ending work? Is it clear why I care?' : ''; $('ak-eo').textContent = t === 'help' ? '(so we can write back)' : '(if you want an answer by email)';
  }
  function count() { var n = F.text.value.length; $('ak-cnt').textContent = n ? K.words(F.text.value) + ' words' + (n > TEXT - 500 ? ', ' + (TEXT - n) + ' characters left' : '') : ''; }
  // What's being written is kept for this tab only (it may be a shared computer), and cleared once sent.
  function keep() { var o = { type: type() }; DRAFTED.forEach(function (k) { o[k] = F[k].value; }); store(KEEP, JSON.stringify(o), sessionStorage); }
  function restore() { var o = null; try { o = JSON.parse(store(KEEP, undefined, sessionStorage) || 'null'); } catch (e) {} if (!o) return; DRAFTED.forEach(function (k) { if (typeof o[k] === 'string') F[k].value = o[k]; }); if (o.type === 'question') F.type.value = 'question'; }
  form.addEventListener('input', function () { count(); keep(); if (msg.classList.contains('err')) say(''); });
  form.addEventListener('change', function (e) { if (e.target.name === 'type') { mode(); keep(); } });

  function sentTimes() { var t = Date.now(), a; try { a = JSON.parse(store('fbk:sent') || '[]'); } catch (e) { a = []; } if (!Array.isArray(a)) a = []; a = a.concat(memSent).map(Number).filter(function (x) { return x > t - 864e5 && x <= t + 6e4; }); return a.filter(function (x, i) { return a.indexOf(x) === i; }).sort(function (x, y) { return x - y; }); }
  function noteSent() { var a = sentTimes(); a.push(Date.now()); memSent = a.slice(-PER_DAY); store('fbk:sent', JSON.stringify(memSent)); }
  function cut(s, n) { s = String(s || '').replace(/\r\n?/g, '\n').trim(); if (s.length > n) { s = s.slice(0, n); if (/[\ud800-\udbff]$/.test(s)) s = s.slice(0, -1); } return s.trim(); }
  function fail(code) { var e = new Error(code); e.code = code; return e; }
  function timeout(p, ms) { return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(fail('net')); }, ms); })]); }
  function script(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(fail('net')); }; document.head.appendChild(s); }); }
  var booting = null;
  function user() {
    if (booting) return booting;
    booting = (async function () {
      if (window.SiteAccount && SiteAccount.boot) { try { await timeout(SiteAccount.boot(), 12000); } catch (e) {} }
      if (!window.firebase) await script(SDK + 'firebase-app-compat.js');
      if (!firebase.auth) await script(SDK + 'firebase-auth-compat.js');
      var app = firebase.apps.filter(function (a) { return a.options.apiKey === CFG.apiKey; })[0] || firebase.initializeApp(CFG, firebase.apps.length ? 'firsthand' : undefined), auth = app.auth();
      await timeout(new Promise(function (r) { var s = auth.onAuthStateChanged(function () { s(); r(); }); }), 25000);
      if (auth.currentUser) return auth.currentUser;
      try { return (await timeout(auth.signInAnonymously(), 25000)).user; } catch (e) { throw fail(/too-many|quota/.test(e && e.code || '') ? 'busy' : 'net'); }
    })();
    booting.catch(function () { booting = null; });
    return booting;
  }
  function b64(buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }
  async function seal(bytes) {
    var pub = await crypto.subtle.importKey('jwk', { kty: PUB.kty, crv: PUB.crv, x: PUB.x, y: PUB.y, ext: true }, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    var eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey({ name: 'ECDH', public: pub }, eph.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    var iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, bytes);
    return '1.' + b64(await crypto.subtle.exportKey('raw', eph.publicKey)) + '.' + b64(iv) + '.' + b64(ct);
  }
  function rid() { var a = new Uint8Array(20), c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', s = ''; crypto.getRandomValues(a); for (var i = 0; i < a.length; i++) s += c[a[i] % c.length]; return s; }
  async function submit(bytes) {
    var box = await seal(bytes), u = await user(), token = await timeout(u.getIdToken(), 12000), ctl = window.AbortController ? new AbortController() : null, r;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
    try {
      r = await fetch('https://firestore.googleapis.com/v1/' + DOCS + ':commit', {
        method: 'POST', signal: ctl && ctl.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ writes: [{ update: { name: DOCS + '/feedback/' + rid(), fields: { game: { stringValue: 'college' }, kind: { stringValue: 'other' }, box: { stringValue: box }, uid: { stringValue: u.uid } } }, updateTransforms: [{ fieldPath: 'ts', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }] })
      });
    } catch (e) { throw fail('net'); } finally { clearTimeout(timer); }
    if (!r.ok) throw fail(r.status === 403 ? 'denied' : r.status === 429 ? 'busy' : 'net');
  }
  function stop(t, f) { say(t, true); if (f) f.focus(); }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (send.disabled) return;
    var help = type() === 'help', text = help ? cut(F.text.value, TEXT) : '', q = cut(F.q.value, 600), mail = cut(F.contact.value, 80);
    if (F.website.value) { finish(false); return; }   // filled in by a bot: pretend it went
    if (help && !text) return stop('Paste what you’d like us to read.', F.text);
    if (!help && !q) return stop('Write your question first.', F.q);
    if (help && !mail) return stop('Add an email address, or we can’t write back.', F.contact);
    if (!help && !mail && !F.ok.checked) return stop('Leave an email address, or tick the box so we can answer on this page. Otherwise there’s no way to reach you.', F.contact);
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return stop('That email address doesn’t look right.', F.contact);
    var t = sentTimes(), now = Date.now();
    if (t.length >= PER_DAY) return stop('That’s ' + PER_DAY + ' messages from this browser today. Please send the rest tomorrow.');
    if (t.length && now - t[t.length - 1] < GAP) return stop('You just sent one. Wait ' + Math.ceil((GAP - (now - t[t.length - 1])) / 1000) + ' seconds and try again.');
    var c = { type: type(), who: F.who.value || 'either', ok: !help && F.ok.checked };
    if (help) { c.part = F.part.value; c.school = cut(F.school.value, 160); c.due = /^\d{4}-\d\d-\d\d$/.test(F.due.value) ? F.due.value : ''; c.q = q; }
    var bytes = new TextEncoder().encode(JSON.stringify({ msg: help ? text : q, name: cut(F.name.value, 40), contact: mail, page: String(location.pathname).slice(0, 200), c: c }));
    if (bytes.length > ROOM) return stop('That’s too long to send in one go. Cut about ' + Math.ceil(100 * (bytes.length - ROOM) / bytes.length + 1) + '% of it, or send it in two parts.', F.text);
    send.disabled = true; send.textContent = 'Sending…'; say('');
    submit(bytes).then(function () { noteSent(); finish(!!mail); }, function (err) {
      var k = (err && err.code) || '';
      say(k === 'denied' ? 'It couldn’t be saved right now, so nothing was sent. Your message is still here; please try again later.' : k === 'busy' ? 'Too many people are signing in right now. Wait a minute and try again.' : 'Couldn’t send it. Check your connection and try again.', true);
    }).then(function () { send.disabled = false; send.textContent = 'Send it'; });
  });
  function finish(mail) {
    var t = type(); store(KEEP, null, sessionStorage); form.reset(); F.type.value = t; mode(); count(); say('');
    $('ak-dmsg').textContent = mail ? 'We’ll write back to the email address you left.' : 'You didn’t leave an email address, so look for the answer here, under Common questions.';
    form.hidden = true; $('ak-done').hidden = false; $('ak-done').focus();
  }
  $('ak-again').addEventListener('click', function () { $('ak-done').hidden = true; form.hidden = false; (type() === 'help' ? F.text : F.q).focus(); });
  if (!(window.crypto && crypto.subtle)) { send.disabled = true; say('This browser can’t send messages from this page. Please try a newer one.', true); }
  drawWho(); restore(); mode(); count();

  if (PV) script('sample.js').then(begin, begin); else begin();
})();
