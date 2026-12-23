/*
 * Finding a game from what someone types: the matching behind every game search on the site (the Back Room page, the
 * home page's copy of it and the phone page, through gamesearch.js, and the public Games page, play/). This file only
 * scores and sorts; it never touches the page, stores anything or sends anything.
 *
 *   var index = GameFind.index([{ name, id, old: ['Kerfuffle'], words: 'fighting brawl', kind: 'Fighting fighting online',
 *                                line: 'A platform fighter…', text: 'the long description', down: 0.8 }, …]);
 *   var r = GameFind.search(index, 'smahs dudes');
 *   // r.hits   [{ item, score, old }] best first; old is the old name it was found by, if it was
 *   // r.fixed  what it searched for instead, when it corrected a typo ('smash dudes'), else ''
 *   // r.loose  true when no game has every word typed, so these are the ones with some of them
 *   // r.like   true when what was typed is another company's game (an item's like), so these are our closest to it
 *
 * An item's fields, strongest first: name; old (names it had before) and id (its folder); words (KEYWORDS: the first
 * words count a little more than the last, so put what the game is first); kind (its type, badge and how it's played);
 * line (the line on its card); text (everything else). like is a list of other companies' games it's the closest thing
 * to: only looked at when nothing here matches what was typed properly, and only against all of it. down (0 to 1) lowers a game's rank, for archived ones. Games
 * that score the same keep the order they were given in.
 *
 * How a typed word can match, strongest first: the whole word, the start of a word ("sli" for Slipstream), a word that
 * means the same (SAME below), a part of a name ("ball" for Boostball) and, only when nothing good was found that way, a
 * close word (typos). Every word typed has to match somewhere. Three things make it forgiving:
 *   - Spaces don't matter: "slip stream", "bedwars", "prop hunt" and "prophunt" all work, because words next to each
 *     other are also tried joined up, in the search and in the names and keywords.
 *   - Typos: one or two wrong, missing, extra or swapped letters (the longer the word, the more), also in a word that is
 *     still being typed, and words that sound the same ("soduko", "hocky", "airplain").
 *   - Descriptions only count when the word is typed in full or nearly so, and never next to a real match, so "cod"
 *     doesn't bring up every game whose description says "code".
 */
