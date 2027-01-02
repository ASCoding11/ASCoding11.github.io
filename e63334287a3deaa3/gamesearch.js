/*
 * Finding a game (Back Room): the search box above the bar of game types, with suggestions as you type, and the All tab.
 *
 * Loaded with one <script defer> line on the Back Room page and the phone page, and by the home page's reveal() (which
 * copies the Back Room's games but doesn't run its scripts). How a search is matched (typos, joined-up words, words that
 * mean the same, the order of the results) is /gamefind.js, shared with the public Games page; this file loads it if the
 * page hasn't. This file knows the games and draws things.
 *
 * The search box. It sits right before the bar of game types (.gs-nav on the Back Room page, .gnav on the phone page)
 * and sticks to the top of the window with the bar stuck right under it. Edit layout (layout.js) can move that bar, so a
 * MutationObserver puts the box back in front of it whenever it moves. Two things happen as you type:
 *   - Suggestions drop down under the box: the best matches first, with their picture. The Up and Down keys move through
 *     them, Enter (or a tap) plays the one picked out, Esc closes them. On a phone the keyboard's Search key puts the
 *     keyboard away and leaves the games found on the page. "See all" does the same with a mouse.
 *   - The page under it shows only the games that match, in their own sections: the cards, puzzle tiles and Archive rows
 *     that don't match are hidden (.gs-hide), and so are sections, rows and headings left with nothing in them.
 *     Clearing the box (×, Esc twice, or deleting the text) or picking a tab puts the page back exactly as it was.
 * With no match it says so and offers the game types. "/" anywhere on the page (outside a text box) jumps to the box.
 *
 * The All tab: every game on the lists, A to Z, in small tiles, in any element with data-allgames (the Back Room page's
 * section.gs-all, the phone page's own box). It is made from the cards or tiles already on the page, plus EXTRA (this
 * site's games that live outside the Back Room folder and have no card there), so a new game shows up by itself. The
 * buttons over it narrow it down by how a game is played (HOW). Archived games aren't in it: they have their own tab.
 *
 * What to add for a new game, all by its folder: its search words in KEYWORDS and how it's played in HOW. Without them it
 * is still found by its name, type, badge and chips. When you rename a game, add its old name to OLD_NAMES.
 *
 * Nothing is saved or sent: the text lives only in the box. Styles are added by this file, built on the page's own
 * colours (--panel, --line, --ink, --ink-2, --accent), so it fits both pages in light and dark.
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
    'blacktie': ['Riviera Protocol', 'Black Tie'],       // Agent 00X
    'bunkfall': ['Bunkfall'],                    // Bed Battles
    'coil': ['Coil'],                            // Slither Snake
    'drop-zone': ['Driftfall'],                  // Battle Royale
    'ebbwork': ['Ebbwork'],                      // Flood Crew
    'fairwild': ['Fairwild'],                    // Golf Tour
    'flipline': ['Flipline', 'Chromeline'],      // Flip Rider
    'hemlock': ['Hemlock', 'Hunger Trials'],     // Starving Trials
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
    'gearhead': ['Gearhead'],                               // Idle Garage Tycoon
    'heartwood': ['Heartwood'],                             // Idle Woodshop Tycoon
    'ironveil': ['Ironveil', 'Midnight Ops'],               // WWII: Frontline
    'ironwing': ['Ironwing'],                               // WWII: Ironwing
    'motherlode': ['Motherlode'],                           // Idle Mine Tycoon
    'slickwater': ['Slickwater'],                           // Grand Burglary
    'warzone': ['WWII: Frontline Versus', 'Warzone', 'WWII Frontline: Warzone']        // WWII Frontline: Crossroads
  };
  // Words players search for that a game's card doesn't say, by folder like OLD_NAMES. Plain words in lower case, no other
  // games' names (those go in LIKE), and what the game is first: the first words count a little more. When you add a game,
  // add a line here.
  var KEYWORDS = {
    'slickwater': 'open world heist crime city driving police chase stealth robbery new york manhattan missions story cars',
    'drift': 'drifting racing cars slide sideways tuning garage driving',
    'slipstream': 'racing formula open wheel grand prix track circuit f1 driving sports',
    'paddock': 'racing cars circuit track driving simulator time trial ghost',
    'boostball': 'rocket soccer football sports ball driving jump flying',
    'rampline': 'stunt jumps ramps racing track builder editor time trial driving',
    'flipline': 'bike motorbike motorcycle flip tricks stunts one button',
    'rumble-karts': 'kart karts racing battle weapons driving bumper',
    'shell-crackers': 'eggs fps guns first person shooting',
    'backrooms-1v1': 'build fight building pvp fps guns teams red blue',
    'drop-zone': 'battle royale br last one standing building loot storm fps guns',
    'blockstorm': 'blocky blocks fps guns pixel',
    'longhunt': 'sniper snipe sniping hunting hunt animals deer rifle scope wildlife shooting guns',
    'blacktie': 'spy spies secret agent stealth sneak shooting guns third person missions car chase helicopter italy open world',
    'ironwing': 'ww2 wwii world war two second world war planes airplanes plane flying fly flight dogfight fighter pilot carrier navy ships bomb air combat campaign missions',
    'ironveil': 'ww2 wwii world war two army soldier soldiers shooting guns military normandy campaign missions',
    'longspur': 'western cowboy cowboys wild west horse horses riding sheriff outlaw outlaws open world gunslinger shooting guns story',
    'warzone': 'ww2 wwii world war two army soldier soldiers shooting guns military team deathmatch strongpoints bots',
    'stormrig': 'flying suit fly flight armour armor robot mech machine story campaign adventure action shooter hero storm sea lighthouse',
    'hemlock': 'survival survive forest woods wilderness battle royale last one standing sword axe spear bow archery fighting bots hide climb',
    'sky-duel': 'planes airplanes jets flying dogfight air missiles 1v1',
    'updraft': 'obby climb climbing tower jump platformer parkour',
    'tumble-trials': 'knockout obstacle course beans party falling',
    'turbo-trail': 'obby speedrun levels timer platformer parkour jump',
    'spire': 'obby tower climb race parkour platformer jump',
    'swaphop': 'obby blocks swap switch colors colours platformer parkour levels timer jump',
    'threeline': 'swing swinging grapple rope city rooftops climb wall run parkour story campaign chapters action fight hero free swing',
    'asteroid-run': 'space runner endless tunnel gravity running',
    'rollaway': 'ball rolling downhill endless runner neon',
    'escapade': 'escape room obby keys rooms puzzle',
    'chromaflage': 'hide seek hiding camouflage paint colour color',
    'odd-one-out': 'prop hunt hide seek hiding disguise hunters',
    'showdown': 'poker cards card game holdem casino chips betting',
    'puffer-party': 'words category party pufferfish',
    'say-squish': 'photo picture camera selfie pose group funny bots party beans',
    'keyed-up': 'typing type speed test wpm words per minute keyboard race handicap',
    'putterby': 'mini golf minigolf putt putting sports',
    'sketchy': 'draw drawing guess pictures art',
    'stackfall': 'falling blocks tetromino lines sand',
    'melon-merge': 'fruit merge watermelon drop physics',
    '2048': 'numbers tiles slide merge math',
    'gridpop': 'blocks grid lines block puzzle',
    'smooshery': 'merge combine mix craft create elements discover collect clay alchemy puzzle relaxing',
    'coil': 'snake worm slither grow io',
    'lunge-line': 'sword swords fencing duel pixel fighting 1v1',
    'kerfuffle': 'fighting fighter platform fighter brawl brawler knockback',
    'beatvault': 'rhythm music beat jump one button geometry cube',
    'halfsky': 'runner two runners endless sun moon',
    'lanternhold': 'tower defense td towers waves strategy coop',
    'bunkfall': 'bed wars beds bridge islands pvp teams',
    'windrow': 'leaves leaf rake blower relaxing cleaning chill',
    'ebbwork': 'flood water pumps plumbing fixing',
    'rimshot': 'basketball hoops streetball dunk sports 1v1',
    'tread-duel': 'tanks tank shooting bounce top down 1v1',
    'ringout': 'sumo wrestling push shove pushing 1v1',
    'groundbreaker': 'superhero super hero powers flying fly punch beat em up story campaign city destruction action',
    'glidepuck': 'air hockey hockey puck table sports 1v1',
    'sandspike': 'volleyball beach volley sports 1v1',
    'blitzline': 'american football gridiron quarterback touchdown sports',
    'pitchside': 'soccer football futbol sports goals',
    'fastbreak': 'basketball hoops 3v3 sports',
    'fairwild': 'golf golfing sports clubs courses',
    'ski': 'skiing snow mountain downhill tricks flips spins jumps winter sports freestyle',
    'surf': 'surfing waves ocean sea beach barrel tricks spins water sports',
    'skate': 'skateboarding skateboard skater skatepark tricks combo kickflip sports',
    'hush-pools': 'horror scary creepy pools liminal stealth quiet',
    'thunderwake': 'viking vikings norse myth mythology thor hammer lightning serpent giants story adventure action campaign single player survival',
    'roadhop': 'road crossing cross street traffic frog hop hopper jump cars trains animals endless arcade race',
    'crosswind': 'flight simulator plane airplane aeroplane pilot flying airliner cockpit landing airport',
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
    'boxed': 'math maths contest problems amc aime olympiad numbers team',
    'daily': 'daily puzzles streak today',
    // The Archive's
    'kartwheel': 'kart karts racing drift',
    'abyssal': 'rare answers trivia words',
    'back-four': 'soccer football players groups',
    'crossbar': 'soccer football players grid',
    'crosslet': 'crossword crosswords mini words',
    'deadline-day': 'soccer football transfers players',
    'fourcast': 'word guess four words letters',
    'journeyman': 'soccer football career clubs players',
    'outline': 'countries country geography map shape',
    'overland': 'countries country geography map borders',
    'quartets': 'word groups categories connect sorting',
    'scout-report': 'soccer football players guess',
    'sleight': 'cryptic crossword clue words',
    'stat-duel': 'soccer football higher lower stats',
    'teamsheet': 'soccer football lineup players',
    'top-bins': 'soccer football lists players',
    'unfurl': 'flags flag countries country geography',
    'warmer': 'word meaning guess hot cold',
    'flickerwood': 'maze chase night',
    'hail-mary': 'american football pixel sports',
    'patchwork-tower': 'climbing fixing windows',
    'quarry': 'blocks building mining crafting sandbox survival',
    'starhop': 'space planets one button',
    'tidewick': 'platformer jumping levels'
  };
  // Other companies' games that players type here, by the folder of ours that's closest: the search then shows ours, under
  // a line saying we don't have the other one (gamefind.js: like). Only when nothing of ours matches. Lower case, the
  // closest first; leave a game out when we have nothing like it. Kept apart from KEYWORDS so the public Games page,
  // whose words come from there, never carries these names.
  var LIKE = {
    'drop-zone': ['fortnite', 'pubg', 'apex legends', 'free fire'],
    'backrooms-1v1': ['1v1 lol', 'just build', 'fortnite'],
    'shell-crackers': ['shell shockers', 'krunker', 'counter strike', 'csgo'],
    'blockstorm': ['call of duty', 'cod', 'valorant', 'overwatch', 'krunker', 'counter strike', 'csgo', 'pixel gun'],
    'sky-duel': ['ace combat', 'war thunder'],
    'longhunt': ['thehunter', 'deer hunter', 'big buck hunter'],
    'blacktie': ['hitman', 'uncharted'],
    'ironwing': ['war thunder', 'ace combat'],
    'ironveil': ['call of duty', 'medal of honor', 'battlefield'],
    'stormrig': ['anthem', 'titanfall', 'armored core'],
    'slipstream': ['forza', 'gran turismo', 'need for speed'],
    'slickwater': ['gta', 'grand theft auto', 'payday'],
    'rumble-karts': ['mario kart', 'smash karts'],
    'kartwheel': ['mario kart'],
    'boostball': ['rocket league'],
    'rampline': ['trackmania', 'hot wheels'],
    'flipline': ['moto x3m', 'bike race'],
    'updraft': ['only up', 'getting over it', 'roblox'],
    'spire': ['roblox', 'tower of hell'],
    'turbo-trail': ['roblox'],
    'swaphop': ['roblox'],
    'tumble-trials': ['fall guys', 'stumble guys'],
    'asteroid-run': ['run 3', 'subway surfers', 'temple run'],
    'rollaway': ['slope game', 'going balls'],
    'showdown': ['world series of poker', 'zynga poker'],
    'keyed-up': ['typeracer', 'type racer', 'nitro type', 'monkeytype', 'typing club'],
    'puffer-party': ['bomb party', 'jklm', 'jackbox', 'scattergories'],
    'sketchy': ['skribbl', 'skribbl io', 'pictionary', 'gartic phone', 'jackbox'],
    'stackfall': ['tetris', 'sandtris'],
    'melon-merge': ['suika', 'suika game', 'watermelon game'],
    'gridpop': ['block blast', 'woodoku'],
    'smooshery': ['little alchemy', 'infinite craft', 'doodle god'],
    'hunch': ['wordle'],
    'poopdle': ['weaver'],
    'nearword': ['contexto', 'semantle'],
    'trivium': ['trivia crack', 'jeopardy', 'sporcle'],
    'mainstream': ['family feud'],
    'hotspot': ['geoguessr', 'globle', 'worldle'],
    'outline': ['worldle'],
    'overland': ['travle'],
    'quartets': ['connections'],
    'fastbreak': ['nba 2k', 'nba jam', 'basketball stars'],
    'rimshot': ['basketball stars', 'dunkers', 'nba 2k'],
    'blitzline': ['madden', 'retro bowl', 'nfl'],
    'pitchside': ['fifa', 'ea fc', 'eafc'],
    'fairwild': ['pga tour', 'wii golf'],
    'lunge-line': ['nidhogg'],
    'kerfuffle': ['smash bros', 'super smash bros', 'brawlhalla', 'street fighter', 'mortal kombat'],
    'bunkfall': ['minecraft', 'hypixel'],
    'quarry': ['minecraft', 'terraria'],
    'tread-duel': ['tank trouble', 'wii tanks'],
    'coil': ['slither io', 'agar io'],
    'turf': ['paper io', 'splix io'],
    'beatvault': ['geometry dash', 'beat saber'],
    'lanternhold': ['bloons', 'btd6', 'plants vs zombies', 'kingdom rush', 'clash royale'],
    'windrow': ['powerwash simulator'],
    'hush-pools': ['phasmophobia'],
    'crosswind': ['microsoft flight simulator', 'flight sim', 'x plane', 'geofs'],
    'thunderwake': ['god of war', 'assassins creed valhalla', 'hellblade'],
    'stringwatch': ['fnaf', 'five nights at freddys'],
    'backrooms-escape': ['granny', 'poppy playtime', 'slenderman']
  };
  // How each game is played, by folder: o online with other people, s made for one player (or fine alone), 2 two players on
  // one computer, c co-op, d a daily puzzle. For the All tab's buttons and for searches like "2 player" or "co-op".
  // A game with no line here goes by its card's chips.
  var HOW = {
    'slipstream': 'o', 'paddock': 's', 'boostball': 'o', 'rampline': 's', 'flipline': 's', 'rumble-karts': 'o', 'keyed-up': 'os', 'drift': 'os', 'slickwater': 's',
    'shell-crackers': 'o', 'backrooms-1v1': 'o', 'drop-zone': 'o', 'blockstorm': 'o', 'sky-duel': 'o', 'longhunt': 's', 'blacktie': 's', 'ironwing': 's', 'warzone': 's', 'ironveil': 's', 'longspur': 's', 'stormrig': 's', 'hemlock': 's',
    'updraft': 'os', 'tumble-trials': 'o', 'turbo-trail': 'os', 'spire': 'os', 'asteroid-run': 's', 'rollaway': 's', 'escapade': 'os', 'swaphop': 's', 'threeline': 's',
    'chromaflage': 'o', 'odd-one-out': 'o', 'showdown': 'o', 'puffer-party': 'o', 'putterby': 'o', 'sketchy': 'o', 'say-squish': 's',
    'deepword': 'od', 'trivium': 'od', 'nearword': 'sd', 'hotspot': 'sd', 'ninefold': 'sd', 'hunch': 'sd', 'poopdle': 'sd',
    'forkful': 'sd', 'mainstream': 'sd', 'thereabouts': 'sd', 'yardstick': 'sd',
    'stackfall': 's', 'melon-merge': 's', '2048': 's', 'gridpop': 's', 'smooshery': 's',
    'rimshot': 'o2', 'glidepuck': 'o2', 'sandspike': 'o2', 'blitzline': 's', 'pitchside': 's', 'fastbreak': 's', 'fairwild': 'o', 'ski': 's', 'surf': 's', 'skate': 's',
    'lunge-line': 'o2', 'kerfuffle': 'o2', 'bunkfall': 'o', 'tread-duel': 'o2', 'ringout': 'o2', 'groundbreaker': 's',
    'coil': 'o', 'beatvault': 's', 'halfsky': 's', 'lanternhold': 'osc', 'windrow': 's', 'ebbwork': 's',
    'hush-pools': 'osc', 'stringwatch': 's', 'backrooms-escape': 's', 'crosswind': 's', 'thunderwake': 's', 'roadhop': 'os2',
    'hype-cycle-exchange': 's', 'boxed': 'sd'
  };
  var HOW_WORDS = { o: 'online multiplayer', s: 'solo', 2: '2p local', c: 'coop', d: 'daily puzzle' };
  // This site's games that aren't in the Back Room folder: [folder, name, line, type, address]. Added to the All tab (and
  // so to the search) on a page that has no card or tile for them.
  var EXTRA = [
    ['hype-cycle-exchange', 'Hype Cycle Exchange', 'A stock market game: trade the rumors, beat the index.', 'arcade', '/hype-cycle-exchange/'],
    ['boxed', 'Boxed', 'Competition math: five problems a day, practice, or a live round for your team.', 'puzzles', '/boxed/']
  ];
  // The game types' names, for the tiles and suggestions (lang.js puts them in Spanish).
  var TYPES = { cars: 'Cars', shooters: 'Shooters', parkour: 'Parkour', partygames: 'Party games', puzzles: 'Puzzles', sports: 'Sports', fighting: 'Fighting', arcade: 'Arcade', horror: 'Horror' };

  // Spanish (lang.js): this script's words, and T() for the lines put together here.
  var T = function (s, v) { return window.BackRoomLang ? BackRoomLang.t(s, v) : String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }); };
  (function es(n) {
    if (!window.BackRoomLang) { if (n < 100) setTimeout(function () { es(n + 1); }, 100); return; }
    BackRoomLang.add({
      'Search games': 'Buscar juegos', 'Clear search': 'Borrar búsqueda', '1 game matches.': 'Coincide 1 juego.',
      '{n} games match.': 'Coinciden {n} juegos.', 'No games match “{q}”.': 'Ningún juego coincide con “{q}”.', 'Clear the search': 'Borrar la búsqueda',
      'Showing results for “{q}”.': 'Mostrando resultados de “{q}”.', 'No game has all of those words. The closest:': 'Ningún juego tiene todas esas palabras. Los más parecidos:',
      'We don’t have “{q}”. Our closest:': 'No tenemos “{q}”. Lo más parecido:', 'Games found': 'Juegos encontrados', 'was {old}': 'antes {old}', 'See all {n} games': 'Ver los {n} juegos', 'Enter': 'Intro', 'Archived': 'Archivado',
      'Look through a type instead:': 'Mira un tipo de juego:',
      'All': 'Todos', 'All games': 'Todos los juegos', 'Every ASCoding game, A to Z. Pick how you want to play.': 'Todos los juegos de ASCoding, de la A a la Z. Elige cómo quieres jugar.',
      'How do you want to play?': '¿Cómo quieres jugar?', 'Every game': 'Todos', 'Online with friends': 'En línea con amigos', 'Solo': 'Solo',
      'Two on one computer': 'Dos en una computadora', 'Co-op': 'Cooperativo', 'Daily': 'Diarios',
      'Party games': 'Juegos de fiesta', 'Sports': 'Deportes', 'Fighting': 'Peleas',
      'Basketball, soccer, football, volleyball, air hockey, golf big and mini, skiing, surfing and skateboarding.': 'Básquet, fútbol, fútbol americano, vóley, hockey de aire, golf grande y mini, esquí, surf y skate.',
      'Swords, sumo, tanks, platform brawls, team bed battles and a Norse saga.': 'Espadas, sumo, tanques, peleas en plataformas, batallas de camas por equipos y una saga nórdica.',
      'Quick games with a joystick feel: a snake arena, two one-button runners, tower defense, a garden to sweep, a flood to clear and a road to hop across.':
        'Juegos rápidos con sensación de joystick: una arena de serpientes, dos juegos de correr con un botón, defensa de torres, un jardín que barrer y una inundación que despejar.',
      'Snakes, runners, tower defense and more.': 'Serpientes, carreras, defensa de torres y más.',
      'On the court, the field and the green': 'En la cancha, el campo y el green', 'Duels, brawls and battles': 'Duelos, peleas y batallas', 'Snakes, runners and more': 'Serpientes, carreras y más',
      'A stock market game: trade the rumors, beat the index.': 'Un juego de bolsa: opera con los rumores y supera al índice.',
      'Competition math: five problems a day, practice, or a live round for your team.': 'Matemáticas de competencia: cinco problemas al día, práctica o una ronda en vivo para tu equipo.'
    });
  })(0);

  var BASE = '/e63334287a3deaa3/';
  var phone = !!document.getElementById('lists');
  var touch = false; try { touch = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches; } catch (e) {}
  function navEl() { return document.querySelector(phone ? '.gnav' : '.br-games .gs-nav'); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  // An element's text with a space between its parts, so a "New" badge doesn't run into the word after it.
  function txt(root) {
    if (!root) return '';
    var out = [], tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) out.push(tw.currentNode.data);
    return out.join(' ').replace(/\s+/g, ' ').trim();
  }

  // ---- The games on the page ----
  // [{ el, id, name, type, kind, line, text, href, archived, extra }], in the page's own order: cards and puzzle tiles on
  // the Back Room page, tiles on the phone page, the Archive's rows, and the EXTRA games' tiles in the All tab.
  // Copies (Favorites, New) are left out.
  function folderOf(path) { var m = /\/([a-z0-9-]+)\/?(?:[?#].*)?$/i.exec(path || ''); return m ? m[1] : ''; }
  function games() {
    var out = [], have = {};
    function push(g) { out.push(g); have[g.id] = 1; }
    if (phone) {
      document.querySelectorAll('.grid:not(.favs):not(.new) .tile').forEach(function (t) {
        var im = t.querySelector('img[src*="thumbs/"]'), m = im && /thumbs\/([^.\/]+)\./.exec(im.getAttribute('src')), g = t.closest('.grid'), row = g && g.previousElementSibling;
        push({ el: t, id: m ? m[1] : '', name: txt(t.querySelector('.t strong')), type: g ? g.getAttribute('data-mode') : '', kind: '',
          line: txt(t.querySelector('.ln')), text: row && row.tagName === 'H3' ? row.textContent : '', href: t.getAttribute('data-path') });
      });
    } else {
      document.querySelectorAll('.br-games section.gs:not(.gs-favs):not(.gs-new):not(.gs-all) article.gc, .br-games article.pz').forEach(function (c) {
        var s = c.closest('section.gs'), t = s && /(?:^|\s)gs-([a-z0-9-]+)/.exec(s.className), a = c.querySelector('.actions a[href], a[href]');
        var kind = txt(c.querySelector('.gc-genre')) + ' ' + txt(c.querySelector('.gc-chips'));
        push({ el: c, id: a ? folderOf(a.getAttribute('href')) : '', name: txt(c.querySelector('h3')), type: t ? t[1] : '', kind: kind,
          line: txt(c.querySelector('.gc-blurb, .pz-t p')), text: txt(c.querySelector('.gc-info')), href: a ? a.getAttribute('href') : '' });
      });
    }
    document.querySelectorAll('.ga-box li.ga-it').forEach(function (r) {
      var g = r.closest('.ga-grp'), a = r.querySelector('a[href]');
      push({ el: r, id: r.getAttribute('data-game') || '', name: txt(r.querySelector('.ga-nm')), type: g ? g.getAttribute('data-type') : '', kind: 'archived archive',
        line: txt(r.querySelector('.ga-ln')), text: '', href: a ? a.getAttribute('href') : '', archived: true });
    });
    EXTRA.forEach(function (x) {
      if (have[x[0]]) return;
      push({ el: document.querySelector('.al-box [data-extra="' + x[0] + '"]'), id: x[0], name: x[1], type: x[3], kind: '', line: T(x[2]), text: '', href: x[4], extra: true });
    });
    return out;
  }
  function howOf(g) {
    if (HOW[g.id]) return HOW[g.id];
    var k = ' ' + g.kind.toLowerCase() + ' ';
    return (/ online(?! board)/.test(k) ? 'o' : '') + (/ solo /.test(k) ? 's' : '') + (/ local 2p /.test(k) ? '2' : '') + (/ co-op /.test(k) ? 'c' : '');
  }

  var css = document.createElement('style');
  css.textContent =
    // Stuck to the top of the window, like the bar of game types under it (kit.css puts the bar just under the box:
    // --gs-above, the box's height, set below), so the search is always right above the games while you scroll.
    '.gsearch{margin:0 0 16px;position:sticky;top:calc(8px + env(safe-area-inset-top,0px));z-index:9}' +
    'html.lay-editing .gsearch{position:relative;top:auto}' +
    '#lists~.gsearch,.wrap>.gsearch{margin:14px 0 0}' +
    '.gsearch label,.gsearch .gs-msg.quiet{position:absolute;width:1px;height:1px;margin:0;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0)}' +
    '.gsearch .gs-in{position:relative}' +
    '.gsearch .gs-box{display:flex;align-items:center;gap:10px;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:0 8px 0 14px;min-height:50px;transition:border-color .15s,box-shadow .15s}' +
    '.gsearch .gs-box:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 22%,transparent)}' +
    '.gsearch .gs-box>svg{flex:0 0 auto;color:var(--ink-2)}' +
    '.gsearch input{flex:1;min-width:0;border:0;background:transparent;color:var(--ink);font:inherit;font-size:17px;padding:12px 0;outline:none}' +
    '.gsearch input::placeholder{color:var(--ink-2)}' +
    '.gsearch input::-webkit-search-cancel-button{display:none}' +
    '.gsearch .gs-x{flex:0 0 auto;width:36px;height:36px;border-radius:10px;border:0;background:transparent;color:var(--ink-2);font-size:22px;line-height:1;cursor:pointer}' +
    '.gsearch .gs-x:hover{background:color-mix(in srgb,var(--ink) 8%,transparent);color:var(--ink)}' +
    '.gsearch kbd{flex:0 0 auto;font:inherit;font-size:12px;line-height:1.35;color:var(--ink-2);border:1px solid var(--line);border-radius:6px;padding:2px 7px}' +
    '.gsearch .gs-msg{margin:6px 0 0;padding:5px 12px;font-size:14px;color:var(--ink-2);background:var(--panel);border:1px solid var(--line);border-radius:12px;width:fit-content;max-width:100%}' +
    '.gsearch .gs-msg button{font:inherit;color:var(--accent);background:none;border:0;padding:0;cursor:pointer;text-decoration:underline}' +
    '@media (pointer:coarse){.gsearch kbd{display:none}}' +
    // the suggestions
    '.gs-drop{position:absolute;left:0;right:0;top:calc(100% + 6px);overflow-y:auto;overscroll-behavior:contain;background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:6px;box-shadow:0 22px 48px -14px rgba(0,0,0,.6)}' +
    '.gs-drop[hidden],.gs-drop [hidden]{display:none}' +
    '.gs-said{margin:0;padding:7px 10px 8px;font-size:14px;line-height:1.4;color:var(--ink-2)}' +
    '.gs-list{list-style:none;margin:0;padding:0}' +
    '.gs-op{display:flex;align-items:center;gap:12px;min-height:54px;padding:5px 10px 5px 6px;border-radius:11px;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.gs-op img{flex:none;width:72px;height:45px;object-fit:cover;border-radius:8px;background:var(--tape,#16191D)}' +
    '.gs-op>span{flex:1;min-width:0}' +
    '.gs-op b{display:block;font:600 16px/1.25 var(--head,inherit);letter-spacing:-.01em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.gs-op mark{background:none;color:var(--accent)}' +
    '.gs-op small{display:block;margin-top:2px;font-size:13px;line-height:1.35;color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.gs-op kbd{visibility:hidden}' +
    '.gs-op[aria-selected="true"],.gs-op:active{background:color-mix(in srgb,var(--ink) 9%,transparent)}' +
    '.gs-op[aria-selected="true"] kbd{visibility:visible}' +
    '@media (hover:hover){.gs-op:hover{background:color-mix(in srgb,var(--ink) 9%,transparent)}}' +
    '.gs-all-b{display:block;width:100%;min-height:42px;margin-top:4px;border:0;border-radius:11px;background:none;color:var(--accent);font:600 14.5px/1 var(--body,inherit);cursor:pointer}' +
    '.gs-all-b:hover{background:color-mix(in srgb,var(--ink) 7%,transparent)}' +
    '.gs-all-b:focus-visible,.al-f:focus-visible,.al-a:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}' +
    '.gs-types{display:flex;flex-wrap:wrap;gap:8px;padding:2px 10px 10px}' +
    // the All tab: the buttons, and small tiles with the name under the picture
    '.al-f{min-height:40px;padding:0 15px;border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--ink-2);font:600 14px/1 var(--body,inherit);white-space:nowrap;cursor:pointer;transition:color .16s,border-color .16s}' +
    '.al-f:hover{color:var(--ink);border-color:var(--ink-3)}' +
    '.al-f[aria-pressed="true"]{background:var(--ink);border-color:var(--ink);color:var(--ground)}' +
    '.al-fs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px}' +
    '.al-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:18px 14px}' +
    '.al-it{min-width:0;margin:0}' +
    '.al-a{display:block;color:inherit;text-decoration:none;border-radius:13px}' +
    '.al-p{display:block;aspect-ratio:16/10;overflow:hidden;border-radius:12px;border:1px solid var(--line);background:var(--tape,#16191D)}' +
    '.al-p img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .5s}' +
    '@media (hover:hover){.al-a:hover .al-p{border-color:var(--ink-3)}.al-a:hover img{transform:scale(1.05)}}' +
    '.wrap .al-box .al-it h3{margin:8px 0 0;font:600 15px/1.2 var(--head,inherit);letter-spacing:-.01em;text-transform:none;color:var(--ink)}' +
    '.al-k{display:block;margin-top:3px;font-size:12.5px;line-height:1.3;color:var(--ink-2)}' +
    '#lists .al-box{margin-top:16px}' +
    '@media (max-width:560px){.al-g{grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 10px}.wrap .al-box .al-it h3{font-size:13.5px;margin-top:6px}.al-k{font-size:11.5px}.al-f{padding:0 13px}}' +
    '@media (prefers-reduced-motion:reduce){.al-p img{transition:none}}' +
    '.al-box:not(.al-hit) .al-it.al-out{display:none}' +
    // while searching, the All tab's tiles are copies of what's found above; only an EXTRA game, with no card, shows here
    '.br-games:has(.gsearch input:not(:placeholder-shown)) .al-box:not(.al-hit),.wrap:has(.gsearch input:not(:placeholder-shown)) .al-box:not(.al-hit){display:none!important}' +
    '.al-box.al-hit{display:block!important}.al-hit .al-fs{display:none}' +
    '.gs-hide{display:none!important}';
  document.head.appendChild(css);

  // ---- The All tab ----
  var FILTERS = [['', 'Every game'], ['o', 'Online with friends'], ['s', 'Solo'], ['2', 'Two on one computer'], ['c', 'Co-op'], ['d', 'Daily']], filter = '', allSig = '';
  function drawAll() {
    var host = document.querySelector('[data-allgames]'); if (!host) return;
    var list = games().filter(function (g) { return !g.archived && g.id && g.id !== 'daily' && g.href; });
    var sig = list.map(function (g) { return g.id + g.type; }).join(); if (sig === allSig && host.firstChild) return; allSig = sig;
    list.sort(function (a, b) { return a.name.localeCompare(b.name, 'en', { numeric: true, sensitivity: 'base' }); });
    host.textContent = ''; host.classList.add('al-box');
    var fs = el('div', 'al-fs'), grid = el('div', 'al-g'); fs.setAttribute('role', 'group'); fs.setAttribute('aria-label', 'How do you want to play?');
    FILTERS.forEach(function (f) {
      // (two people can't share a phone's keyboard, so that one is only on the computer version)
      if (f[0] && ((phone && f[0] === '2') || !list.some(function (g) { return howOf(g).indexOf(f[0]) >= 0; }))) return;
      var b = el('button', 'al-f', f[1]); b.type = 'button'; b.setAttribute('data-how', f[0]);
      b.addEventListener('click', function () { filter = f[0]; pickHow(host); }); fs.appendChild(b);
    });
    list.forEach(function (g) {
      var it = el('article', 'al-it'), a = el('a', 'al-a'), p = el('span', 'al-p'), im = document.createElement('img'), h = el('h3', '', g.name);
      it.setAttribute('data-how', howOf(g)); it.setAttribute('data-game', g.id); if (g.extra) it.setAttribute('data-extra', g.id);
      a.href = g.href; h.setAttribute('data-noi18n', '');
      im.loading = 'lazy'; im.decoding = 'async'; im.alt = ''; im.width = 560; im.height = 350; im.src = BASE + 'm/thumbs/' + g.id + '.jpg';
      p.appendChild(im); a.append(p, h, el('span', 'al-k', TYPES[g.type] || '')); it.appendChild(a); grid.appendChild(it);
    });
    host.append(fs, grid);
    pickHow(host);
  }
  function pickHow(host) {
    host.querySelectorAll('.al-f').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-how') === filter ? 'true' : 'false'); });
    var n = 0, all = 0;
    host.querySelectorAll('.al-it').forEach(function (it) { var on = !filter || it.getAttribute('data-how').indexOf(filter) >= 0; it.classList.toggle('al-out', !on); all++; if (on) n++; });
    var hd = phone ? document.querySelector('.mode.all .n') : document.querySelector('.br-games .gs-all .gs-n'), sm = phone && document.querySelector('#mt-all small');   // the heading's count, and the phone tab's (layout.js counts the Back Room page's tab)
    if (hd) hd.textContent = T('{n} games', { n: n });   // es.js has each number's Spanish: a '{n} games' pattern would also catch sentences that end in "games"
    if (sm) sm.textContent = String(all);
  }

  // ---- The box ----
  var wrap = el('div', 'gsearch'); wrap.setAttribute('role', 'search');
  wrap.innerHTML =
    '<label for="gsearch-q">Search games</label>' +
    '<div class="gs-in"><div class="gs-box"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
    '<input id="gsearch-q" type="search" placeholder="Search games" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="gsearch-list">' +
    '<kbd aria-hidden="true">/</kbd><button type="button" class="gs-x" aria-label="Clear search" hidden>×</button></div>' +
    '<div class="gs-drop" hidden><p class="gs-said" hidden></p><ul class="gs-list" id="gsearch-list" role="listbox" aria-label="Games found"></ul><div class="gs-types" hidden></div><button type="button" class="gs-all-b" hidden></button></div></div>' +
    '<p class="gs-msg" aria-live="polite" hidden></p>';
  var q = wrap.querySelector('input'), x = wrap.querySelector('.gs-x'), kb = wrap.querySelector('.gs-box kbd'), msg = wrap.querySelector('.gs-msg');
  var drop = wrap.querySelector('.gs-drop'), said = wrap.querySelector('.gs-said'), ul = wrap.querySelector('.gs-list'), types = wrap.querySelector('.gs-types'), more = wrap.querySelector('.gs-all-b');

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

  // ---- Searching ----
  var index = null, list = [], hidden = [], shown = [], at = -1;
  function stale() { index = null; }
  function find(text) {
    if (!index) {
      list = games();
      index = GameFind.index(list.map(function (g) {
        var how = howOf(g).split('').map(function (c) { return HOW_WORDS[c] || ''; }).join(' ');
        return { game: g, name: g.name, id: g.id, old: OLD_NAMES[g.id], words: KEYWORDS[g.id], like: LIKE[g.id], kind: [T(TYPES[g.type] || ''), TYPES[g.type] || '', g.type, g.kind, how].join(' '), line: g.line, text: g.text, down: g.archived ? 0.8 : 1 };
      }));
    }
    return GameFind.search(index, text);
  }
  function hide(e) { if (e && !e.classList.contains('gs-hide')) { e.classList.add('gs-hide'); hidden.push(e); } }
  function reset() { hidden.forEach(function (e) { e.classList.remove('gs-hide'); }); hidden = []; document.querySelectorAll('.al-hit').forEach(function (b) { b.classList.remove('al-hit'); }); }

  // The page: only the games found stay, in their own sections.
  function filterPage(hits) {
    var found = hits.map(function (h) { return h.item.game.el; });
    list.forEach(function (g) { if (g.el && found.indexOf(g.el) < 0) hide(g.el); });
    var box = document.querySelector('.al-box'), extra = hits.some(function (h) { return h.item.game.extra && h.item.game.el; });
    if (box && extra) { box.classList.add('al-hit'); box.querySelectorAll('.al-it:not([data-extra])').forEach(hide); }
    if (phone) {
      document.querySelectorAll('.grid').forEach(function (g) {
        if (!g.querySelector('.tile:not(.gs-hide)')) { hide(g); var h = g.previousElementSibling; if (h && h.tagName === 'H3') hide(h); }
      });
      document.querySelectorAll('#lists .mode, .wrap > .mode, .ask-sm').forEach(hide);
    } else {
      document.querySelectorAll('.br-games section.gs').forEach(function (s) {
        if (s.classList.contains('gs-all')) { if (!extra) hide(s); return; }
        if (!s.querySelector('article.gc:not(.gs-hide), article.pz:not(.gs-hide), li.ga-it:not(.gs-hide)')) hide(s);
        else s.querySelectorAll('.pz-wrap').forEach(function (w) { if (!w.querySelector('article.pz:not(.gs-hide)')) hide(w); });
      });
      document.querySelectorAll('.br-games .gs-ask-sm').forEach(hide);   // the puzzle-request note; the general ideas note stays
    }
    document.querySelectorAll('.ga-grp').forEach(function (g) { if (!g.querySelector('li.ga-it:not(.gs-hide)')) hide(g); });
    document.querySelectorAll('.ga-box').forEach(function (b) { if (!b.querySelector('li.ga-it:not(.gs-hide)')) hide(b); });
  }

  // The name with the letters that were typed picked out.
  function marked(name, words) {
    var b = el('b'), done = false; b.setAttribute('data-noi18n', '');
    name.split(/(\s+)/).forEach(function (part) {
      var n = GameFind.norm(part), w = n && n.length === part.length ? words.filter(function (y) { return n.indexOf(y) === 0 || (y.length > 2 && n.indexOf(y) > 0); }).sort(function (c, d) { return d.length - c.length; })[0] : '';
      if (!w) { b.append(part); return; }
      var i = n.indexOf(w); b.append(part.slice(0, i), el('mark', '', part.slice(i, i + w.length)), part.slice(i + w.length)); done = true;
    });
    if (!done && words.length > 1) return marked(name, [words.join('')]);
    return b;
  }
  function draw(r) {
    var text = q.value.trim(), n = r.hits.length, words = GameFind.norm(r.fixed || text).split(' ');
    ul.textContent = ''; types.textContent = ''; at = -1;
    shown = r.hits.slice(0, phone ? 5 : 6);
    var note = r.fixed ? T('Showing results for “{q}”.', { q: r.fixed }) : r.like ? T('We don’t have “{q}”. Our closest:', { q: text }) : r.loose ? T('No game has all of those words. The closest:') : n ? '' : T('No games match “{q}”.', { q: text }) + ' ' + T('Look through a type instead:');
    said.hidden = !note; said.textContent = note;
    shown.forEach(function (h, i) {
      var g = h.item.game, li = el('li', 'gs-op'), im = document.createElement('img'), t = el('span'), k = el('kbd', '', T('Enter'));
      li.id = 'gsearch-op' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
      im.alt = ''; im.width = 72; im.height = 45; im.src = BASE + 'm/thumbs/' + g.id + '.jpg'; k.setAttribute('aria-hidden', 'true');
      var sub = [g.archived ? T('Archived') : T(TYPES[g.type] || ''), h.old && GameFind.norm(h.old) !== GameFind.norm(g.name) ? T('was {old}', { old: h.old }) : g.line].filter(Boolean).join(' · ');
      var sm = el('small', '', sub); sm.setAttribute('data-noi18n', '');
      t.append(marked(g.name, words), sm); li.append(im, t, k);
      li.addEventListener('click', function () { play(h); });
      li.addEventListener('mousemove', function () { if (!touch) pick(i, true); });
      ul.appendChild(li);
    });
    more.hidden = n <= shown.length; more.textContent = T('See all {n} games', { n: n });
    types.hidden = n > 0;
    if (!n) Object.keys(TYPES).forEach(function (t) {
      var b = el('button', 'al-f', T(t === 'partygames' ? 'Party games' : TYPES[t])); b.type = 'button';
      b.addEventListener('click', function () { var nav = navEl(); clear(true); close(); if (nav && nav.brTabs) nav.brTabs.pick(t); });
      types.appendChild(b);
    });
    if (shown.length && !touch && !r.loose && !r.like) pick(0);
    // what a screen reader hears, and the line under the box once the suggestions are closed
    msg.textContent = '';
    if (n) msg.textContent = (note ? note + ' ' : '') + (n === 1 ? T('1 game matches.') : T('{n} games match.', { n: n }));
    else {
      msg.append(T('No games match “{q}”.', { q: text }) + ' ');
      var b = el('button', '', T('Clear the search')); b.type = 'button'; b.addEventListener('click', function () { clear(); }); msg.append(b);
    }
    msg.hidden = false;
  }
  function pick(i, still) {
    if (i === at) return;
    var ops = ul.children; if (ops[at]) ops[at].setAttribute('aria-selected', 'false');
    at = i;
    if (ops[at]) { ops[at].setAttribute('aria-selected', 'true'); q.setAttribute('aria-activedescendant', ops[at].id); if (!still) ops[at].scrollIntoView({ block: 'nearest' }); }
    else q.removeAttribute('aria-activedescendant');
  }
  // Opens a game the way its own card or tile does, so it opens in the same place.
  function play(h) {
    var g = h.item.game, e = g.el; close(); q.blur();
    var a = e && (e.matches('button, a') ? e : e.querySelector('.actions a[href], a[href]'));
    if (a) a.click(); else if (g.href) location.href = g.href;
  }
  function open() {
    if (!q.value.trim() || !index || msg.hidden || html.classList.contains('lay-editing')) return;
    drop.hidden = false; msg.classList.add('quiet'); q.setAttribute('aria-expanded', 'true'); fit();
  }
  function close() { if (drop.hidden) return; drop.hidden = true; msg.classList.remove('quiet'); q.setAttribute('aria-expanded', 'false'); pick(-1); }
  var html = document.documentElement;
  // The suggestions end above the bottom of the window (and a phone's keyboard); past that they scroll.
  function fit() {
    if (drop.hidden) return;
    var v = window.visualViewport, bottom = v ? v.offsetTop + v.height : innerHeight;
    drop.style.maxHeight = Math.max(150, bottom - wrap.querySelector('.gs-box').getBoundingClientRect().bottom - 18) + 'px';
  }
  // With the box low in the window there's no room under it: bring it up to the top first.
  function room() {
    var top = wrap.getBoundingClientRect().top, v = window.visualViewport, h = v ? v.height : innerHeight;
    if (h - top < 430 && top > 90) scrollTo({ top: scrollY + top - 70, behavior: 'auto' });
  }

  function run() {
    var words = window.GameFind && GameFind.norm(q.value);
    x.hidden = !q.value; kb.hidden = !!q.value;
    reset();
    if (!words) { msg.hidden = true; msg.textContent = ''; close(); return; }
    var r = find(q.value);
    filterPage(r.hits); draw(r);
  }
  function clear(quiet) { q.value = ''; run(); if (!quiet) q.focus(); }

  q.addEventListener('input', function () { run(); if (q.value) { room(); open(); } });
  q.addEventListener('focus', function () { stale(); if (q.value) { run(); open(); } });
  q.addEventListener('click', open);
  q.addEventListener('keydown', function (e) {
    if (e.isComposing) return;
    var n = shown.length, isOpen = !drop.hidden;
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && q.value) {
      e.preventDefault(); if (!isOpen) { open(); return; }
      if (n) pick(e.key === 'ArrowDown' ? (at + 1) % n : (at <= 0 ? n : at) - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isOpen && at >= 0 && shown[at]) play(shown[at]);
      else if (touch) { close(); q.blur(); toTop(); }   // the keyboard's Search key: put it away and show what was found
      else if (!isOpen) open();
    } else if (e.key === 'Escape') {
      if (isOpen) { e.preventDefault(); close(); } else if (q.value) { e.preventDefault(); clear(); } else q.blur();
    }
  });
  function toTop() { var t = wrap.getBoundingClientRect().top; if (t > 20) scrollTo({ top: scrollY + t - 8, behavior: 'auto' }); }
  x.addEventListener('click', function () { clear(); });
  more.addEventListener('click', function () { close(); q.blur(); toTop(); });
  drop.addEventListener('mousedown', function (e) { e.preventDefault(); });   // the box keeps the keyboard while a suggestion is clicked
  wrap.addEventListener('focusout', function (e) { if (!wrap.contains(e.relatedTarget)) close(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    if (!wrap.isConnected) return;
    e.preventDefault(); q.focus(); q.select();
  });
  addEventListener('resize', fit);
  if (window.visualViewport) visualViewport.addEventListener('resize', fit);
  document.addEventListener('backroom:lang', function () { stale(); setTimeout(function () { stale(); allSig = ''; drawAll(); if (q.value) run(); }, 0); });

  // The bar of game types sticks just under the box (kit.css reads --gs-above from their shared parent).
  function above() { var p = wrap.parentNode; var h = Math.ceil(wrap.offsetHeight) + 'px'; if (p && p.style && p.style.getPropertyValue('--gs-above') !== h) p.style.setProperty('--gs-above', h); }
  // Picking a tab while there's text in the box: the tab was asked for, so the search makes way for it.
  function tabPicked() { if (q.value) clear(true); }
  var navWired = null;
  function wireNav() { var nav = navEl(); if (!nav || nav === navWired) return; navWired = nav; nav.addEventListener('click', function (e) { if (e.target.closest('[role="tab"]')) tabPicked(); }); nav.addEventListener('brtabs:change', tabPicked); }
  function start() {
    if (!place()) { setTimeout(start, 200); return; }
    wireNav(); drawAll();
    if (window.ResizeObserver) new ResizeObserver(above).observe(wrap); else above();   // it calls above() itself before the first picture
    // Keep the box in front of the row of game types if Edit layout moves it, and redraw the All tab and re-run a search
    // when the phone page's lists are rebuilt or new cards arrive.
    // Only what happens outside the box counts (its own suggestions changing must not start another pass), and only
    // when games were added or taken away, not when some other panel redraws.
    var busy = false, again = false;
    function inGames(n) { return !!(n && n.closest && !n.closest('.al-box') && n.closest('.br-games .gc-grid, .br-games .pz-grid, .ga-box, [data-archive], #lists')); }
    new MutationObserver(function (list) {
      var any = false;
      for (var i = 0; i < list.length; i++) {
        var m = list[i]; if (wrap.contains(m.target)) continue;
        any = true;
        if (inGames(m.target) && !(m.target.closest && m.target.closest('.onl, #party, #playingnow'))) again = true;
      }
      if (!any || busy) return; busy = true;
      requestAnimationFrame(function () { busy = false; place(); above(); if (again) { again = false; stale(); drawAll(); if (q.value) run(); } });
    }).observe(document.body, { childList: true, subtree: true });
  }
  function ready() { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start(); }
  if (window.GameFind) ready();
  else {   // the home page's copy doesn't load it: fetch it, then start
    var gf = document.createElement('script'); gf.src = '/gamefind.js?v=20261223b'; gf.onload = ready; document.head.appendChild(gf);
  }
})();
