/*
 * Your school (Back Room): a small section where each player picks the school they go to.
 *
 * Loaded with one <script defer> line on the Back Room page, by the home page's reveal() and by the phone page
 * (m/index.html). It fills in every empty element with `data-school` (the Back Room page has one at the end of its
 * <header>, so the home page's reveal(), which copies that header, gets it too; the phone page has one right under
 * its header). Nothing is moved by layout.js, because it isn't one of its blocks.
 *
 * The schools: SCHOOLS below (Avenues, New York, St. Andrew's Scots School, Olivos, Buenos Aires, and others), added by hand,
 * plus about 30,000 universities and colleges worldwide from the Research Organization Registry (ROR, CC0), in
 * schools/universities.txt (rebuilt by schools/build.py; see README). That file (about 0.9 MB on the wire) is fetched
 * only when someone starts using the search (focus or typing in the box, or the pencil), never on page load; if it
 * fails to load the hand-added schools and Add my school still work. Only rows with `suggest: true` (Avenues) show
 * before a search; every other school is found by searching, and Add my school asks us to add one that isn't there.
 * Add a hand school by adding a row: { id: short lowercase id that never changes, name, place, alt: [other names] }
 * (plus ror: its ROR id if it's also in the university list, so it shows once).
 *
 * Search (find() below): names, other names (acronyms like MIT or UCLA, names in other languages, old names) and the
 * city, accents and punctuation ignored, "of", "the", "de"... skipped. Every word typed has to match a word of the
 * school: exactly, as the start of a word ("u of chic"), or, for words of 4 letters or more, with a typo or two
 * ("havard", "oxfrod", "univercity"). Exact and start-of-name matches rank first, then the rest by how close they
 * are, with a small lift for big, well-linked universities and ones in the player's own country. At most 8 results;
 * when none match exactly, "Did you mean ...?" names the closest.
 *
 * Storage: localStorage `school:v1` = the chosen school's id: a hand school's id ('avenues', 'standrews'), 'ror-'
 * plus the university's ROR id ('ror-042nb2s44'; ROR ids never change), or 'other' for Not listed; no key means
 * nothing chosen yet. `school:row` = {id, n: name, c: city, k: country code} of a chosen university, so the folded
 * line can show it without fetching the list (if it's missing, e.g. a new device, the list is fetched once the page
 * has loaded, only for that player). account-nudge.js keeps both in a signed-in Google account's save (its KEYS
 * whitelist), so they follow the player to their other devices on the next load there. A school picked since the School
 * board began also goes online, in the player's own node; one picked before that stays here until the player presses
 * "Show my school" on the board (see "The School board" below).
 *
 * For other scripts: window.BackRoomSchool = { list (the hand-added rows), get() (the chosen school's row
 * {id, name, place}, the Not listed row, or null), set(id), find(q) (a Promise of up to 8 rows) }, and a
 * `backroom:school` event on `document` ({ id }) after a change in this tab or another one.
 */