(function (root) {
  'use strict';
  if (root.GameFind) return;

  // Little words that would match nearly everything: left out when there are other words.
  var STOP = {};
  ('a an and the of to in on for with n or my me i is it that where you your some game games play playing gmae gmaes ' +
    'un una el la los las de del con para y juego juegos jugar').split(' ').forEach(function (w) { STOP[w] = 1; });

  // Words that mean the same: typing one finds the others. Each group is a list of single words (two words that people
  // also write as one go in joined up: "2player" is found by "2 player" too). Spanish words are here because the Back
  // Room has a Spanish version and some players search in it while it's in English.
  var SAME = [
    ['car', 'cars', 'racing', 'race', 'races', 'racer', 'driving', 'drive', 'kart', 'karts', 'autos', 'auto', 'coches', 'carreras'],
    ['shooter', 'shooters', 'shooting', 'gun', 'guns', 'fps', 'disparos', 'armas'],
    ['multiplayer', 'online', 'friends', 'friend', 'amigos', 'multijugador'],
    ['solo', 'singleplayer', '1player', 'alone', 'myself'],
    ['2p', '2player', '2players', 'twoplayer', 'twoplayers', '2persons', '2people', 'twopeople', 'splitscreen', 'samecomputer', 'samekeyboard', 'samescreen', '2jugadores', 'dosjugadores', 'dospersonas'],
    ['puzzle', 'puzzles', 'brain', 'logic', 'rompecabezas', 'puzles'],
    ['horror', 'scary', 'creepy', 'spooky', 'terror', 'miedo'],
    ['soccer', 'football', 'futbol'],
    ['basketball', 'hoops', 'hoop', 'bball', 'baloncesto', 'basquet'],
    ['volleyball', 'volley', 'voleibol', 'voley'],
    ['golf', 'golfing', 'minigolf', 'putt'],
    ['parkour', 'obby', 'obbies', 'platformer', 'climb', 'climbing'],
    ['fight', 'fights', 'fighting', 'brawl', 'brawler', 'fighter', 'pelea', 'peleas', 'lucha'],
    ['sword', 'swords', 'fencing', 'espada', 'espadas'],
    ['plane', 'planes', 'airplane', 'airplanes', 'jet', 'jets', 'flying', 'aviones', 'avion'],
    ['quiz', 'trivia'],
    ['sport', 'sports', 'deporte', 'deportes'],
    ['coop', 'teamwork', 'together', 'cooperative', 'cooperativo'],
    ['colour', 'color'],
    ['hide', 'hiding', 'seek', 'escondidas'],
    ['snake', 'snakes', 'serpiente', 'serpientes'],
    ['chess', 'ajedrez'],
    ['music', 'rhythm', 'musica'],
    ['math', 'maths', 'numbers'],
    ['daily', 'today', 'everyday', 'diario', 'diarios'],
    ['relaxing', 'chill', 'calm', 'cozy'],
    ['draw', 'drawing', 'dibujar', 'dibujo'],
    ['word', 'words', 'palabra', 'palabras'],
    ['jump', 'jumping', 'saltar'],
    ['build', 'building', 'builder']
  ];
  var SAME_BY = Object.create(null);
  SAME.forEach(function (g) { g.forEach(function (w) { SAME_BY[w] = (SAME_BY[w] || []).concat(g); }); });

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/['’]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function split(s) { var n = norm(s); return n ? n.split(' ') : []; }

  // The number of letters wrong between a and b (a wrong, missing or extra letter, or two next to each other swapped,
  // each count one), or max + 1 as soon as it's sure to be more than max.
  function dist(a, b, max) {
    var la = a.length, lb = b.length; if (Math.abs(la - lb) > max) return max + 1;
    var pp = null, p = [], c, i, j;
    for (j = 0; j <= lb; j++) p[j] = j;
    for (i = 1; i <= la; i++) {
      c = [i]; var lo = i;
      for (j = 1; j <= lb; j++) {
        var v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (pp && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1);
        c[j] = v; if (v < lo) lo = v;
      }
      if (lo > max) return max + 1;
      pp = p; p = c;
    }
    return p[lb];
  }
  // How a word sounds, roughly: one letter for each group that sounds alike, no doubles, no vowels after the first letter.
  function sound(w) {
    w = w.replace(/ph/g, 'f').replace(/ck|qu|q/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c(?!h)/g, 'k').replace(/x/g, 'ks')
      .replace(/z/g, 's').replace(/gh/g, '').replace(/dg/g, 'j').replace(/^kn/, 'n').replace(/^wr/, 'r');
    return (w.charAt(0) + w.slice(1).replace(/[aeiouyhw]/g, '')).replace(/(.)\1+/g, '$1');
  }
  // How far typed word w is from known word k, counting a word that's still being typed ("slpst") and one that sounds
  // the same, or 9 when it isn't close.
  function near(w, k) {
    var n = w.length, m = k.length;
    if (n < 3 || m < 3) return 9;
    if (/^\d+$/.test(w)) return dist(w, k, 1) === 1 && Math.max(n, m) > 3 ? 1 : 9;   // a number ("2084"): one digit off at most
    // three letters: only two of them swapped ("cra" for car); any other change is too many different words
    if (n === 3) return m === 3 && dist(w, k, 1) === 1 && w.split('').sort().join('') === k.split('').sort().join('') ? 1 : 9;
    var first = w[0] === k[0], max = n >= 9 ? 3 : n >= 6 ? 2 : n === 5 && first && m >= 5 ? 2 : 1;
    if (m === 3 && n === 4) max = first ? 1 : 0;
    function off(k2, most) { var x = dist(w, k2, most); return x > most ? 99 : x; }
    var d = off(k, max);
    if (m > n + 1 && n >= 4) {   // the start of a longer word
      var cap = n >= 6 ? 2 : 1;
      d = Math.min(d, Math.min(off(k.slice(0, n), cap), off(k.slice(0, n + 1), cap), off(k.slice(0, n - 1), cap)) + 0.5);
    }
    if (d > 1.25 && first && Math.abs(n - m) <= 2) { var s = sound(w); if (s.length >= 3 && s === sound(k) && dist(w, k, 3) <= 3) d = 1.25; }
    if (d === 2 && n === 5 && first && dist(w.slice(1), k.slice(1), 2) > 1 && w[1] !== k[1]) d = 9;   // two changes right at the start of a short word: another word
    if (!first && d > 1) return 9;   // people rarely get the first letter wrong and another one too ("zombies" isn't "obbies")
    return d > max + 0.5 ? 9 : d + (first ? 0 : 0.4);
  }

  // ---- The index ----
  // Points for a match, by field: [the whole word, its start, inside it, the base for a typo].
  var PTS = { name: [100, 92, 68, 86], old: [90, 80, 58, 74], words: [84, 66, 0, 68], kind: [80, 62, 0, 62], line: [40, 30, 0, 0], text: [22, 14, 0, 0] };
  var GOOD = 57;   // a match on the name, an old name, a keyword or the type; anything lower is only in a description
  function tokens(list) {   // the words of a phrase, and the words next to each other joined up
    var out = [], w = list;
    w.forEach(function (x, i) { out.push({ w: x, i: i, j: false }); });
    for (var i = 0; i < w.length - 1; i++) out.push({ w: w[i] + w[i + 1], i: i, j: true });
    if (w.length > 2) out.push({ w: w.join(''), i: 0, j: true });
    return out;
  }
  function uniq(list) { var seen = Object.create(null); return list.filter(function (w) { return w && !seen[w] && (seen[w] = 1); }); }
  function index(items) {
    return items.map(function (it, n) {
      var old = (it.old || []).map(function (o) { return { name: o, t: tokens(split(o)) }; });
      if (it.id) old.push({ name: '', t: tokens(split(String(it.id).replace(/-/g, ' '))) });
      return {
        item: it, n: n, down: it.down || 1, label: norm(it.name), like: (it.like || []).map(function (l) { return split(l).join(''); }),
        name: tokens(split(it.name)), old: old, words: tokens(split(it.words)),
        kind: uniq(split(it.kind)), line: uniq(split(it.line)), text: uniq(split(it.text))
      };
    });
  }

  // ---- One typed word against one game ----
  function plain(w, k) { return w === k || (w.length > 3 && k.length > 2 && (w === k + 's' || k === w + 's')); }   // the same word, or its plural
  function better(b, s, word, old) { if (s > b.s) { b.s = s; b.word = word; b.old = old || ''; } }
  function exact(w, g, b) {
    var same = SAME_BY[w] || (w.length > 3 && /s$/.test(w) && SAME_BY[w.slice(0, -1)]) || null, n = w.length;
    function on(k, p, minus, old, inside) {
      if (k === w) better(b, p[0] - minus, '', old);
      else if (plain(w, k)) better(b, p[0] - minus - 1, '', old);
      else if (k.length > n && k.lastIndexOf(w, 0) === 0) better(b, p[1] - minus + (n / k.length > 0.7 ? 3 : 0), '', old);
      else if (inside && n >= 3 && k.indexOf(w) > 0) better(b, p[2] - minus, '', old);
    }
    g.name.forEach(function (t) { on(t.w, PTS.name, t.j ? 1 : 0, '', true); });
    g.old.forEach(function (o) { o.t.forEach(function (t) { if (n > 1) on(t.w, PTS.old, t.j ? 1 : 0, o.name, n >= 4); }); });
    if (n > 1) {
      // a word from SAME counts as a whole word only ("car" finds the car games, not "cards")
      g.words.forEach(function (t) { var minus = Math.min(15, t.i * 1.5) + (t.j ? 3 : 0); if (t.w === w || plain(w, t.w) || !same) on(t.w, PTS.words, minus); });
      g.kind.forEach(function (k) { if (k === w || plain(w, k) || !same) on(k, PTS.kind, 0); });
    }
    if (same) alike(same, g, b, 0, '');
    if (b.s < GOOD) {
      if (n > 2) g.line.forEach(function (k) { if (plain(w, k)) better(b, PTS.line[0], ''); else if (n >= 5 && k.lastIndexOf(w, 0) === 0) better(b, PTS.line[1], ''); });
      if (n > 2) g.text.forEach(function (k) { if (plain(w, k)) better(b, PTS.text[0], ''); else if (n >= 5 && k.lastIndexOf(w, 0) === 0) better(b, PTS.text[1], ''); });
    }
  }
  function alike(same, g, b, minus, word) {
    same.forEach(function (y) {
      g.name.forEach(function (t) { if (t.w === y) better(b, 70 - minus, word); });
      g.words.forEach(function (t) { if (t.w === y) better(b, 66 - Math.min(6, t.i / 2) - minus, word); });
      if (g.kind.indexOf(y) >= 0) better(b, 66 - minus, word);
    });
  }
  function typo(w, g, b, sames) {
    function on(k, base, label, old) { var d = near(w, k); if (d < 9) better(b, base - 12 * d, label || k, old); }
    g.name.forEach(function (t) { on(t.w, PTS.name[3], t.j ? g.label : t.w); });
    g.old.forEach(function (o) { o.t.forEach(function (t) { on(t.w, PTS.old[3], t.j && o.name ? norm(o.name) : t.w, o.name); }); });
    g.words.forEach(function (t) { on(t.w, PTS.words[3] - Math.min(6, t.i / 2) - (t.j ? 3 : 0), t.j ? '' : t.w); });
    g.kind.forEach(function (k) { on(k, PTS.kind[3], k); });
    // what the word was probably meant to be, searched for in its place
    sames.forEach(function (y) { var m = { s: 0, word: '', old: '' }; exact(y.w, g, m); if (m.s >= GOOD) better(b, m.s - 4 - 12 * y.d, y.w, m.old); });
  }
  // The words in SAME closest to a typed word ("raceing" → racing), so a typo in one finds what they all find.
  function nearSame(w) {
    var best = 9, out = [];
    if (SAME_BY[w]) return out;
    for (var k in SAME_BY) { var d = near(w, k); if (d < best) { best = d; out = [{ w: k, d: d }]; } else if (d === best && d < 9) out.push({ w: k, d: d }); }
    return out.slice(0, 3);
  }

  // Other companies' games: the ones here that are closest to what was typed, when all of it is such a name (a typo or
  // two, spaces or not, or the first part of a long one).
  function likes(idx, words) {
    var w = words.join(''), l = liked(idx, w), y = w.replace(/\d+$/, '');
    return l.length || y === w ? l : liked(idx, y);   // "fifa 25": the name with a year on the end
  }
  function liked(idx, w) {
    var best = 9, out = [];
    if (w.length < 3) return out;
    idx.forEach(function (g) {
      var d = 9, at = 0;
      g.like.forEach(function (k, i) {
        var x = k === w ? 0 : w.length < 4 || k.length < 4 ? 9 : k.length > w.length + 1 ? (w.length >= 5 && k.lastIndexOf(w, 0) === 0 ? 0.5 : 9) : near(w, k);
        if (x > (w.length >= 8 ? 2 : 1.25)) x = 9;
        if (x < d) { d = x; at = i; }
      });
      if (d < 9) out.push({ g: g, d: d, at: at });
      if (d < best) best = d;
    });
    return out.filter(function (r) { return r.d === best; }).sort(function (a, b) { return b.g.down - a.g.down || a.at - b.at || a.g.n - b.g.n; });
  }

  // ---- The search ----
  function search(idx, query) {
    var r = find(idx, query), l = likes(idx, split(query)), top = r.hits.length && !r.fixed && !r.loose ? r.hits[0].score / (r.hits[0].item.down || 1) : 0;
    // something of ours that really matches comes first (just the start of some word of ours, "cod" in "code", doesn't
    // beat the other game's whole name), and a typo in one of our names beats a typo in someone else's
    if (!l.length || top >= (l[0].d ? GOOD : 72) || (r.near && l[0].d > 0)) return r;
    return { hits: l.map(function (x) { return { item: x.g.item, score: 60 - 10 * x.d, old: '' }; }), fixed: '', loose: false, like: true };
  }
  function find(idx, query) {
    var words = split(query), big = words.filter(function (w) { return !STOP[w]; });
    var none = { hits: [], fixed: '', loose: false };
    if (!words.length) return none;
    // each way of reading what was typed: the words as they are, and each two next to each other joined up
    var ways = [big.length ? big : words];
    if (words.length > 1 && words.length < 7) {
      for (var i = 0; i < words.length - 1; i++) {
        var j = words.slice(0, i).concat(words[i] + words[i + 1], words.slice(i + 2)), jb = j.filter(function (w) { return !STOP[w]; });
        if (jb.length && !(STOP[words[i]] && STOP[words[i + 1]])) { jb.phrase = 1; ways.push(jb); }
      }
      if (words.length > 2 && words.length < 5) ways.push([words.join('')]);
    }
    var memo = Object.create(null), sameMemo = Object.create(null);
    function score(w, g, fuzzy) {
      var key = (fuzzy ? '~' : '=') + w + ' ' + g.n; if (memo[key]) return memo[key];
      var b = { s: 0, word: '', old: '' };
      exact(w, g, b);
      if (fuzzy && b.s < GOOD) typo(w, g, b, sameMemo[w] || (sameMemo[w] = nearSame(w)));
      return (memo[key] = b);
    }
    // the best way of reading it for one game: every word has to match, or (loose) at least one of them well
    function rate(g, fuzzy, loose) {
      var best = null;
      ways.forEach(function (ws) {
        var sum = 0, low = 200, top = 0, sure = false, old = '', said = [], all = true;
        ws.forEach(function (w) {
          var b = score(w, g, fuzzy);
          if (!b.s) all = false;
          sum += b.s; if (b.s < low) low = b.s; if (b.s > top) top = b.s;
          if (b.old) old = b.old;
          if (b.s >= GOOD && (!b.word || w.length > 5)) sure = true;   // matched as typed, or a long enough word to be sure of the typo
          said.push(b.word || w);
        });
        if (!all && !(loose && sure)) return;
        var s = sum / ws.length + (ws.phrase && all && top >= GOOD ? 10 : 0);   // two words that go together ("escape room")
        if (all && low < GOOD && ws.length > 1) s = Math.min(s, 56);   // one of the words is only in the description
        if (!best || s > best.s) best = { s: s, old: old, said: said, typed: ws };
      });
      if (!best) return null;
      // a name that starts the way the search does breaks ties ("trivia": Trivium before the other trivia games)
      var q0 = best.typed.join(''), nm = g.label.replace(/ /g, ''), k = 0;
      while (k < q0.length && q0[k] === nm[k]) k++;
      best.s = (best.s + (k >= 3 ? Math.min(6, k) : 0)) * g.down;
      return { g: g, s: best.s, old: best.old, said: best.said, typed: best.typed };
    }
    function all(fuzzy, loose) { return idx.map(function (g) { return rate(g, fuzzy, loose); }).filter(Boolean).sort(function (a, b) { return b.s - a.s || a.g.n - b.g.n; }); }
    var list = all(false, false), loose = false;
    if (!list.length || list[0].s < GOOD * list[0].g.down) {
      var more = all(true, false).filter(function (r) { return r.s >= 14; });
      if (more.length) list = more;
      if (!list.length && ways[0].length > 1) { list = all(true, true); loose = list.length > 0; }
    }
    if (!list.length) return none;
    var top = list[0];
    // next to a real match, the ones that only mention the word in their description are noise
    var cut = top.s * (top.s >= 50 ? 0.62 : 0.5);
    list = list.filter(function (r) { return r.s / r.g.down >= cut; });
    var fixed = '';
    if (!loose) top.said.forEach(function (w, n) { if (w !== top.typed[n]) fixed = uniq(top.said.join(' ').split(' ')).join(' '); });
    // (near: what was fixed is a game's own name, or an old one)
    var full = fixed.replace(/ /g, ''), own = !!full && list.some(function (r) { return r.g.label.replace(/ /g, '') === full || r.g.old.some(function (o) { return o.name && norm(o.name).replace(/ /g, '') === full; }); });
    return { hits: list.map(function (r) { return { item: r.g.item, score: r.s, old: r.old }; }), fixed: fixed, loose: loose, near: own };
  }

  root.GameFind = { index: index, search: search, norm: norm, STOP: STOP };
})(typeof window !== 'undefined' ? window : globalThis);
