/*
 * The Archive (Back Room page, the home page's copy of it and the phone page; December 2026): every game we took off
 * the lists, as a compact list you scroll inside its own box, in its own tab at the end of the bar of game types,
 * grouped by game type. Each row is the game's phone thumbnail (small, lazy-loaded), its name, one line and a Play
 * link to its folder, which still opens the game with the player's saves (archived games keep their folders and data).
 *
 * WHICH GAMES: exactly the ones in ARCHIVED in feedback.js (window.BackRoomFeedback.archived, the "Ask for a game back"
 * menu). That one list decides; this file only adds each game's type and line (INFO below). So bringing a game back
 * (taking its row out of ARCHIVED, one of the steps in README: Archived Back Room games) takes it out of the Archive
 * too, with nothing to change here. A game archived later shows up as soon as it's added to ARCHIVED; give it a row
 * in INFO for its type and line (without one it's listed under Other, with no line).
 *
 * WHERE IT GOES: any element with data-archive is filled with the list (.ga-box). On the Back Room page that's the box
 * in section.gs-archive (its tab, data-go="gs-archive", is the last one; layout.js counts its .ga-it rows for the tab);
 * on the phone page its own script makes the Archive tab and the box (data-mode="archive") and opens a row's game in
 * its full-screen frame. The section's .gs-n and the phone tab's count are filled in here. The look is in kit.css
 * (5. the Archive list). gamesearch.js finds archived games too (by name, line, type or "archived"); while searching,
 * each row shows an "Archived" tag.
 *
 * Loaded with one <script defer> after feedback.js on the Back Room page and the phone page; the home page's reveal()
 * loads it too. It waits for feedback.js's list, which may load after it there. Nothing is saved or sent.
 */