(function () {
  'use strict';
  if (window.BackRoomSchool) { fill(); return; }

  // Spanish (lang.js): this script's words, and T() for the line built here.
  var T = function (s, v) { return window.BackRoomLang ? BackRoomLang.t(s, v) : String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }); };
  (function es(n) {
    if (!window.BackRoomLang) { if (n < 100) setTimeout(function () { es(n + 1); }, 100); return; }
    BackRoomLang.add({
      'Your school': 'Tu escuela', 'Pick where you go. More schools are coming soon.': 'Elige a cuál vas. Pronto habrá más escuelas.',
      'Not listed': 'No está', 'My school isn’t here yet': 'Mi escuela todavía no está',
      'Not listed yet. More schools are coming soon.': 'Todavía no está en la lista. Pronto habrá más escuelas.',
      'Search for your school': 'Busca tu escuela', 'Pick your school, or search for it.': 'Elige tu escuela o búscala.', 'Search schools': 'Buscar escuelas',
      'Add my school': 'Agregar mi escuela', 'Ask us to add it': 'Pídenos que la agreguemos',
      'No school matches “{q}”.': 'Ninguna escuela coincide con “{q}”.',
      'Add your school': 'Agrega tu escuela',
      'Tell us the school and roughly where it is. We add schools by hand, so it can take a few days.': 'Dinos la escuela y más o menos dónde está. Agregamos las escuelas a mano, así que puede tardar unos días.',
      'School name': 'Nombre de la escuela', 'City or town': 'Ciudad o pueblo', 'Country': 'País',
      'e.g. St. Andrew’s Scots School': 'p. ej. St. Andrew’s Scots School', 'e.g. Olivos, Buenos Aires': 'p. ej. Olivos, Buenos Aires', 'e.g. Argentina': 'p. ej. Argentina',
      'Just the general area. Don’t put your own name or address.': 'Solo la zona en general. No pongas tu nombre ni tu dirección.',
      'Send request': 'Enviar pedido', 'Cancel': 'Cancelar', 'Sending…': 'Enviando…',
      'Write the school’s name (at least 3 letters).': 'Escribe el nombre de la escuela (al menos 3 letras).',
      'Say roughly where it is: a city or town and a country.': 'Di más o menos dónde está: una ciudad o pueblo y un país.',
      'You asked us to add {s} ({p}). We’ll add it soon.': 'Nos pediste agregar {s} ({p}). La vamos a agregar pronto.',
      'Thanks! We’ll add {s} soon.': '¡Gracias! Vamos a agregar {s} pronto.',
      'You’ve sent a lot of notes today. Try again tomorrow.': 'Hoy mandaste muchas notas. Inténtalo mañana.',
      'Requests aren’t switched on yet, so nothing was sent.': 'Los pedidos todavía no están activados, así que no se envió nada.',
      'Couldn’t send it. Check your connection and try again.': 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.',
      'Use the suggestion box at the top of the page to ask for it.': 'Usa el buzón de sugerencias arriba de la página para pedirla.',
      'Change school': 'Cambiar escuela', 'Change your school': 'Cambia tu escuela', 'Done': 'Listo',
      'Search for your school or university': 'Busca tu escuela o universidad', 'Search schools and universities': 'Buscar escuelas y universidades',
      'Loading every university…': 'Cargando todas las universidades…',
      'Couldn’t load the list of universities. Check your connection, or add your school.': 'No se pudo cargar la lista de universidades. Revisa tu conexión o agrega tu escuela.',
      'Pick your school, or search for it. Your miles count for it on the School board, and other players can see your pick.': 'Elige tu escuela o búscala. Tus millas suman para ella en la tabla de escuelas, y los demás jugadores pueden ver tu elección.',
      'You go to {s}. Other players can see the school you pick.': 'Vas a {s}. Los demás jugadores pueden ver la escuela que eliges.',
      'You go to {s}. Only you can see that, until you pick another school or press Show my school on the School board.': 'Vas a {s}. Solo tú lo ves, hasta que elijas otra escuela o pulses Mostrar mi escuela en la tabla de escuelas.',
      'You picked {s} before this board began, so only you can see it. Show it here and your miles count for it, and other players can see that you go there.': 'Elegiste {s} antes de que existiera esta tabla, así que solo tú lo ves. Si la muestras aquí, tus millas suman para ella y los demás jugadores pueden ver que vas allí.',
      'Show my school': 'Mostrar mi escuela', 'Couldn’t show your school. Check your connection and try again.': 'No se pudo mostrar tu escuela. Revisa tu conexión e inténtalo de nuevo.',
      'School Miles': 'Millas de escuelas', 'Sort: Total': 'Orden: Total', 'Sort: Average': 'Orden: Promedio', 'Yours': 'La tuya',
      'School Miles this week: the miles every player at a school has flown from play time since Monday, added up.': 'Millas de escuelas esta semana: las millas que voló cada jugador de una escuela por tiempo de juego desde el lunes, sumadas.',
      'School Miles all time: every player’s all-time miles (the number behind their tier badge), added up by school.': 'Millas de escuelas histórico: las millas históricas de cada jugador (el número detrás de su nivel), sumadas por escuela.',
      'Average = Total ÷ players.': 'Promedio = Total ÷ jugadores.',
      'Pick your school in Your school at the top of the page to count for it. Other players can see which school you picked.': 'Elige tu escuela en Tu escuela, arriba de la página, para sumar para ella. Los demás jugadores pueden ver qué escuela elegiste.',
      'Loading the schools…': 'Cargando las escuelas…', 'No school has flown any miles this week yet.': 'Ninguna escuela voló millas esta semana todavía.', 'No school has any miles yet.': 'Ninguna escuela tiene millas todavía.',
      'Couldn’t load the schools. Check your connection and press Refresh.': 'No se pudieron cargar las escuelas. Revisa tu conexión y pulsa Actualizar.',
      'Did you mean {s}?': '¿Quisiste decir {s}?', 'also {s}': 'también {s}', 'Your university': 'Tu universidad'
    });
    drawAll();
  })(0);

  var KEY = 'school:v1', ROWKEY = 'school:row';
  var SCHOOLS = [
    { id: 'avenues', name: 'Avenues', place: 'New York', suggest: true,   // suggest: shown before any search
      alt: ['Avenues The World School', 'Avenues New York'] },
    { id: 'standrews', name: 'St. Andrew’s Scots School', place: 'Buenos Aires',
      alt: ['Saint Andrew’s Scots School', 'St Andrews Scots School', 'SASS', 'Scots School Olivos'] },
    { id: 'aiglon', name: 'Aiglon College', place: 'Villars, Switzerland',
      alt: ['Aiglon', 'Aiglon College Switzerland', 'Chesieres Villars'] },
    { id: 'ps87', name: 'P.S. 87 William T. Sherman', place: 'New York',
      alt: ['PS 87', 'PS87', 'P S 87', 'Public School 87', 'William T Sherman School', 'William Sherman School'] },
    // ror: the same school's id in schools/universities.txt, so that row is left out of searches and anyone who
    // already picked it there gets this row.
    { id: 'stonybrook', name: 'The Stony Brook School', place: 'Stony Brook, New York', ror: '003wx9n05',
      alt: ['Stony Brook School', 'Stony Brook', 'SBS', 'Stony Brook Long Island'] }
  ];
  var OTHER = { id: 'other', name: 'Not listed', place: 'My school isn’t here yet' };
  // The university list, next to this script (it's loaded from three different pages).
  var SRC = (function () { try { return new URL('schools/universities.txt', (document.currentScript && document.currentScript.src) || location.href).href; } catch (e) { return '/e63334287a3deaa3/schools/universities.txt'; } })();

  function store(v) {
    try { if (v === undefined) return localStorage.getItem(KEY) || ''; if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); }
    catch (e) {}
    return '';
  }
  // The chosen university's name and place, so the folded line shows it before (or without) the list.
  function rowCache(v) {
    try {
      if (v === undefined) { var r = JSON.parse(localStorage.getItem(ROWKEY) || 'null'); return r && typeof r.id === 'string' && typeof r.n === 'string' ? r : null; }
      if (v) localStorage.setItem(ROWKEY, JSON.stringify(v)); else localStorage.removeItem(ROWKEY);
    } catch (e) {}
    return null;
  }
  var dn = {};
  function country(cc) {
    if (!cc) return '';
    var l = window.BackRoomLang ? BackRoomLang.locale() : 'en-US';
    try { dn[l] = dn[l] || new Intl.DisplayNames([l], { type: 'region' }); return dn[l].of(cc) || cc; } catch (e) { return cc; }
  }
  function uniRow(id, n, c, k) { return { id: id, name: n, city: c, cc: k, get place() { return [c, country(k)].filter(Boolean).join(', '); } }; }
  function row(id) {
    if (!id) return null;
    if (id === OTHER.id) return OTHER;
    for (var i = 0; i < SCHOOLS.length; i++) if (SCHOOLS[i].id === id || (SCHOOLS[i].ror && 'ror-' + SCHOOLS[i].ror === id)) return SCHOOLS[i];
    if (id.indexOf('ror-') !== 0) return null;
    var x = U && U.byId[id];
    if (x != null) return uniRow(id, U.name[x], U.city[x], U.cc[x]);
    var r = rowCache();
    if (r && r.id === id) return uniRow(id, r.n, r.c, r.k);
    later();   // a university chosen on another device: fetch the list once the page has loaded to show its name
    return { id: id, name: T('Your university'), place: '' };
  }
  var lateSet = false;
  function later() {
    if (lateSet || U) return; lateSet = true;
    function go() { setTimeout(function () { load().then(function () { if (U) { var c = current(); if (c && c.city != null) rowCache({ id: c.id, n: c.name, c: c.city, k: c.cc }); drawAll(); } }); }, 1500); }
    if (document.readyState === 'complete') go(); else addEventListener('load', go);
  }
  function current() { return row(store()); }
  // A school the player asked us to add: localStorage `school:req` = {n: name, p: 'City, Country', t: when}.
  var REQ = 'school:req';
  function req(v) {
    try {
      if (v === undefined) { var r = JSON.parse(localStorage.getItem(REQ) || 'null'); return r && typeof r.n === 'string' ? r : null; }
      if (v) localStorage.setItem(REQ, JSON.stringify(v)); else localStorage.removeItem(REQ);
    } catch (e) {}
    return null;
  }
  function norm(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function clean(x, max) { return String(x || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }

  // ---------------- The search ----------------
  // Words skipped in names and searches ("University of Chicago" is found by "u chicago"), and short forms.
  var STOP = {}; 'of the de del la le les el los las at and for y e et di da do du des der die das und in en a an'.split(' ').forEach(function (w) { STOP[w] = 1; });
  var SHORT = { st: 'saint', mt: 'mount', ft: 'fort', univ: 'university', uni: 'university' };
  var REGION = (function () { var l = [].concat(navigator.languages || [], navigator.language || []); for (var i = 0; i < l.length; i++) { var m = /-([A-Z]{2})$/i.exec(l[i]); if (m) return m[1].toUpperCase(); } return ''; })();
  function words(x) { return norm(x).split(' ').filter(function (w) { return w && !STOP[w]; }); }

  // An index over a list of rows: every name's words, in a dictionary sorted for prefix lookups, each word with the
  // rows that have it (postings), and each row's names as word numbers (to rank names that match in order).
  function index(recs) {
    var dict = new Map(), list = [], post = [], keys = [];
    function wid(w) { var k = dict.get(w); if (k === undefined) { k = list.length; dict.set(w, k); list.push(w); post.push([]); } return k; }
    for (var r = 0; r < recs.length; r++) {
      var names = recs[r].names, mine = [], ks = [];
      for (var j = 0; j < names.length; j++) {
        var ws = words(names[j]), ids = [];
        for (var m = 0; m < ws.length; m++) { var k = wid(ws[m]); ids.push(k); if (mine.indexOf(k) < 0) { mine.push(k); post[k].push(r); } }
        if (ids.length) ks.push(ids);
      }
      // the city counts too ("stanford", "buenos aires"), but only for finding, not as a name
      words(recs[r].city).forEach(function (w) { var k = wid(w); if (mine.indexOf(k) < 0) { mine.push(k); post[k].push(r); } });
      keys.push(ks);
    }
    var sorted = list.map(function (w, k) { return k; }).sort(function (a, b) { return list[a] < list[b] ? -1 : list[a] > list[b] ? 1 : 0; });
    var byLen = [];
    for (var k = 0; k < list.length; k++) { var L = Math.min(list[k].length, 40); (byLen[L] = byLen[L] || []).push(k); }
    return { recs: recs, dict: dict, list: list, post: post, keys: keys, sorted: sorted, byLen: byLen };
  }
  // Edit distance (with swapped neighbours counting as one), giving up past `max`.
  function dist(a, b, max) {
    var n = a.length, m = b.length;
    if (Math.abs(n - m) > max) return max + 1;
    var p2 = [], p = [], c = [];
    for (var j = 0; j <= m; j++) p[j] = j;
    for (var i = 1; i <= n; i++) {
      c = [i]; var lo = i;
      for (j = 1; j <= m; j++) {
        var v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        c[j] = v; if (v < lo) lo = v;
      }
      if (lo > max) return max + 1;
      p2 = p; p = c;
    }
    return p[m];
  }
  // The dictionary words a typed word can stand for, each with how good a match it is (1 exact ... 0.4 two typos).
  function cands(I, t, last) {
    var out = new Map(), list = I.list, k;
    function put(w, q) { var o = out.get(w); if (o === undefined || q > o) out.set(w, q); }
    if ((k = I.dict.get(t)) !== undefined) put(k, 1);
    if (SHORT[t] && (k = I.dict.get(SHORT[t])) !== undefined) put(k, 0.95);
    // words starting with it (binary search in the sorted dictionary)
    var lo = 0, hi = I.sorted.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (list[I.sorted[mid]] < t) lo = mid + 1; else hi = mid; }
    for (var i = lo, n = 0; i < I.sorted.length && n < 4000; i++, n++) { var w = I.sorted[i]; if (list[w].lastIndexOf(t, 0) !== 0) break; if (list[w] !== t) put(w, last ? 0.85 : 0.75); }
    // typos: one in a word of 4-5 letters, two from 6
    if (t.length >= 4) {
      var max = t.length >= 6 ? 2 : 1, L = t.length;
      for (var len = L - max; len <= L + max; len++) {
        var b = I.byLen[len]; if (!b) continue;
        for (i = 0; i < b.length; i++) { var d = dist(t, list[b[i]], max); if (d && d <= max) put(b[i], d === 1 ? 0.6 : 0.4); }
      }
      // the last word may still be being typed: a typo in the start of a longer word ("univercit")
      if (last && L >= 5) {
        for (len = L + max + 1; len < I.byLen.length; len++) {
          b = I.byLen[len]; if (!b) continue;
          for (i = 0; i < b.length; i++) { d = dist(t, list[b[i]].slice(0, L), max); if (d && d <= max) put(b[i], d === 1 ? 0.5 : 0.35); }
        }
      }
    }
    return out;
  }
  // Up to `cap` rows for a search, best first, and whether any matched without a typo.
  function search(I, q, cap) {
    var toks = words(q);
    if (!toks.length) return { rows: [], exact: false };
    var N = I.recs.length, T = toks.length, sum = new Float32Array(N), cnt = new Uint8Array(N), clean = new Uint8Array(N);
    var best = new Float32Array(N), seen = [], all = [], cs = [];
    for (var j = 0; j < T; j++) {
      var c = cands(I, toks[j], j === T - 1); cs.push(c); seen.length = 0;
      c.forEach(function (q, w) {
        var p = I.post[w];
        for (var i = 0; i < p.length; i++) { var r = p[i]; if (best[r] === 0) seen.push(r); if (q > best[r]) best[r] = q; }
      });
      for (var i = 0; i < seen.length; i++) {
        var r = seen[i]; if (cnt[r] === j) { if (j === 0) all.push(r); cnt[r]++; sum[r] += best[r]; if (best[r] >= 0.75) clean[r]++; } best[r] = 0;
      }
    }
    var full = all.filter(function (r) { return cnt[r] === T; }), partial = false;
    if (!full.length && T > 1) { full = all.filter(function (r) { return cnt[r] === T - 1; }); partial = true; }
    // a quick first ranking, then the careful one for the best few hundred
    if (full.length > 400) {
      var pre = function (r) { var R = I.recs[r]; return sum[r] / T * 100 + R.w * 4 + (R.hand ? 25 : 0) + (R.cc && R.cc === REGION ? 6 : 0); };
      full.sort(function (a, b) { return pre(b) - pre(a); });
      full.length = 400;
    }
    var exact = false;
    var scored = full.map(function (r) {
      var R = I.recs[r], ks = I.keys[r], bonus = 0, via = 0;
      // the name the words match in order, from its start best of all
      for (var k = 0; k < ks.length; k++) {
        var kw = ks[k], b = 0;
        for (var s = 0; s + T <= kw.length && !b; s++) {
          var ok = true; for (var t = 0; t < T && ok; t++) ok = cs[t].has(kw[s + t]);
          // the whole name only when its last word was typed out in full (not "tokyo" for "Tokyotoritsu...")
          if (ok) b = s === 0 ? (T === kw.length && cs[T - 1].get(kw[T - 1]) >= 0.95 ? 60 : 30) : T === kw.length - s ? 26 : 20;
        }
        if (b > bonus) { bonus = b; via = k; }
      }
      var nk = ks[via] || ks[0] || [];
      var sc = sum[r] / T * 100 + bonus + R.w * 4 + (R.hand ? 25 : 0) + (R.cc && R.cc === REGION ? 6 : 0) - Math.min(15, Math.max(0, nk.length - T) * 2);
      if (!partial && clean[r] === T) exact = true;
      return { r: r, s: sc, via: via };
    });
    scored.sort(function (a, b) { return b.s - a.s; });
    return {
      exact: exact, partial: partial,
      rows: scored.slice(0, cap).map(function (x) { var R = I.recs[x.r]; return { rec: R, alt: x.via > 0 ? R.names[x.via] : '' }; })
    };
  }

  // The hand-added schools are searchable straight away; the universities join once their list has loaded.
  function handRecs() { return SCHOOLS.map(function (s) { return { id: s.id, names: [s.name].concat(s.alt || []), city: s.place, cc: '', w: 0, hand: true, row: s }; }); }
  var I = index(handRecs()), U = null, loading = null, failed = false;
  function load() {
    if (U) return Promise.resolve();
    if (loading) return loading;
    failed = false;
    loading = fetch(SRC).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (txt) {
      var lines = txt.split('\n'), recs = handRecs(), u = { byId: Object.create(null), name: [], city: [], cc: [] }, dup = {};
      SCHOOLS.forEach(function (s) { if (s.ror) dup[s.ror] = 1; });   // universities that are also a hand-added row
      for (var i = 0; i < lines.length; i++) {
        var l = lines[i]; if (!l || l.charAt(0) === '#') continue;
        var f = l.split('\t'); if (f.length < 5 || dup[f[0]]) continue;
        var id = 'ror-' + f[0], x = u.name.length;
        u.byId[id] = x; u.name.push(f[1]); u.city.push(f[2]); u.cc.push(f[3]);
        recs.push({ id: id, names: [f[1]].concat(f.slice(5)), city: f[2], cc: f[3], w: +f[4] || 0, x: x });
      }
      I = index(recs); U = u;
    }).catch(function (e) { failed = true; loading = null; throw e; });
    loading.catch(function () {});
    return loading;
  }
  function recRow(R) { return R.hand ? R.row : uniRow(R.id, U.name[R.x], U.city[R.x], U.cc[R.x]); }
  function find(q) { return load().catch(function () {}).then(function () { return search(I, q, 8).rows.map(function (x) { return recRow(x.rec); }); }); }

  // ---------------- Styles (colours from the page's own variables, so light, dark and the phone page all follow) ----------------
  var css = document.createElement('style');
  css.textContent =
    '.sch{display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;margin:16px 0 0;padding:14px 16px;' +
      'background:var(--panel);border:1px solid var(--line);border-radius:14px;box-sizing:border-box;min-width:0;max-width:100%}' +   // (never wider than the smallest phone's screen)
    // Choosing: on a wide screen the title, the search and the choices share one row across the whole column.
    '@media (min-width:860px){.sch:not(.picked){display:grid;grid-template-columns:minmax(200px,auto) minmax(220px,1fr) auto;align-items:center}' +
      '.sch:not(.picked) .sch-find{grid-column:2}.sch:not(.picked) .sch-none,.sch:not(.picked) .sch-form{grid-column:1/-1}}' +
    // Picked: one small line, the school and a pencil; the search and the choices come back with the pencil.
    '.sch.picked{display:inline-flex;flex-wrap:nowrap;gap:10px;max-width:100%;padding:6px 8px 6px 8px;border-radius:12px}' +
    '.sch.picked .sch-find,.sch.picked .sch-opts,.sch.picked .sch-none,.sch.picked .sch-form{display:none!important}' +
    '.sch.picked .sch-top{flex:0 1 auto;gap:10px}.sch.picked .sch-ic{width:30px;height:30px;border-radius:8px}.sch.picked .sch-ic svg{width:17px;height:17px}' +
    '.sch.picked .sch-sub{color:var(--ink);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.sch-ed{flex:none;display:none;align-items:center;justify-content:center;gap:6px;min-width:36px;min-height:36px;padding:0 10px;border-radius:9px;border:1px solid var(--line);background:var(--panel-2);color:var(--ink-2);font:inherit;font-size:13px;font-weight:600;cursor:pointer}' +
    '.sch-ed:hover{color:var(--ink);border-color:var(--ink-2)}.sch-ed:focus-visible{outline:2px solid var(--accent);outline-offset:2px}' +
    '.sch.picked .sch-ed,.sch.editing .sch-ed{display:inline-flex}.sch.picked .sch-ed b{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}' +
    '@media (min-width:860px){.sch.editing .sch-ed{grid-column:3;grid-row:1;justify-self:end}}' +
    '.sch-top{display:flex;align-items:center;gap:12px;flex:1 1 240px;min-width:0}' +
    '.sch-ic{flex:none;width:40px;height:40px;border-radius:10px;display:grid;place-items:center;background:var(--accent);color:var(--accent-ink)}' +
    '.sch-tt{display:grid;gap:2px;min-width:0;line-height:1.25}' +
    '.sch-h{margin:0;font-family:var(--mono);font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--ink)}' +
    '.sch-sub{margin:0;font-size:14px;color:var(--ink-2)}' +
    '.sch-sub b{color:var(--accent);font-weight:600}' +
    '.sch-opts{display:flex;flex-wrap:wrap;gap:8px;flex:0 1 auto}' +
    '.sch-opt{display:grid;gap:1px;text-align:left;font:inherit;color:var(--ink);background:var(--panel-2);border:1px solid var(--line);' +
      'border-radius:10px;padding:7px 14px 7px 36px;min-height:44px;cursor:pointer;position:relative;line-height:1.2}' +
    '.sch-opt::before{content:"";position:absolute;left:12px;top:50%;width:14px;height:14px;margin-top:-8px;border-radius:50%;border:1px solid var(--ink-2)}' +
    '.sch-opt b{font-weight:600;font-size:15px}' +
    '.sch-opt small{font-size:12px;color:var(--ink-2)}' +
    '.sch-opt:hover{border-color:var(--ink-2)}' +
    '.sch-opt[aria-checked="true"]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}' +
    '.sch-opt[aria-checked="true"]::before{border-color:var(--accent);background:var(--accent);box-shadow:inset 0 0 0 3px var(--panel-2)}' +
    '.sch-opt:focus-visible{outline:2px solid var(--accent);outline-offset:2px}' +
    '.sch [hidden]{display:none!important}' +   // the styles below set display, which would otherwise beat [hidden]
    '.sch-find{flex:1 1 100%;min-width:0;display:flex;align-items:center;gap:8px;background:var(--panel-2);border:1px solid var(--line);border-radius:10px;padding:0 10px;min-height:42px}' +
    '.sch-find:focus-within{border-color:var(--accent)}' +
    '.sch-find svg{flex:none;color:var(--ink-2)}' +
    '.sch-find input{flex:1;min-width:0;border:0;background:transparent;color:var(--ink);font:inherit;font-size:15px;padding:9px 0;outline:none}' +
    '.sch-find input::placeholder{color:var(--ink-2)}' +
    '.sch-add-b{border-style:dashed}' +
    '.sch-add-b::before{content:"+";border:0;width:auto;height:auto;top:50%;margin-top:-11px;font-size:18px;line-height:22px;color:var(--accent)}' +
    '.sch-none{flex:1 1 100%;margin:0;font-size:14px;color:var(--ink-2)}.sch-none b{color:var(--ink);font-weight:600}' +
    // Search results: up to 8 schools in a grid across the whole column, name over city and country.
    '.sch.searching .sch-opts{flex:1 1 100%;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}' +
    '@media (min-width:860px){.sch.searching:not(.picked) .sch-opts{grid-column:1/-1}}' +
    '.sch.searching .sch-opt b{font-size:14px;overflow-wrap:anywhere}.sch-opt small i{font-style:normal;opacity:.85}' +
    '.sch-form{flex:1 1 100%;display:grid;gap:10px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--panel-2)}' +
    '.sch-form h3{margin:0;font-size:15px;color:var(--ink)}' +
    '.sch-form p{margin:0;font-size:13px;color:var(--ink-2)}' +
    '.sch-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}' +
    '.sch-form label{display:grid;gap:4px;font-size:12px;font-weight:600;color:var(--ink-2)}' +
    '.sch-form input{font:inherit;font-size:15px;color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:9px 10px;min-height:42px;box-sizing:border-box;width:100%}' +
    '.sch-form input:focus{outline:2px solid var(--accent);outline-offset:-1px}' +
    '.sch-acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
    '.sch-acts button{font:inherit;font-weight:600;min-height:40px;padding:0 16px;border-radius:9px;border:1px solid var(--line);background:var(--panel);color:var(--ink);cursor:pointer}' +
    '.sch-acts button.go{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}' +
    '.sch-acts button:disabled{opacity:.6;cursor:default}' +
    '.sch-msg{font-size:13px;color:var(--ink-2)}.sch-msg.err{color:#c0392b}' +
    '@media (pointer:coarse){.sch-find input,.sch-form input{font-size:16px}}' +   // an iPhone zooms the page into anything smaller
    '@media (max-width:600px){.sch{padding:12px 14px}.sch-opts{width:100%}.sch-opt{flex:1 1 140px}}';
  document.head.appendChild(css);

  var ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3 2 8l10 5 10-5z"/><path d="M6 10.2V15c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.8"/><path d="M22 8v6"/></svg>';

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var SEARCH = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
  var n = 0;
  function build(el) {
    var id = 'sch-h-' + (++n);
    el.className = 'sch';
    el.setAttribute('role', 'group');
    el.setAttribute('aria-labelledby', id);
    el.innerHTML =
      '<div class="sch-top"><span class="sch-ic">' + ICON + '</span>' +
      '<div class="sch-tt"><p class="sch-h" id="' + id + '">Your school</p><p class="sch-sub" aria-live="polite"></p></div></div>' +
      // Once a school is picked the section folds to one line; this pencil opens the choices again (and Done folds it).
      '<button type="button" class="sch-ed" aria-expanded="false" title="Change school"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg><b>Change school</b></button>' +
      // Search: filters the schools below as you type; with no match, Add my school is the way on.
      '<label class="sch-find">' + SEARCH + '<input type="search" class="sch-q" placeholder="Search for your school or university" aria-label="Search schools and universities" autocomplete="off" spellcheck="false" enterkeyhint="search"></label>' +
      '<p class="sch-none" aria-live="polite" hidden></p>' +
      // The choices: the suggested schools (and yours) before a search, the results during one; filter() fills it in.
      '<div class="sch-opts" role="radiogroup" aria-labelledby="' + id + '"></div>' +
      '<form class="sch-form" hidden novalidate>' +
        '<h3>Add your school</h3>' +
        '<p>Tell us the school and roughly where it is. We add schools by hand, so it can take a few days.</p>' +
        '<div class="sch-row">' +
          '<label>School name<input class="sch-fn" maxlength="80" autocomplete="off" placeholder="e.g. St. Andrew’s Scots School"></label>' +
          '<label>City or town<input class="sch-fc" maxlength="60" autocomplete="off" placeholder="e.g. Olivos, Buenos Aires"></label>' +
          '<label>Country<input class="sch-fk" maxlength="40" autocomplete="off" placeholder="e.g. Argentina"></label>' +
        '</div>' +
        '<p>Just the general area. Don’t put your own name or address.</p>' +
        '<div class="sch-acts"><button type="submit" class="go">Send request</button><button type="button" class="sch-x">Cancel</button><span class="sch-msg" aria-live="polite"></span></div>' +
      '</form>';
    var q = el.querySelector('.sch-q'), none = el.querySelector('.sch-none'), form = el.querySelector('.sch-form');
    var fn = el.querySelector('.sch-fn'), fc = el.querySelector('.sch-fc'), fk = el.querySelector('.sch-fk'), msg = el.querySelector('.sch-msg'), go = form.querySelector('.go');
    var opts = el.querySelector('.sch-opts'), shownQ = null;
    function opt(r, alt, sug) {
      var place = r.place || '';
      if (alt) place = (place ? place + ' · ' : '') + '<i>' + esc(T('also {s}', { s: alt })) + '</i>';
      else place = esc(place);
      return '<button type="button" class="sch-opt" role="radio" aria-checked="false" data-id="' + esc(r.id) + '"' + (sug ? ' data-suggest' : '') + '><b>' + esc(r.name) + '</b><small>' + place + '</small></button>';
    }
    function filter() {
      // Before any search only the suggested schools (and the one you picked) show; every other school is found by searching.
      var v = q.value, w = words(v), c = current(), html = '', note = '', res = null;
      if (w.length) {
        res = search(I, v, matchMedia('(max-width: 600px)').matches ? 6 : 8);   // fewer on a phone, so they fit
        html = res.rows.map(function (x) { return opt(recRow(x.rec), x.alt); }).join('');
        if (!U && !failed) note = esc(T('Loading every university…'));
        else if (res.rows.length && !res.exact) note = T('Did you mean {s}?', { s: '<b>' + esc(recRow(res.rows[0].rec).name) + '</b>' });
        else if (!res.rows.length) note = esc(T('No school matches “{q}”.', { q: clean(v, 60) }));
        if (failed && (!res.rows.length || !res.exact)) note += (note ? ' ' : '') + esc(T('Couldn’t load the list of universities. Check your connection, or add your school.'));
        // once the list arrives, search again (one wait per box; after a failure, focusing the box tries again)
        if (!U && !failed && !el._wait) { el._wait = 1; load().then(function () { el._wait = 0; filter(); }, function () { el._wait = 0; filter(); }); }
      } else {
        SCHOOLS.forEach(function (s) { if (s.suggest || (c && c.id === s.id)) html += opt(s, '', s.suggest); });
        if (c && c !== OTHER && !c.hand && c.id.indexOf('ror-') === 0) html += opt(c, '');
      }
      html += '<button type="button" class="sch-opt sch-add-b" role="radio" aria-checked="false" data-id="other"><b>' + esc(T('Add my school')) + '</b><small>' + esc(T('Ask us to add it')) + '</small></button>';
      var key = v + '\u0001' + html;
      if (key !== shownQ) { shownQ = key; var had = el.contains(document.activeElement) && document.activeElement !== q; opts.innerHTML = html; if (had) q.focus(); }
      el.classList.toggle('searching', !!w.length);
      none.hidden = !note; none.innerHTML = note;
      el._mark && el._mark();
    }
    function openForm() {
      form.hidden = false; msg.textContent = ''; msg.className = 'sch-msg';
      var r = req();
      if (!fn.value) fn.value = clean(q.value, 80) || (r ? r.n : '');
      (fn.value ? fc : fn).focus();
    }
    var pend = 0;
    q.addEventListener('input', function () { if (!pend) pend = requestAnimationFrame(function () { pend = 0; filter(); }); });
    // the university list is fetched the first time someone uses the search, never on page load
    q.addEventListener('focus', function () { load().catch(function () {}); });
    el._filter = filter; el._mark = function () { mark(el); };
    // The pencil: open the choices (search first), or fold them away again.
    var ed = el.querySelector('.sch-ed');
    ed.addEventListener('click', function () {
      el._editing = !el._editing; if (el._editing) load().catch(function () {}); draw(el);
      if (el._editing) q.focus(); else ed.focus();
    });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !e.defaultPrevented && el._editing && current() && !q.value && form.hidden) { e.preventDefault(); el._editing = false; draw(el); ed.focus(); }
    });
    q.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && q.value) { e.preventDefault(); q.value = ''; filter(); }
      if (e.key === 'Enter') {
        e.preventDefault(); if (pend) { cancelAnimationFrame(pend); pend = 0; filter(); }
        var v = el.querySelector('.sch-opt:not(.sch-add-b)');
        if (v && words(q.value).length) v.click(); else openForm();
      }
      if (e.key === 'ArrowDown' && words(q.value).length) { var f = el.querySelector('.sch-opt'); if (f) { e.preventDefault(); f.focus(); } }
    });
    el.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.sch-opt');
      if (!b || !el.contains(b)) return;
      if (b.getAttribute('data-id') === 'other') { openForm(); return; }
      form.hidden = true; el._editing = false; q.value = ''; set(b.getAttribute('data-id'));
      if (current()) { draw(el); el.querySelector('.sch-ed').focus(); }
    });
    form.querySelector('.sch-x').addEventListener('click', function () { form.hidden = true; });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = clean(fn.value, 80), city = clean(fc.value, 60), land = clean(fk.value, 40);
      msg.className = 'sch-msg err';
      if (name.replace(/[^\p{L}\p{N}]/gu, '').length < 3) { msg.textContent = T('Write the school’s name (at least 3 letters).'); fn.focus(); return; }
      if (city.length < 2 || land.length < 2) { msg.textContent = T('Say roughly where it is: a city or town and a country.'); (city.length < 2 ? fc : fk).focus(); return; }
      var place = city + ', ' + land;
      if (!window.BackRoomFeedback || !BackRoomFeedback.send) { msg.textContent = T('Use the suggestion box at the top of the page to ask for it.'); return; }
      go.disabled = true; go.textContent = T('Sending…'); msg.className = 'sch-msg'; msg.textContent = '';
      BackRoomFeedback.send('School request: ' + name + ' (' + place + '). Sent from Your school.').then(function () {
        req({ n: name, p: place, t: Date.now() });
        store('other'); ls0(SHOW, ''); tell('other'); publish();
        msg.className = 'sch-msg'; msg.textContent = T('Thanks! We’ll add {s} soon.', { s: name });
        q.value = ''; filter(); drawAll();
        setTimeout(function () { form.hidden = true; el._editing = false; draw(el); }, 2500);
      }, function (err) {
        var c = (err && err.code) || '';
        msg.className = 'sch-msg err';
        msg.textContent = T(c === 'limit' ? 'You’ve sent a lot of notes today. Try again tomorrow.' : c === 'denied' ? 'Requests aren’t switched on yet, so nothing was sent.' : 'Couldn’t send it. Check your connection and try again.');
      }).then(function () { go.disabled = false; go.textContent = T('Send request'); });
    });
    // Arrow keys move between the choices, like any radio group (Add my school opens its form instead of choosing).
    el.addEventListener('keydown', function (e) {
      var b = e.target.closest && e.target.closest('.sch-opt'); if (!b) return;
      var all = [].slice.call(el.querySelectorAll('.sch-opt:not([hidden])')), i = all.indexOf(b), k = e.key;
      if (k === 'ArrowRight' || k === 'ArrowDown') i = (i + 1) % all.length;
      else if (k === 'ArrowLeft' || k === 'ArrowUp') i = (i - 1 + all.length) % all.length;
      else return;
      e.preventDefault(); all[i].focus();
      if (!el.classList.contains('searching') && all[i].getAttribute('data-id') !== 'other') set(all[i].getAttribute('data-id'));
    });
    draw(el);
  }
  function mark(el) {
    var c = current(), any = false;
    [].forEach.call(el.querySelectorAll('.sch-opt'), function (b) {
      var on = !!c && b.getAttribute('data-id') === c.id;
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1; if (on) any = true;
    });
    if (!any) { var f = el.querySelector('.sch-opt'); if (f) f.tabIndex = 0; }
  }
  function draw(el) {
    if (el._filter) el._filter();
    var c = current(), sub = el.querySelector('.sch-sub'), r = req();
    mark(el);
    // Folded to one line while a school is picked, unless the pencil opened it (or a request is being written).
    var form = el.querySelector('.sch-form'), ed = el.querySelector('.sch-ed'), fold = !!c && !el._editing && (!form || form.hidden);
    el.classList.toggle('picked', fold); el.classList.toggle('editing', !!c && !fold);
    if (ed) {
      ed.setAttribute('aria-expanded', fold ? 'false' : 'true');
      var lab = T(fold ? 'Change school' : 'Done'); ed.title = lab; ed.setAttribute('aria-label', fold ? T('Change your school') : lab);
      ed.lastChild.textContent = lab; ed.lastChild.style.cssText = fold ? '' : 'position:static;width:auto;height:auto;clip:auto';
    }
    if (!c) sub.textContent = 'Pick your school, or search for it. Your miles count for it on the School board, and other players can see your pick.';
    else if (fold && c !== OTHER) sub.textContent = c.place ? c.name + ' \u00b7 ' + c.place : c.name;
    else if (c === OTHER && r) sub.textContent = T('You asked us to add {s} ({p}). We’ll add it soon.', { s: r.n, p: r.p });
    else if (c === OTHER) sub.textContent = 'Not listed yet. More schools are coming soon.';
    else sub.innerHTML = T(onBoard(c.id) ? 'You go to {s}. Other players can see the school you pick.' : 'You go to {s}. Only you can see that, until you pick another school or press Show my school on the School board.', { s: '<b>' + esc(c.name) + '</b>' });
  }
  document.addEventListener('backroom:lang', function () { drawAll(); });
  function drawAll() { [].forEach.call(document.querySelectorAll('.sch[role="group"]'), draw); }
  function fill() {
    [].forEach.call(document.querySelectorAll('[data-school]'), function (el) {
      if (el.getAttribute('data-school') === 'on') return;
      el.setAttribute('data-school', 'on');
      window.BackRoomSchool._build(el);
    });
  }
  function tell(id) { try { document.dispatchEvent(new CustomEvent('backroom:school', { detail: { id: id || '' } })); } catch (e) {} }
  function set(id) {
    var r = row(id);
    if (!r || store() === id) return;
    if (id.indexOf('ror-') === 0) { if (r.city == null) return; rowCache({ id: id, n: r.name, c: r.city, k: r.cc }); } else rowCache(null);
    store(id); ls0(SHOW, id); drawAll(); tell(id); publish();
  }


  // ---------------- The School board (Leaderboards, Schools tab) ----------------
  // Picking a school puts it online so the Leaderboards can add up miles by school: the player's own node at
  // rooms/yb-all/players/<uid> (Realtime Database, same project and rules as the games, prefix yb; the rules only let a
  // browser write its own node and need n, c, x, z, h, ts). It holds s, the school's id (a hand school's id or 'ror-'
  // plus a ROR id), and for a university sn and sp, its name and place, so the board can name it without fetching the
  // whole list. Not listed, or no school, removes the node. localStorage `school:pub` = '<uid> <id>' once written, so
  // the node is only written again when the choice or the account changes.
  // Before the board, a pick was private, so an old one is never sent by itself (Arjun's decision, December 2026):
  // `school:show` = the id of the school this player agreed to show, set by picking a school (the box says others can
  // see it) or by "Show my school" on the board. Only that id is ever sent. The board itself is drawn by leaderboard.js's
  // section (BackRoomSchool.board, like the Aisle boards) from leaderboard.js's own checked and merged rows
  // (BackRoomBoards.data()), never from raw numbers: a school's miles are its players' miles added up, each person once
  // (an account merged into another counts through the row it was folded into). Everything here is self-reported,
  // like every Back Room stat, and checked when read.
  // A hand-added school by its id, or by the ROR id of a university it stands for (never fetches the university list).
  function handRow(id) { for (var i = 0; i < SCHOOLS.length; i++) if (SCHOOLS[i].id === id || (SCHOOLS[i].ror && 'ror-' + SCHOOLS[i].ror === id)) return SCHOOLS[i]; return null; }
  var YB = 'rooms/yb-all/players', PUB = 'school:pub', SHOW = 'school:show', ID_RE = /^(?:[a-z0-9]{2,20}|ror-0[a-z0-9]{8})$/;
  var ybNodes = null, ybRead = 0, ybBusy = null, sbSpan = ls0('sb:span') === 'all' ? 'all' : 'week', sbSort = ls0('sb:sort') === 'avg' ? 'avg' : 'total';
  function ls0(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  function strip(x, max) { return String(x == null ? '' : x).replace(/[<>\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim().slice(0, max); }
  function filt(x) { return window.NameFilter && NameFilter.clean ? NameFilter.clean(x) : x; }
  function party() {
    return new Promise(function (res) {
      var k = 0;
      (function t() { if (window.Party && window.Party.boot) return res(window.Party); if (++k > 150) return res(null); setTimeout(t, 100); })();
    });
  }
  // Is this school (our own choice) one the player agreed to show?
  function onBoard(id) { return ls0(SHOW) === id; }
  // Write (or remove) our node when the choice differs from what this browser last wrote for this account.
  var pubBusy = Promise.resolve();
  function publish() {
    pubBusy = pubBusy.then(async function () {
      var c0 = current(); if (c0 && c0 !== OTHER && !onBoard(c0.id)) return;   // picked while it was private: stays here
      var P = await party(); if (!P) return;
      var b = await P.boot(), c = current(), id = c && c !== OTHER ? c.id : '';
      if (id && !onBoard(id)) return;
      if (ls0(PUB) === b.uid + ' ' + id) return;
      var ref = b.db.ref(YB + '/' + b.uid);
      if (!id) await ref.remove();
      else {
        var nm = strip(ls0('ol:name') || ls0('party:name') || '', 14) || 'Player';
        var out = { n: filt(nm) || 'Player', c: '#1D6A4B', x: 0, z: 0, h: 0, ts: Math.round(P.now ? P.now() : Date.now()), v: 1, s: id };
        if (id.indexOf('ror-') === 0) { out.sn = strip(c.name, 120); out.sp = strip(c.place, 80); }
        await ref.set(out);
      }
      ls0(PUB, b.uid + ' ' + id);
      if (ybNodes) { if (id) ybNodes[b.uid] = { s: id, sn: c.name, sp: c.place }; else delete ybNodes[b.uid]; boardTell(); }
    }).catch(function () {});
    return pubBusy;
  }
  // Every school node, checked: { <uid>: {s, sn, sp, ts} }. Read once, then again with each Refresh of the boards.
  function readAll(force) {
    if (ybBusy) return ybBusy;
    if (ybNodes && !force) return Promise.resolve(ybNodes);
    ybBusy = party().then(function (P) {
      if (!P) throw new Error('party');
      return P.boot().then(function (b) { return b.db.ref(YB).once('value'); });
    }).then(function (snap) {
      var v = snap.val() || {}, out = {}, k = Object.keys(v), n = 0;
      for (var i = 0; i < k.length && n < 5000; i++) {
        var x = v[k[i]];
        if (!x || typeof x !== 'object' || typeof x.s !== 'string' || !ID_RE.test(x.s) || !/^[A-Za-z0-9_-]{6,128}$/.test(k[i])) continue;
        var hand = handRow(x.s), uni = !hand && x.s.indexOf('ror-') === 0;
        if (!uni && !hand) continue;                               // only schools that exist: hand-added ones and universities
        if (hand && x.s !== hand.id) x = { s: hand.id, ts: x.ts };  // a university that is also a hand-added row
        out[k[i]] = { s: x.s, sn: uni && typeof x.sn === 'string' ? filt(strip(x.sn, 120)) : '', sp: uni && typeof x.sp === 'string' ? strip(x.sp, 80) : '', ts: typeof x.ts === 'number' ? x.ts : 0 };
        n++;
      }
      ybNodes = out; ybRead = Date.now();
      return out;
    }).finally(function () { ybBusy = null; });
    return ybBusy;
  }
  function boardTell() { try { document.dispatchEvent(new CustomEvent('backroom:schools')); } catch (e) {} }
  // leaderboard.js read the boards again (its Refresh, or the first read): read the schools again too, at most every 8 s.
  document.addEventListener('backroom:boards', function () { if (!ybNodes || Date.now() - ybRead > 8000) readAll(true).then(boardTell, boardTell); });

  function fmtN(v) { try { return Math.round(v).toLocaleString('en-US'); } catch (e) { return String(Math.round(v)); } }
  function milesAll(p) {
    var M = window.BackRoomMiles;
    if (M) { try { var r = M.of(p); if (r && r.ok) return r.miles; } catch (e) {} }
    return Math.floor((p.total || 0) / 3600 * ((M && M.HOUR) || 100));
  }
  function milesWeek(p) { return Math.floor((p.week || 0) / 3600 * ((window.BackRoomMiles && BackRoomMiles.HOUR) || 100)); }
  // The schools with their players, from the boards' merged rows: each person once, at the school of their most
  // recently updated account (their own, or one merged into it).
  function schoolStats(d, nodes) {
    var folds = {};
    (d.all || []).forEach(function (p) { if (p && p.into && !p.hidden) (folds[p.into] = folds[p.into] || []).push(p.uid); });
    var by = {};
    d.people.forEach(function (p) {
      if (!p || p.hidden || p.into) return;
      var best = null;
      [p.uid].concat(folds[p.uid] || []).forEach(function (u) { var x = nodes[u]; if (x && (!best || x.ts > best.ts)) best = x; });
      if (!best) return;
      var S = by[best.s] || (by[best.s] = { id: best.s, names: {}, places: {}, n: 0, all: 0, week: 0, uids: {} });
      S.n++; S.all += milesAll(p); S.week += milesWeek(p); S.uids[p.uid] = 1;
      if (best.sn) { S.names[best.sn] = (S.names[best.sn] || 0) + 1; S.places[best.sp] = (S.places[best.sp] || 0) + 1; }
    });
    return Object.keys(by).map(function (k) {
      var S = by[k], h = handRow(k);
      if (h) { S.name = h.name; S.place = h.place; }
      else {   // a university: its name from the list if it has loaded, else the name most of its players' nodes give
        var x = U && U.byId[k];
        var top = function (o) { return Object.keys(o).sort(function (a, b) { return o[b] - o[a] || (a < b ? -1 : 1); })[0] || ''; };
        if (x != null) { var r = uniRow(k, U.name[x], U.city[x], U.cc[x]); S.name = r.name; S.place = r.place; }
        else { S.name = top(S.names) || T('Your university'); S.place = top(S.places); }
      }
      S.avgAll = S.n ? S.all / S.n : 0; S.avgWeek = S.n ? S.week / S.n : 0;
      return S;
    });
  }
  // c: { g: 'school-miles', list, h, chips, note, say } (leaderboard.js's section)
  function board(c) {
    c.h.textContent = 'School Miles';
    c.chips.textContent = ''; c.list.textContent = '';
    [[['week', 'This week'], ['all', 'All time']], [['total', 'Total'], ['avg', 'Average']]].forEach(function (set, gi) {
      set.forEach(function (x) {
        var on = gi ? sbSort === x[0] : sbSpan === x[0];
        var b = document.createElement('button'); b.type = 'button'; b.textContent = gi ? 'Sort: ' + x[1] : x[1]; b.setAttribute('aria-pressed', String(on));
        b.addEventListener('click', function () { if (gi) { sbSort = x[0]; ls0('sb:sort', sbSort); } else { sbSpan = x[0]; ls0('sb:span', sbSpan); } board(c); });
        c.chips.append(b);
      });
    });
    var wk = sbSpan === 'week';
    var pick = current(), hidden = pick && pick !== OTHER && !onBoard(pick.id);   // a pick from before the board: the offer below explains it instead
    c.note.hidden = false;
    c.note.textContent = '';   // one text node a sentence, so lang.js can translate each
    [wk ? 'School Miles this week: the miles every player at a school has flown from play time since Monday, added up.'
      : 'School Miles all time: every player’s all-time miles (the number behind their tier badge), added up by school.',
     'Average = Total ÷ players.', hidden ? '' : 'Pick your school in Your school at the top of the page to count for it. Other players can see which school you picked.'
    ].filter(Boolean).forEach(function (t, i) { c.note.append(document.createTextNode((i ? ' ' : '') + T(t))); });
    var B = window.BackRoomBoards, d = B && B.data ? B.data() : null;
    if (!d || !d.people) { c.say('Loading the leaderboards…'); return; }
    if (!ybNodes) {
      c.say('Loading the schools…');
      readAll().then(boardTell, function () { c.say('Couldn’t load the schools. Check your connection and press Refresh.', true); });
      return;
    }
    var key = wk ? (sbSort === 'avg' ? 'avgWeek' : 'week') : (sbSort === 'avg' ? 'avgAll' : 'all');
    var list = schoolStats(d, ybNodes).filter(function (S) { return S[key] > 0; });
    list.sort(function (a, b) { return (b[key] - a[key]) || (b.n - a.n) || (a.name < b.name ? -1 : 1); });
    for (var i = 0; i < list.length; i++) list[i].rank = i && Math.round(list[i][key]) === Math.round(list[i - 1][key]) ? list[i - 1].rank : i + 1;
    var mineC = current(), myId = mineC && mineC !== OTHER ? mineC.id : '';
    list.forEach(function (S) {
      var me = S.id === myId, li = document.createElement('li'); li.className = 'lbd-r' + (me ? ' me' : '');
      var who = document.createElement('span'); who.className = 'lbd-who';
      var nm = document.createElement('span'); nm.className = 'lbd-nm'; nm.append(S.name + ' ');
      var sm = document.createElement('small'); sm.textContent = '· ' + S.n + (S.n === 1 ? ' player' : ' players'); nm.append(sm);
      if (me) { var y = document.createElement('b'); y.className = 'lbd-you'; y.textContent = 'Yours'; nm.append(y); }
      var ex = document.createElement('span'); ex.className = 'lbd-ex';
      ex.textContent = (S.place ? S.place + ' · ' : '') + (sbSort === 'avg' ? 'Total ' + fmtN(wk ? S.week : S.all) + ' mi' : 'Average ' + fmtN(wk ? S.avgWeek : S.avgAll) + ' mi a player');
      who.append(nm, ex);
      var rk = document.createElement('span'); rk.className = 'lbd-rk'; rk.textContent = String(S.rank);
      var v = document.createElement('span'); v.className = 'lbd-v'; v.textContent = fmtN(S[key]) + ' mi';
      li.append(rk, who, v);
      c.list.append(li);
    });
    var mine = list.filter(function (S) { return S.id === myId; })[0], myNode = ybNodes[d.me];
    // a school picked before the board began: offer to show it (never done by itself)
    if (myId && !onBoard(myId) && !(myNode && myNode.s === myId)) {
      var go = document.createElement('button'), p = document.createElement('span'); go.type = 'button'; go.className = 'lbd-b'; go.textContent = 'Show my school';
      p.textContent = T('You picked {s} before this board began, so only you can see it. Show it here and your miles count for it, and other players can see that you go there.', { s: mineC.name });
      p.style.cssText = go.style.cssText = 'display:block;margin-top:10px';
      go.addEventListener('click', function () {
        go.disabled = true; ls0(SHOW, myId); drawAll();
        publish().then(function () { if ((ls0(PUB) || '').split(' ')[1] !== myId) { go.disabled = false; c.say('Couldn’t show your school. Check your connection and try again.', true); } });
      });
      c.note.append(p, go);
    }
    c.say(!list.length ? (wk ? 'No school has flown any miles this week yet.' : 'No school has any miles yet.')
      : list.length + (list.length === 1 ? ' school' : ' schools') + (myId ? (mine ? '. Yours is #' + mine.rank + '.' : '. Yours isn’t on this board yet.') : '. Pick your school at the top of the page to count for it.'));
  }

  window.BackRoomSchool = { list: SCHOOLS.slice(), get: current, set: set, find: find, board: board, _build: build };

  // Another tab (or account-nudge.js restoring the account's save on load) changed it: show the new choice.
  addEventListener('storage', function (e) { if (e.key === KEY || e.key === ROWKEY || e.key === null) { drawAll(); if (e.key !== ROWKEY) tell(store()); } });
  // On a page that has the Party sign-in (not the admin page): put the choice online if this browser hasn't for this account.
  if (window.Party || document.querySelector('[data-school]')) setTimeout(function () { if (ls0(SHOW) || ls0(PUB)) publish(); }, 4000);
  document.addEventListener('backroom:avatar', function (e) { if (e.detail && e.detail.mine) drawAll(); });

  fill();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill);
})();
