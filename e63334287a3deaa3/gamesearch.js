/*
 * Game search (Back Room): a search box right under the Online panel, above the row of game types, that filters
 * the games as you type.
 *
 * The box sticks to the top of the window as you scroll, with the bar of game types stuck right under it, so the search
 * and the tabs are always right above the games.
 *
 * Loaded with one <script defer> line on the Back Room page and the phone page, and by the home page's reveal()
 * (which copies the Back Room's games but doesn't run its scripts). The box always sits right before the row of
 * game types (.gs-nav on the Back Room page, .gnav on the phone page); Edit layout (layout.js) can move that row,
 * so a MutationObserver puts the box back in front of it whenever it moves.
 *
 * What it searches: every game card (article.gc: its name, short line, genre badge, chips and longer description),
 * every puzzle tile (article.pz) and, on the phone page, every tile (button.tile: name and line), every row of the
 * Archive (li.ga-it, archive.js: found by its name, line, game type or the word "archived"), plus the name of
 * the section or row it's in, its folder name and its old names (OLD_NAMES below), so "racing", "shooter", "word",
 * "egg", "spire" or "Kerfuffle" all find something. Every word typed must appear somewhere (in any order); accents and
 * punctuation are ignored. A game found by an old name gets a note on the line under the box ("Kerfuffle is now
 * Smash Dudes.").
 * Keywords (KEYWORDS below) add the words players search for that a card doesn't say ("fps", "sports", "obby",
 * "scary"), and SAME treats words that mean the same as one ("gun" finds the shooters, "football" the soccer).
 * Typos: a word that matches nothing anywhere is checked against every word the search knows, and the closest ones
 * stand in for it (one wrong, missing, extra or swapped letter in a word of 4 or 5 letters, two in a longer one, and
 * a swap in a 3-letter one), so "slipstrem", "shoter" or "suduko" still find the game. The line under the box then
 * says what it searched for instead ("Showing results for “slipstream”.").
 * While searching, games that don't match are hidden, and so are sections, rows and headings left with nothing in
 * them; a line under the box says how many games match, or that none do. Clearing the box (×, Esc, or deleting the
 * text) puts the page back exactly as it was. "/" anywhere on the page (outside a text box) jumps to the search.
 *
 * Nothing is saved or sent: the text lives only in the box. Styles are added by this file, built on the page's
 * own colours (--panel, --line, --ink, --ink-2, --accent), so it fits both pages in light and dark.
 */