(function () {
  if (window.BackRoomArchive) return;
  var me = document.currentScript;
  var BASE = (me && me.src ? new URL(me.src, location.href).pathname : '/e63334287a3deaa3/archive.js').replace(/[^/]*$/, '');

  // The game types, in the bar's order (the Back Room page's sections), and the heading of each group.
  var TYPES = [['cars', 'Cars'], ['shooters', 'Shooters'], ['parkour', 'Parkour'], ['partygames', 'Party games'],
    ['puzzles', 'Puzzles'], ['sports', 'Sports'], ['fighting', 'Fighting'], ['arcade', 'Arcade'], ['horror', 'Horror'], ['other', 'Other']];
  // Every game ever archived whose folder is still here, by folder: [type, one line]. Lines are the ones the game had on
  // the phone page or the Daily Puzzles page when it was taken off. Leave a row here when a game comes back (it's only
  // shown while the game is in ARCHIVED), so archiving it again needs nothing new.
  var INFO = {
    'kartwheel': ['cars', 'Eight racers, four tracks. Drift, boost and take the cup.'],
    'abyssal': ['puzzles', 'Name the rarest answer you can think of.'],
    'back-four': ['puzzles', 'Soccer: sixteen players, four hidden links.'],
    'crossbar': ['puzzles', 'Soccer: name a player for every square of the grid.'],
    'crosslet': ['puzzles', 'A pocket-sized crossword to fill in a minute or two.'],
    'deadline-day': ['puzzles', 'Soccer: name the player from a famous transfer.'],
    'forkful': ['puzzles', 'One chess puzzle a day: find the winning move.'],
    'fourcast': ['puzzles', 'Four words at once, nine guesses.'],
    'journeyman': ['puzzles', 'Soccer: follow a career club by club and name the player.'],
    'outline': ['puzzles', 'Name the country from its outline in six guesses.'],
    'overland': ['puzzles', 'Get from one country to another through the countries in between.'],
    'poopdle': ['puzzles', 'Turn today’s word into POOP, one letter at a time.'],
    'quartets': ['puzzles', 'Sort sixteen words into four secret groups of four.'],
    'scout-report': ['puzzles', 'Soccer: find the mystery player in eight guesses.'],
    'sleight': ['puzzles', 'One cryptic crossword clue a day, with hints if you need them.'],
    'stat-duel': ['puzzles', 'Soccer: caps or goals, is the next player higher or lower?'],
    'teamsheet': ['puzzles', 'Soccer: a famous starting XI with one name missing.'],
    'top-bins': ['puzzles', 'Soccer: name the whole list before the clock runs out.'],
    'unfurl': ['puzzles', 'Name the country from its flag, uncovered tile by tile.'],
    'warmer': ['puzzles', 'Find the secret word by getting warmer.'],
    'flickerwood': ['arcade', 'A maze chase by moonlight: gather pollen, outfly four night critters.'],
    'hail-mary': ['sports', 'Pixel football for two. Call a play and throw it deep.'],
    'halfsky': ['arcade', 'Two runners, two thumbs: the sun below, the moon upside down above.'],
    'patchwork-tower': ['arcade', 'Fix the windows while a gargoyle kicks bricks at you.'],
    'quarry': ['arcade', 'Dig, craft and build in an endless block world.'],
    'starhop': ['arcade', 'One tap to slingshot from planet to planet.'],
    'tidewick': ['arcade', 'A rainy-harbour platformer: stomp, jump, and get past the Tollkeeper.']
  };

  // Spanish (lang.js): this file's words.
  (function es(n) {
    if (!window.BackRoomLang) { if (n < 100) setTimeout(function () { es(n + 1); }, 100); return; }
    BackRoomLang.add({
      'Archive': 'Archivo', 'Other': 'Otros', 'Archived': 'Archivado', 'Play': 'Jugar', 'Archived games': 'Juegos archivados',
      'Every game we took off the lists. They still open, with your saves.': 'Todos los juegos que sacamos de las listas. Todavía se abren, con tu progreso.',
      '{n} archived games': '{n} juegos archivados', '1 archived game': '1 juego archivado', 'Nothing is archived right now.': 'No hay nada archivado ahora.',
      'Eight racers, four tracks. Drift, boost and take the cup.': 'Ocho corredores, cuatro pistas. Derrapa, acelera y llévate la copa.',
      'Name the rarest answer you can think of.': 'Di la respuesta más rara que se te ocurra.',
      'Soccer: sixteen players, four hidden links.': 'Fútbol: dieciséis jugadores, cuatro conexiones ocultas.',
      'Soccer: name a player for every square of the grid.': 'Fútbol: nombra un jugador para cada casilla de la cuadrícula.',
      'A pocket-sized crossword to fill in a minute or two.': 'Un crucigrama de bolsillo para completar en un minuto o dos.',
      'Soccer: name the player from a famous transfer.': 'Fútbol: adivina el jugador por un fichaje famoso.',
      'One chess puzzle a day: find the winning move.': 'Un problema de ajedrez al día: encuentra la jugada ganadora.',
      'Four words at once, nine guesses.': 'Cuatro palabras a la vez, nueve intentos.',
      'Soccer: follow a career club by club and name the player.': 'Fútbol: sigue una carrera club por club y nombra al jugador.',
      'Name the country from its outline in six guesses.': 'Adivina el país por su silueta en seis intentos.',
      'Get from one country to another through the countries in between.': 'Ve de un país a otro pasando por los países que hay en medio.',
      'Turn today’s word into POOP, one letter at a time.': 'Convierte la palabra de hoy en POOP, una letra a la vez.',
      'Sort sixteen words into four secret groups of four.': 'Ordena dieciséis palabras en cuatro grupos secretos de cuatro.',
      'Soccer: find the mystery player in eight guesses.': 'Fútbol: encuentra al jugador misterioso en ocho intentos.',
      'One cryptic crossword clue a day, with hints if you need them.': 'Una pista de crucigrama críptico al día, con ayudas si las necesitas.',
      'Soccer: caps or goals, is the next player higher or lower?': 'Fútbol: partidos o goles, ¿el siguiente jugador tiene más o menos?',
      'Soccer: a famous starting XI with one name missing.': 'Fútbol: un once inicial famoso al que le falta un nombre.',
      'Soccer: name the whole list before the clock runs out.': 'Fútbol: nombra toda la lista antes de que se acabe el tiempo.',
      'Name the country from its flag, uncovered tile by tile.': 'Adivina el país por su bandera, descubierta casilla por casilla.',
      'Find the secret word by getting warmer.': 'Encuentra la palabra secreta acercándote cada vez más.',
      'A maze chase by moonlight: gather pollen, outfly four night critters.': 'Una persecución en un laberinto a la luz de la luna: junta polen y escapa de cuatro bichos nocturnos.',
      'Pixel football for two. Call a play and throw it deep.': 'Fútbol americano pixelado para dos. Elige una jugada y lanza largo.',
      'Two runners, two thumbs: the sun below, the moon upside down above.': 'Dos corredores, dos pulgares: el sol abajo y la luna boca abajo arriba.',
      'Fix the windows while a gargoyle kicks bricks at you.': 'Arregla las ventanas mientras una gárgola te patea ladrillos.',
      'Dig, craft and build in an endless block world.': 'Cava, fabrica y construye en un mundo de bloques sin fin.',
      'One tap to slingshot from planet to planet.': 'Un toque para saltar de planeta en planeta como con una honda.',
      'A rainy-harbour platformer: stomp, jump, and get past the Tollkeeper.': 'Plataformas en un puerto lluvioso: pisa, salta y supera al Guardián del Peaje.'
    });
  })(0);
  function T(s, v) { return window.BackRoomLang ? BackRoomLang.t(s, v) : String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }); }

  // The archived games now, from feedback.js's ARCHIVED: [{id, name, type, line, puzzle}], in the bar's order of types
  // and by name inside each.
  function games() {
    var a = window.BackRoomFeedback && Array.isArray(BackRoomFeedback.archived) ? BackRoomFeedback.archived : [];
    var order = TYPES.map(function (t) { return t[0]; }), seen = {};
    return a.filter(function (g) { return g && /^[a-z0-9-]{1,48}$/.test(g[0]) && !seen[g[0]] && (seen[g[0]] = 1); }).map(function (g) {
      var i = INFO[g[0]] || ['other', ''];
      return { id: g[0], name: String(g[1] || g[0]), type: order.indexOf(i[0]) >= 0 ? i[0] : 'other', line: i[1], puzzle: !!g[2] };
    }).sort(function (x, y) { return order.indexOf(x.type) - order.indexOf(y.type) || x.name.localeCompare(y.name); });
  }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function render(box) {
    var list = games();
    box.textContent = '';
    box.classList.add('ga-box');
    box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Archived games'); box.tabIndex = 0;   // scrolls with the keys too
    if (!list.length) { box.appendChild(el('p', 'ga-none', 'Nothing is archived right now.')); return 0; }
    TYPES.forEach(function (t) {
      var mine = list.filter(function (g) { return g.type === t[0]; });
      if (!mine.length) return;
      var grp = el('div', 'ga-grp gs-' + t[0]); grp.setAttribute('data-type', t[0]);
      var h = el('h3', 'ga-h'); h.appendChild(el('span', '', t[1]));
      var n = el('span', 'ga-hn', String(mine.length)); n.setAttribute('data-noi18n', ''); h.appendChild(n);
      var ul = el('ul', 'ga-list'); ul.setAttribute('aria-label', t[1]);
      mine.forEach(function (g) {
        var li = el('li', 'ga-it'); li.setAttribute('data-game', g.id);
        var a = el('a', 'ga-a'); a.href = BASE + g.id + '/'; a.setAttribute('data-name', g.name);
        var img = el('img'); img.loading = 'lazy'; img.decoding = 'async'; img.alt = ''; img.width = 112; img.height = 70;
        img.src = BASE + 'm/thumbs/' + g.id + '.jpg';   /* loading before src: a closed tab's pictures wait until it opens */
        img.addEventListener('error', function () { img.style.visibility = 'hidden'; });
        var t2 = el('span', 'ga-t'), nm = el('strong', 'ga-nm', g.name);
        nm.setAttribute('data-noi18n', '');
        t2.appendChild(nm);
        var tag = el('span', 'ga-tag', 'Archived'); t2.appendChild(tag);
        if (g.line) t2.appendChild(el('span', 'ga-ln', g.line));
        var go = el('span', 'ga-go'); go.setAttribute('aria-hidden', 'true'); go.appendChild(el('span', '', 'Play'));
        a.append(img, t2, go); li.appendChild(a); ul.appendChild(li);
      });
      grp.append(h, ul); box.appendChild(grp);
    });
    return list.length;
  }

  function fill() {
    var boxes = document.querySelectorAll('[data-archive]'), n = 0;
    Array.prototype.forEach.call(boxes, function (b) { n = render(b); });
    var txt = n === 1 ? T('1 archived game') : T('{n} archived games', { n: n });
    // the Back Room page's section heading (its tab's count comes from layout.js), and the phone page's tab and heading
    document.querySelectorAll('section.gs-archive .gs-n, .mode.gs-archive .n').forEach(function (e) { e.textContent = txt; });
    var sm = document.querySelector('#mt-archive small'); if (sm) sm.textContent = String(n);
    return boxes.length;
  }

  var tries = 0;
  function start() {
    if (!window.BackRoomFeedback) { if (++tries < 150) setTimeout(start, 100); else fill(); return; }   // feedback.js not there after 15 s: show what we can
    if (!fill() && tries++ < 150) setTimeout(start, 100);   // the home page's copy: the section may not be in yet
  }
  window.BackRoomArchive = { info: INFO, types: TYPES, games: games, refresh: fill };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