(function () {
  if (window.__gameSearch) return; window.__gameSearch = 1;

  // Old names of renamed games, so searching a name players already know still finds the game. Keyed by the game's
  // folder (which never changes on a rename), every name it has had before, oldest first. When you rename a game, add
  // its previous name here (and its old address to OLD in 404.html), e.g. 'kerfuffle': ['Kerfuffle'] when Kerfuffle
  // became Smash Dudes. A folder with no card or tile on the page (an admin-only preview) is simply never matched.
  var OLD_NAMES = {
    'backrooms-1v1': ['Backrooms 1v1'],          // Backrooms 1v1–4v4
    'beatvault': ['Beatvault', 'Pulsebox'],      // Geometry Run
    'bunkfall': ['Bunkfall'],                    // Bed Battles
    'coil': ['Coil'],                            // Slither Snake
    'drop-zone': ['Driftfall'],                  // Battle Royale
    'ebbwork': ['Ebbwork'],                      // Flood Crew
    'fairwild': ['Fairwild'],                    // Golf Tour
    'flipline': ['Flipline', 'Chromeline'],      // Flip Rider
    'hush-pools': ['Hush Pools', 'Blackwade'],   // Dark Splash
    'kerfuffle': ['Kerfuffle'],                  // Smash Dudes
    'lanternhold': ['Lanternhold'],              // Tower Defense
    'lunge-line': ['Lunge Line'],                // Lokop
    'ninefold': ['Ninefold'],                    // Sudoku
    'odd-one-out': ['Odd One Out'],              // Props vs Hunters
    'putterby': ['Putterby'],                    // Putt Putt
    'ringout': ['Ringout'],                      // Sumo Duel
    'rollaway': ['Rollaway', 'Overdrop'],        // Sloped
    'sketchy': ['Sketchy'],                      // Scribble Live
    'tread-duel': ['Tread Duel'],                // Tank Duel
    'windrow': ['Windrow'],                      // Leaf Sweep
    // Admin-only previews, ready for when they get a card:
    'blacktie': ['Riviera Protocol', 'Black Tie'],          // Agent 00X
    'gearhead': ['Gearhead'],                               // Idle Garage Tycoon
    'heartwood': ['Heartwood'],                             // Idle Woodshop Tycoon
    'hemlock': ['Hemlock'],                                 // Hunger Trials
    'ironveil': ['Ironveil', 'Midnight Ops'],               // WWII: Frontline
    'ironwing': ['Ironwing'],                               // WWII: Ironwing
    'motherlode': ['Motherlode'],                           // Idle Mine Tycoon
    'slickwater': ['Slickwater'],                           // Grand Burglary
    'warzone': ['WWII: Frontline Versus', 'Warzone']        // WWII Frontline: Warzone
  };
  // Words players search for that a game's card doesn't say, keyed by folder like OLD_NAMES. Plain words in lower
  // case, no other games' names. When you add a game, add a line here too.
  var KEYWORDS = {
    'slipstream': 'formula open wheel grand prix track circuit f1 driving sports',
    'boostball': 'rocket car soccer football sports driving jump flying',
    'rampline': 'stunt jumps ramps track builder editor time trial driving',
    'flipline': 'bike motorbike motorcycle flip tricks stunts one button',
    'rumble-karts': 'kart karts battle weapons driving bumper',
    'quizstream': 'class quiz school teacher questions study learning racing',
    'shell-crackers': 'eggs fps guns first person shooting',
    'backrooms-1v1': 'build fight building pvp fps guns teams red blue',
    'drop-zone': 'battle royale br last one standing building loot storm fps guns',
    'blockstorm': 'blocky blocks fps guns pixel',
    'longhunt': 'sniper snipe sniping hunting hunt animals deer rifle scope wildlife shooting guns',
    'sky-duel': 'planes airplanes jets flying dogfight air missiles',
    'updraft': 'obby climb climbing tower jump platformer parkour',
    'tumble-trials': 'knockout obstacle course beans party falling',
    'turbo-trail': 'obby speedrun levels timer platformer parkour jump',
    'spire': 'obby tower climb race parkour platformer jump',
    'asteroid-run': 'space runner endless tunnel gravity running',
    'rollaway': 'ball rolling downhill endless runner neon',
    'escapade': 'escape room obby keys puzzle',
    'chromaflage': 'hide seek hiding camouflage paint colour color',
    'odd-one-out': 'prop hunt hide seek hiding disguise hunters',
    'showdown': 'poker cards card game holdem casino chips betting',
    'puffer-party': 'words category party pufferfish',
    'putterby': 'mini golf minigolf putt putting sports',
    'sketchy': 'draw drawing guess pictures art pictionary',
    'stackfall': 'falling blocks tetromino lines sand',
    'melon-merge': 'fruit merge watermelon drop physics',
    '2048': 'numbers tiles slide merge math',
    'gridpop': 'blocks grid lines block puzzle',
    'coil': 'snake worm slither grow io',
    'lunge-line': 'sword swords fencing duel pixel fighting',
    'kerfuffle': 'fighting fighter platform fighter brawl brawler knockback',
    'beatvault': 'rhythm music beat jump one button geometry cube',
    'halfsky': 'runner two runners endless sun moon',
    'lanternhold': 'tower defense td towers waves strategy coop',
    'bunkfall': 'bed wars beds bridge islands pvp teams',
    'windrow': 'leaves leaf rake blower relaxing cleaning chill',
    'ebbwork': 'flood water pumps plumbing fixing',
    'rimshot': 'basketball hoops streetball dunk sports',
    'tread-duel': 'tanks tank shooting bounce top down',
    'ringout': 'sumo wrestling push shove pushing',
    'glidepuck': 'air hockey hockey puck table sports',
    'sandspike': 'volleyball beach volley sports',
    'blitzline': 'american football gridiron quarterback touchdown sports',
    'pitchside': 'soccer football futbol sports goals',
    'fastbreak': 'basketball hoops 3v3 sports',
    'fairwild': 'golf golfing sports clubs courses',
    'hush-pools': 'horror scary creepy pools liminal stealth quiet',
    'stringwatch': 'horror scary creepy puppets night survive',
    'backrooms-escape': 'horror scary creepy backrooms liminal tapes escape',
    'deepword': 'trivia rare answers obscure daily',
    'trivium': 'trivia quiz questions knowledge daily',
    'nearword': 'word meaning semantic guess daily',
    'hotspot': 'geography countries map globe world daily',
    'ninefold': 'sudoku numbers grid logic daily',
    'hunch': 'word guess five letters letter daily',
    'poopdle': 'word ladder letters daily',
    'forkful': 'chess puzzle checkmate daily',
    'mainstream': 'survey popular answers guess daily',
    'thereabouts': 'estimate numbers guess daily',
    'yardstick': 'sizes size measure guess eye daily',
    'hype-cycle-exchange': 'stocks stock market trading money investing',
    'boxed': 'box boxes'
  };
  // Words that mean the same: typing one finds the others. Each group is a list of single words.
  var SAME = [
    ['car', 'cars', 'racing', 'race', 'racer', 'driving', 'drive', 'kart', 'karts'],
    ['shooter', 'shooters', 'gun', 'guns', 'fps'],
    ['multiplayer', 'online', 'friends', 'pvp'],
    ['puzzle', 'puzzles', 'brain', 'logic'],
    ['horror', 'scary', 'creepy', 'spooky'],
    ['soccer', 'football', 'futbol'],
    ['basketball', 'hoops', 'bball'],
    ['golf', 'golfing', 'putt'],
    ['parkour', 'obby', 'obbies', 'platformer', 'climb', 'climbing'],
    ['fight', 'fighting', 'brawl', 'brawler', 'fighter'],
    ['plane', 'planes', 'airplane', 'airplanes', 'jet', 'jets', 'flying'],
    ['quiz', 'trivia'],
    ['sport', 'sports'],
    ['coop', 'teamwork', 'together'],
    ['colour', 'color'],
    ['hide', 'hiding', 'seek']
  ];
  var SKIP = {};
  'a an and the of to in on for with n or my game games play'.split(' ').forEach(function (w) { SKIP[w] = 1; });
  var SAME_BY = {};
  SAME.forEach(function (g) { g.forEach(function (w) { SAME_BY[w] = g; }); });
  // Spanish (lang.js): this script's words, and T() for the line under the box.
  var T = function (s, v) { return window.BackRoomLang ? BackRoomLang.t(s, v) : String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }); };
  (function es(n) {
    if (!window.BackRoomLang) { if (n < 100) setTimeout(function () { es(n + 1); }, 100); return; }
    BackRoomLang.add({
      'Search games': 'Buscar juegos', 'Clear search': 'Borrar búsqueda', '1 game matches.': 'Coincide 1 juego.',
      '{n} games match.': 'Coinciden {n} juegos.', 'No games match “{q}”.': 'Ningún juego coincide con “{q}”.', 'Clear the search': 'Borrar la búsqueda',
      '{old} is now {name}.': '{old} ahora se llama {name}.', 'Showing results for “{q}”.': 'Mostrando resultados de “{q}”.'
    });
  })(0);
  var phone = !!document.getElementById('lists');
  function navEl() { return document.querySelector(phone ? '.gnav' : '.br-games .gs-nav'); }
  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function folderOf(el) {   // the folder as it is, with dashes ('hush-pools')
    var a = el.querySelector('a[href*="/e63334287a3deaa3/"], a[href^="/boxed"]'); if (a) { var m = a.getAttribute('href').match(/\/([^\/]+)\/?$/); if (m) return m[1]; }
    var im = el.querySelector('img[src*="thumbs/"]'); if (im) { var n = im.getAttribute('src').match(/thumbs\/([^.\/]+)\./); if (n) return n[1]; }
    return '';
  }
  // A game's old names as searchable text: each one normalized and also run together ("hush pools hushpools"), so
  // typing an old name with or without its spaces finds it.
  function oldOf(folder) {
    return (OLD_NAMES[folder] || []).map(function (o) { var n = norm(o); return n + ' ' + n.replace(/ /g, ''); }).join(' ');
  }
  // Everything else a game is found by that its card doesn't show: its folder, old names, keywords and its name run
  // together ("smashdudes").
  function moreOf(folder, name) {
    var n = norm(name);
    return norm(folder) + ' ' + oldOf(folder) + ' ' + (KEYWORDS[folder] || '') + (n.indexOf(' ') > 0 ? ' ' + n.replace(/ /g, '') : '');
  }

  // ---- Typos ----
  // How many letters can be wrong (wrong, missing, extra or two swapped) for a typed word of this length.
  function allowed(n) { return n <= 3 ? 1 : n <= 5 ? 1 : 2; }
  // The edit distance between a and b (each swap of two letters next to each other counts as one), or max + 1 as
  // soon as it is sure to be more than max.
  function dist(a, b, max) {
    var la = a.length, lb = b.length; if (Math.abs(la - lb) > max) return max + 1;
    var pp = null, p = [], c, i, j;
    for (j = 0; j <= lb; j++) p[j] = j;
    for (i = 1; i <= la; i++) {
      c = [i]; var lo = i;
      for (j = 1; j <= lb; j++) {
        var v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1);
        c[j] = v; if (v < lo) lo = v;
      }
      if (lo > max) return max + 1;
      pp = p; p = c;
    }
    return p[lb];
  }
  // The words the search knows that are closest to w (none if nothing is close enough). A longer word whose start is
  // close also counts, so a typo in a word still being typed finds it ("slipst" for Slipstream, "shote" for shooter).
  function closest(w, vocab, other) {   // other: leave out w itself (a word some game has, that fits no game here)
    var max = allowed(w.length), best = max + 1, out = [];
    if (w.length < 3) return out;
    for (var k in vocab) {
      if (k.length < 3) continue;
      var d = dist(w, k, max);
      if (w.length >= 4 && k.length > w.length) d = Math.min(d, dist(w, k.slice(0, w.length), max) + 0.5);
      // three letters: only two of them swapped ("cra" for car), any other change is too many different words
      if (w.length === 3 && d >= 1 && !(k.length === 3 && k.split('').sort().join('') === w.split('').sort().join(''))) continue;
      if (d > max || (other && k === w)) continue;
      if (d < best) { best = d; out = [k]; } else if (d === best) out.push(k);
    }
    out.sort(function (a, b) { return vocab[b] - vocab[a]; });   // the most common first: it names the fix
    return out.slice(0, 12);
  }
  // A typed word's stand-ins: itself, and the words that mean the same (SAME), allowing a plural.
  function alts(w) {
    var g = SAME_BY[w] || (w.length > 3 && /s$/.test(w) && SAME_BY[w.slice(0, -1)]);
    return g ? [w].concat(g) : [w];
  }

  var css = document.createElement('style');
  css.textContent =
    // Stuck to the top of the window, like the bar of game types under it (kit.css puts the bar just under the box:
    // --gs-above, the box's height, set below), so the search is always right above the games while you scroll.
    '.gsearch{margin:0 0 16px;position:sticky;top:calc(8px + env(safe-area-inset-top,0px));z-index:9}' +
    'html.lay-editing .gsearch{position:relative;top:auto}' +
    '#lists~.gsearch,.wrap>.gsearch{margin:14px 0 0}' +
    '.gsearch label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}' +
    '.gsearch .gs-box{display:flex;align-items:center;gap:10px;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:0 8px 0 14px;min-height:50px;transition:border-color .15s,box-shadow .15s}' +
    '.gsearch .gs-box:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 22%,transparent)}' +
    '.gsearch svg{flex:0 0 auto;color:var(--ink-2)}' +
    '.gsearch input{flex:1;min-width:0;border:0;background:transparent;color:var(--ink);font:inherit;font-size:17px;padding:12px 0;outline:none}' +
    '.gsearch input::placeholder{color:var(--ink-2)}' +
    '.gsearch input::-webkit-search-cancel-button{display:none}' +
    '.gsearch .gs-x{flex:0 0 auto;width:36px;height:36px;border-radius:10px;border:0;background:transparent;color:var(--ink-2);font-size:22px;line-height:1;cursor:pointer}' +
    '.gsearch .gs-x:hover{background:color-mix(in srgb,var(--ink) 8%,transparent);color:var(--ink)}' +
    '.gsearch kbd{flex:0 0 auto;font:inherit;font-size:12px;color:var(--ink-2);border:1px solid var(--line);border-radius:6px;padding:2px 7px}' +
    '.gsearch .gs-msg{margin:6px 0 0;padding:5px 12px;font-size:14px;color:var(--ink-2);background:var(--panel);border:1px solid var(--line);border-radius:12px;width:fit-content;max-width:100%}' +
    '.gsearch .gs-msg button{font:inherit;color:var(--accent);background:none;border:0;padding:0;cursor:pointer;text-decoration:underline}' +
    '@media (pointer:coarse){.gsearch kbd{display:none}}' +
    '.gs-hide{display:none!important}';
  document.head.appendChild(css);

  var wrap = document.createElement('div'); wrap.className = 'gsearch'; wrap.setAttribute('role', 'search');
  wrap.innerHTML =
    '<label for="gsearch-q">Search games</label>' +
    '<div class="gs-box"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
    '<input id="gsearch-q" type="search" placeholder="Search games" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">' +
    '<kbd aria-hidden="true">/</kbd><button type="button" class="gs-x" aria-label="Clear search" hidden>×</button></div>' +
    '<p class="gs-msg" aria-live="polite" hidden></p>';
  var q = wrap.querySelector('input'), x = wrap.querySelector('.gs-x'), kb = wrap.querySelector('kbd'), msg = wrap.querySelector('.gs-msg');

  // Keep the box right in front of the row of game types. Edit layout (layout.js) moves the two as one piece. In case
  // any other script ever moves the box away each time it's put back, this gives up after a few tries in a row rather
  // than fight it on every frame (a fight like that once re-inserted the Online panel 50 times a second).
  var moves = [], gaveUp = false;
  function place() {
    var nav = navEl(); if (!nav || !nav.parentNode) return false;
    if (wrap.nextElementSibling === nav) return true;
    if (gaveUp && wrap.isConnected) return true;
    var t = Date.now(); moves = moves.filter(function (m) { return t - m < 3000; });
    if (moves.length >= 4 && wrap.isConnected) { gaveUp = true; return true; }
    moves.push(t);
    nav.parentNode.insertBefore(wrap, nav);
    return true;
  }

  // Each searchable item: its element, the text to search, and the blocks to hide when nothing in them matches.
  function items() {
    var out = [];
    if (phone) {
      document.querySelectorAll('.grid:not(.favs):not(.new) .tile').forEach(function (t) {   // not the copies in Favorites and New
        var grid = t.closest('.grid'), row = grid && grid.previousElementSibling, f = folderOf(t), nm = t.querySelector('.t strong');
        var txt = t.textContent + ' ' + (row && row.tagName === 'H3' ? row.textContent : '') + ' ' + modeOf(grid);
        out.push({ el: t, txt: norm(txt), more: moreOf(f, nm ? nm.textContent : ''), f: f, name: nm ? nm.textContent.trim() : '' });
      });
      archived(out);
    } else {
      document.querySelectorAll('.br-games section.gs:not(.gs-favs):not(.gs-new) article.gc, .br-games article.pz').forEach(function (c) {   // not the copies in Favorites (favorites.js) and New (newest.js)
        var s = c.closest('section.gs'), h = s && s.querySelector('h2'), f = folderOf(c), nm = c.querySelector('h3');
        var txt = c.textContent + ' ' + (h ? h.textContent : '');
        out.push({ el: c, txt: norm(txt), more: moreOf(f, nm ? nm.textContent : ''), f: f, name: nm ? nm.textContent.trim() : '' });
      });
      archived(out);
    }
    return out;
  }
  // The Archive's rows (archive.js), on both pages: labelled "archived", with their game type's heading.
  function archived(out) {
    document.querySelectorAll('.ga-box li.ga-it').forEach(function (r) {
      var g = r.closest('.ga-grp'), h = g && g.querySelector('.ga-h');
      var f = folderOf(r), nm = r.querySelector('.ga-nm');
      out.push({ el: r, txt: norm(r.textContent + ' archived archive ' + (h ? h.textContent : '')), more: moreOf(f, nm ? nm.textContent : ''), f: f, name: nm ? nm.textContent.trim() : '' });
    });
  }
  function hideEmptyArchive() {
    document.querySelectorAll('.ga-grp').forEach(function (g) { if (!g.querySelector('li.ga-it:not(.gs-hide)')) hide(g); });
    document.querySelectorAll('.ga-box').forEach(function (b) { if (!b.querySelector('li.ga-it:not(.gs-hide)')) hide(b); });
  }
  // Phone page: the mode (Cars, Puzzles…) a row belongs to is the nearest .mode heading before it.
  function modeOf(grid) {
    // its name only (h2), like the Back Room page's section names: its description would match every game in it
    for (var e = grid; e; e = e.previousElementSibling) if (e.classList && e.classList.contains('mode')) { var h = e.querySelector('h2'); return (h || e).textContent; }
    return '';
  }

  var hidden = [];
  function hide(el) { if (el && !el.classList.contains('gs-hide')) { el.classList.add('gs-hide'); hidden.push(el); } }
  function reset() { hidden.forEach(function (el) { el.classList.remove('gs-hide'); }); hidden = []; }

  function run() {
    // little words ("a", "the", "n", "game") would match nearly every game: they're skipped when other words are typed
    var words = norm(q.value).split(' ').filter(Boolean), big = words.filter(function (w) { return !SKIP[w]; });
    if (big.length) words = big;
    x.hidden = !q.value; kb.hidden = !!q.value;
    reset();
    if (!words.length) { msg.hidden = true; return; }
    var list = items(), n = 0, was = [];
    // Each typed word's stand-ins: the word itself, at the start of a word (so "race" finds racing, not "brace"), plus
    // its SAME words as whole words. When no game has any of them it's a typo: the closest whole words any game has
    // stand in instead, and the line under the box names them.
    var fixed = false, shown = [], vocab = null;
    function has(it, x, whole, more) { var t = ' ' + (more ? it.more : it.txt) + ' '; return t.indexOf(' ' + x + (whole ? ' ' : '')) >= 0; }
    function any(it, w, more) { return (w.part && has(it, w.part, false, more)) || w.whole.some(function (x) { return has(it, x, true, more); }); }
    var want = words.map(function (w) {
      // a word from SAME is a whole word too ("car" finds car games, not "cards"), plural allowed
      var a = SAME_BY[w] ? { part: '', whole: alts(w).concat([w + 's']) } : { part: w, whole: alts(w).slice(1) };
      if (list.some(function (it) { return any(it, a, false) || any(it, a, true); })) { shown.push(w); return a; }
      if (!vocab) {
        vocab = {};
        list.forEach(function (it) { (it.txt + ' ' + it.more).split(' ').forEach(function (k) { vocab[k] = (vocab[k] || 0) + 1; }); });
        Object.keys(SAME_BY).forEach(function (k) { if (!vocab[k]) vocab[k] = 1; });
      }
      var c = closest(w, vocab);
      if (!c.length) { shown.push(w); return a; }
      fixed = true; shown.push(c[0]);
      var out = [];
      c.forEach(function (k) { alts(k).forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); }); });
      return { part: '', whole: out };
    });
    function fits(it) { return words.every(function (w, i) { return any(it, want[i], false) || any(it, want[i], true); }); }
    // Nothing fits every word, though each is somewhere ("tower defence": defence is in another game's text): try each
    // word in turn with its closest other words as well, and keep the first that finds something.
    if (words.length > 1 && !list.some(fits)) {
      if (!vocab) { vocab = {}; list.forEach(function (it) { (it.txt + ' ' + it.more).split(' ').forEach(function (k) { vocab[k] = (vocab[k] || 0) + 1; }); }); }
      for (var i = 0; i < words.length; i++) {
        var c = closest(words[i], vocab, true); if (!c.length) continue;
        var keep = want[i], wh = keep.whole.slice();
        c.forEach(function (k) { alts(k).forEach(function (x) { if (wh.indexOf(x) < 0) wh.push(x); }); });
        want[i] = { part: keep.part, whole: wh };
        if (list.some(fits)) { fixed = true; shown[i] = c[0]; break; }
        want[i] = keep;
      }
    }
    list.forEach(function (it) {
      // it.txt is what the card shows; it.more is its folder, old names (OLD_NAMES) and keywords (KEYWORDS).
      var left = words.filter(function (w, i) { return !any(it, want[i], false); });
      var ok = words.every(function (w, i) { return any(it, want[i], false) || any(it, want[i], true); });
      if (!ok) { hide(it.el); return; }
      n++;
      // Found by an old name: say what it's called now (the old name the words matched, at most three notes).
      if (left.length && it.name && was.length < 3) {
        var o = (OLD_NAMES[it.f] || []).filter(function (x) { var k = norm(x), c = k.replace(/ /g, ''); return left.every(function (w) { return k.indexOf(w) >= 0 || c.indexOf(w) >= 0; }); }).pop();
        if (o && norm(o) !== norm(it.name)) was.push(T('{old} is now {name}.', { old: o, name: it.name }));
      }
    });
    if (phone) {
      document.querySelectorAll('.grid').forEach(function (g) {
        if (!g.querySelector('.tile:not(.gs-hide)')) { hide(g); var h = g.previousElementSibling; if (h && h.tagName === 'H3') hide(h); }
      });
      document.querySelectorAll('#lists .mode, .wrap > .mode, .ask-sm').forEach(hide);
      hideEmptyArchive();
    } else {
      document.querySelectorAll('.br-games section.gs').forEach(function (s) {
        if (!s.querySelector('article.gc:not(.gs-hide), article.pz:not(.gs-hide), li.ga-it:not(.gs-hide)')) hide(s);
        else s.querySelectorAll('.pz-wrap').forEach(function (w) { if (!w.querySelector('article.pz:not(.gs-hide)')) hide(w); });
      });
      document.querySelectorAll('.br-games .gs-ask-sm').forEach(hide);
      hideEmptyArchive();   // the puzzle-request note; the general ideas note stays
    }
    msg.hidden = false; msg.textContent = '';
    if (n) msg.textContent = (fixed ? T('Showing results for “{q}”.', { q: shown.join(' ') }) + ' ' : '') + (n === 1 ? T('1 game matches.') : T('{n} games match.', { n: n })) + (was.length ? ' ' + was.join(' ') : '');
    else {
      msg.append(T('No games match “{q}”.', { q: q.value.trim() }) + ' ');
      var b = document.createElement('button'); b.type = 'button'; b.textContent = T('Clear the search');
      b.addEventListener('click', clear); msg.append(b);
    }
  }
  function clear() { q.value = ''; run(); q.focus(); }

  q.addEventListener('input', run);
  q.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (q.value) { e.preventDefault(); clear(); } else q.blur(); } });
  x.addEventListener('click', clear);
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    if (!wrap.isConnected) return;
    e.preventDefault(); q.focus(); q.select();
  });

  // The bar of game types sticks just under the box (kit.css reads --gs-above from their shared parent).
  function above() { var p = wrap.parentNode; if (p && p.style) p.style.setProperty('--gs-above', Math.ceil(wrap.offsetHeight) + 'px'); }
  function start() {
    if (!place()) { setTimeout(start, 200); return; }
    above();
    if (window.ResizeObserver) new ResizeObserver(above).observe(wrap);
    // Keep the box in front of the row of game types if Edit layout moves it, and re-run a search when the phone
    // page's lists are rebuilt or new cards arrive.
    // Only what happens outside the box counts (its own "3 games match" line changing must not start another pass), and
    // a search is only run again when games were added or taken away, not when some other panel redraws.
    var busy = false, again = false;
    function inGames(n) { return !!(n && n.closest && n.closest('.br-games .gc-grid, .br-games .pz-grid, .ga-box, #lists')); }
    new MutationObserver(function (list) {
      var any = false;
      for (var i = 0; i < list.length; i++) {
        var m = list[i]; if (wrap.contains(m.target)) continue;
        any = true;
        if (inGames(m.target) && !(m.target.closest && m.target.closest('.onl, #party, #playingnow'))) again = true;
      }
      if (!any || busy) return; busy = true;
      requestAnimationFrame(function () { busy = false; place(); above(); if (again) { again = false; if (q.value) run(); } });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
