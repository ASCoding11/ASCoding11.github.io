/*
 * Pop culture, sports and everyday life: the Wikidata jobs fetch.js downloads for those lists, and how build.js
 * turns the rows into answers. sources.js loads this file (see the end of it); the FEEDS section of build.js says
 * what a feed is.
 *
 * Every class id and property below was looked at first (30 or more sample rows of each). What came out of that:
 *   - Wikidata does not say "superhero" or "villain" with P31 (instance of): a superhero is a character whose
 *     occupation (P106) or character type (P9071) is superhero, a villain one whose character type is villain or
 *     supervillain. The old `superheroes` job asked for every comics character (Tintin, Garfield and the Joker
 *     counted as superheroes) and the old `animchars` job for every film character (James Bond and Hannibal Lecter
 *     counted as cartoon characters). Both are replaced here.
 *   - the characters, places and things of a franchise are the items "from narrative universe" (P1080) it, and the
 *     characters of a studio's films those "present in work" (P1441) one of its productions. Most have no Wikipedia
 *     article at all, so these jobs have no sitelink cut-off; the feeds leave out the rows that are not names.
 *   - a Pokémon is an instance of "<type>-type Pokémon", which is a kind of Pokémon species: one step down.
 */
'use strict';
const fs = require('fs'), path = require('path');
module.exports = (h) => {
  const NAMES = `?item rdfs:label ?label . FILTER(lang(?label)="en")
  OPTIONAL { ?item skos:altLabel ?alt . FILTER(lang(?alt)="en") }
  OPTIONAL { ?en schema:about ?item; schema:isPartOf <https://en.wikipedia.org/> }`;
  const cat = (v, as) => `(GROUP_CONCAT(DISTINCT ?${v}; separator="|") AS ?${as})`;
  // where: a pattern that binds ?item. min: least sitelinks (0: no cut-off). cols: { column: property } extra
  // '|'-separated columns of Wikidata ids (classes: 'P31' and so on), each an OPTIONAL.
  function job(id, where, min, cols, o) {
    const c = Object.entries(cols || {}); o = o || {};
    // ischar: 'true' when the item is a fictional character of any kind (an instance of something below Q95074)
    const ch = o.ischar ? 'BIND(EXISTS { ?item wdt:P31/wdt:P279* wd:Q95074 } AS ?ch)' : '';
    return { id, q: `SELECT ${h.HEAD} ${c.map(([as]) => cat('v_' + as, as)).join(' ')} ${o.ischar ? '(SAMPLE(?ch) AS ?ischar)' : ''} WHERE { ${where}
  ?item wikibase:sitelinks ?sl . ${min > 0 ? `FILTER(?sl >= ${min})` : ''}
  ${NAMES}
  ${c.map(([as, p]) => `OPTIONAL { ?item wdt:${p} ?v_${as} }`).join(' ')} ${ch} } GROUP BY ?item ?sl ?label ?en` };
  }
  const inst = (...cls) => `VALUES ?cls { ${h.V(cls)} } ?item wdt:P31 ?cls .`;
  const universe = u => `VALUES ?uni { ${h.V(Object.values(u))} } ?item wdt:P1080 ?uni .`;
  // the characters of the works a studio produced (P272)
  const madeBy = (...co) => `VALUES ?co { ${h.V(co)} } ?work wdt:P272 ?co . ?item wdt:P1441 ?work . ?item wdt:P31/wdt:P279* wd:Q95074 .`;
  const CHAR = { classes: 'P31', unis: 'P1080', types: 'P9071' };
  const UNI = { classes: 'P31', unis: 'P1080' };

  // ---------------------------------------------------------------- narrative universes (P1080), by group
  // (each id was read off the list of all universes with three or more items; "Dexter universe" Q98539264 is the
  // crime drama, not Dexter's Laboratory, and is not here)
  const BOOKS = { hp: 'Q5410773', tolkien: 'Q81738', hunger: 'Q748351', percy: 'Q5027225' };
  const STARWARS = { canon: 'Q19786052', legends: 'Q3551295' };
  const MINECRAFT = 'Q26945014';
  const GAMES = {
    mario: 'Q20203549', zelda: 'Q1399781', sonic: 'Q50917996', kirby: 'Q20747138',
    animalcrossing: 'Q91611409', megaman: 'Q20860411', metroid: 'Q20212568', starfox: 'Q101072729', splatoon: 'Q121484118',
    undertale: 'Q113124354', hollowknight: 'Q116532051', pvz: 'Q125494926', kingdomhearts: 'Q7894222', finalfantasy: 'Q99415917',
    ff7: 'Q3269066', streetfighter: 'Q107186567', overwatch: 'Q56529315', fnaf: 'Q116035582', rayman: 'Q110941064',
    spyro: 'Q64729456', crash: 'Q64729448', lol: 'Q66364628', amongus: 'Q115208330',
  };
  const DISNEY = {
    mickey: 'Q3260246', donald: 'Q12301358', barks: 'Q112653519', zootopia: 'Q99972737', lionking: 'Q73544451', stitch: 'Q111592219',
    dalmatians: 'Q124040697', beauty: 'Q101099235', aladdin: 'Q84249261', pinocchio: 'Q124029306', foxhound: 'Q124038747',
    pooh: 'Q113550373', pooh2: 'Q124040835', treasure: 'Q73926941', peterpan: 'Q124040313', bambi: 'Q124024896',
    groove: 'Q68208528', ducktales: 'Q124020288', rescue: 'Q124020335', kimpossible: 'Q66148444', gravityfalls: 'Q130262870',
    phineas: 'Q91901789', recess: 'Q110660031',
  };
  const PIXAR = {
    toystory: 'Q111836294', cars: 'Q110996278', nemo: 'Q126371192', incredibles: 'Q52161687', monsters: 'Q111819129',
    bugslife: 'Q130632927', ratatouille: 'Q136433854', pixar: 'Q111667354',
  };
  const TOONS = {
    simpsons: 'Q61468436', spongebob: 'Q87609688', avatar: 'Q56886698', looney: 'Q109322855', spacejam: 'Q107452821',
    scooby: 'Q65922992', flintstones: 'Q108528616', jetsons: 'Q109328645', hannabarbera: 'Q107364929', adventuretime: 'Q106128427',
    shrek: 'Q125405686', madagascar: 'Q125396701', iceage: 'Q65972487', kungfupanda: 'Q125420694', httyd: 'Q98121017',
    despicable: 'Q131324716', lego: 'Q112761685', fairlyodd: 'Q87278174', powerpuff: 'Q78639299', ben10: 'Q114065893',
    jimmyneutron: 'Q51338522', dannyphantom: 'Q87648552', rugrats: 'Q87715099', totallyspies: 'Q110941059', garfield: 'Q107285983',
    gumball: 'Q141242443', dexterslab: 'Q124307361', bluey: 'Q123653178', doraemon: 'Q18177302', wallace: 'Q691528',
  };
  const TOONS2 = {
    mlp: 'Q46803756', mlp2: 'Q125864022', thomas: 'Q116762348', tmnt: 'Q39998410', tmnt87: 'Q136527974', tmnt03: 'Q136527983',
    tmnt12: 'Q136527987', transformers: 'Q2101612', heman: 'Q101210012', dragonball: 'Q3551230', sailormoon: 'Q49058317',
  };

  const jobs = [
    // ------------------------------------------------------------ characters, places and things of one franchise
    job('uni_books', universe(BOOKS), 0, { classes: 'P31', unis: 'P1080', works: 'P1441' }, { ischar: true }),
    job('uni_starwars', universe(STARWARS), 0, UNI, { ischar: true }),
    job('uni_minecraft', universe({ MINECRAFT }), 0, { classes: 'P31', unis: 'P1080', works: 'P1441' }),
    job('uni_games', universe(GAMES), 0, UNI, { ischar: true }),
    job('uni_disney', universe(Object.assign({}, DISNEY, PIXAR)), 0, UNI, { ischar: true }),
    job('uni_toons', universe(TOONS), 0, UNI, { ischar: true }),
    job('uni_toons2', universe(TOONS2), 0, UNI, { ischar: true }),
    // the characters of the films and shows of Walt Disney Animation Studios, Disneytoon Studios and Disney
    // Television Animation; and of Pixar. (Walt Disney Pictures was tried: it brings Jack Sparrow and Luke Skywalker.)
    job('disneychars', madeBy('Q1047410', 'Q2081339', 'Q1392453'), 0, UNI),
    job('pixarchars', madeBy('Q127552'), 0, UNI),
    // a Pokémon is an instance of "<type>-type Pokémon", a kind of Pokémon species (Q3966183); regional and Mega
    // forms are here too. Was: instances of Q3966183 itself, which has none.
    job('pokemon', '?item wdt:P31/wdt:P279+ wd:Q3966183 .', 0),
    // ------------------------------------------------------------ characters by kind
    // superhero as occupation (P106) or as character type (P9071). Was: every comics character with 12 sitelinks.
    // (two jobs: the two together ran close to the 60 s limit)
    job('superheroes', '?item wdt:P106 wd:Q188784 .', 0, CHAR),
    job('superheroes_type', '?item wdt:P9071 wd:Q188784 .', 0, CHAR),
    // character type villain or supervillain
    job('villains', 'VALUES ?vt { wd:Q290691 wd:Q6498903 } ?item wdt:P9071 ?vt .', 0, { classes: 'P31', unis: 'P1080', types: 'P9071', occs: 'P106' }),
    job('animchars', inst('Q15711870'), 1, CHAR),                       // animated character. Was 10, with every film character
    job('vgchars', inst('Q1569167'), 1, CHAR),                          // video game character; was 10
  ];
  // ================================================================ feeds: which rows become answers of which list
  // (f is build.js's helpers as one object: f.things(id, rowFilter), f.ab(question), f.base(), f.has(field, id) ...)
  const ids = s => String(s || '').replace(/http:\/\/www\.wikidata\.org\/entity\//g, '').split('|').filter(Boolean);
  const any = (field, set) => ids(field).some(x => set.includes(x));
  const inUni = (r, ...u) => any(r.unis, u);
  const isA = (r, ...c) => any(r.classes, c);
  const isChar = r => r.ischar === 'true';
  // A row that is a name, not a description of somebody. Rows with no Wikipedia article at all (sl 0) are the walk-on
  // parts: there a bare role ("Customer", "Brutish Guard", "Cody's mother") is left out.
  const DESCRIBED = /#|^(list of|minor|unnamed|unidentified|other|various|the other) |\b(in|of|from|at) (the )?[A-Z][^ ]*( [A-Z][^ ]*)* (universe|series|franchise|films?)\b/;
  const KIN = /('s|s'|’s) ([a-z]|(mom|mum|dad|mother|father|wife|husband|son|daughter|brother|sister|cousin|uncle|aunt|grandson|granddaughter|grandmother|grandfather|grandma|grandpa|friend|boss|dog|cat)\b)/i;
  const ROLE = /(^|\s)(official|customer|captain|princess|prince|king|queen|narrator|villager|guard|guards|soldier|doctor|nurse|teacher|mother|father|mom|dad|boy|girl|man|woman|lady|baby|kid|guy|sample|labrador|shark|santa|chancellor|avatar|fireman|policeman|officer|waiter|waitress|driver|pilot|announcer|reporter|judge|mayor|sheriff|sergeant|general|admiral|lieutenant|commander|major|colonel|corporal|private|professor|principal|coach|referee|butler|maid|cook|chef|farmer|hunter|fisherman|sailor|pirate|thief|robber|bandit|ghost|witch|wizard|dragon|giant|troll|goblin|elf|dwarf|fairy|monster|alien|robot|dog|cat|bird|horse|cow|pig|sheep|chicken|duck|mouse|rat|rabbit|owl|bear|wolf|fox|lion|tiger|elephant|monkey|snake|frog|fish|crab|spider|bee|ant|husband|wife|buyer|seller|profiler|foreman|master|leader|elder|student|clone|human|vessel|janitor|friend|teen|dude)$/i;
  const PAIR = / (and|&) /;
  const named = r => /^[A-Z0-9]/.test(r.label) && !DESCRIBED.test(r.label) && !KIN.test(r.label) && !PAIR.test(r.label) && !/ \d+$/.test(r.label) && (+r.sl >= 1 || !ROLE.test(r.label));
  const known = r => +r.sl >= 1 && named(r);                            // has an article in some Wikipedia
  const char = (...u) => r => isChar(r) && inUni(r, ...u) && named(r);  // a character of those universes
  // plain English words (ENABLE, which fetch.js downloads for the word prompts): Wikidata's other names for a
  // character are often plain words ("Spot" for Odie, "Mark" for Mr. Satan, "Green" and "Leaf" for Blue), which
  // would make that word an answer. They are dropped unless the word is part of the name shown ("Plankton").
  let WORDS = null;
  const isWord = s => {
    if (!WORDS) { try { WORDS = new Set(fs.readFileSync(path.join(__dirname, 'cache', 'enable1.txt'), 'utf8').split(/\r?\n/)); } catch (e) { WORDS = new Set(); } }
    return /^[A-Za-z]+$/.test(s) && WORDS.has(s.toLowerCase());
  };
  const plain = list => list.map(e => { const own = e.names[0].split(/[^A-Za-z]+/); e.names = e.names.filter((n, i) => i === 0 || !isWord(n) || own.includes(n)); return e; });
  const chars = (f, id, keep) => plain(f.things(id, keep));
  const C = { comics: 'Q1114461', film: 'Q15773347', literary: 'Q3658341', tv: 'Q15773317', anim: 'Q15711870', vg: 'Q1569167' };
  const SUPERHERO = 'Q188784';
  const LEGEND = ['Q13002315', 'Q4271324'];                             // legendary figure, mythical character (Santa Claus)
  // a Disney or Pixar character at home: not one whose universe is somebody else's, and not a video game character
  const home = r => (!ids(r.unis).length || inUni(r, ...V(DISNEY), ...V(PIXAR))) && (!isA(r, C.vg) || inUni(r, ...V(DISNEY), ...V(PIXAR)));
  // superhero comics and their films (most of whose characters have been in a cartoon or a game at some point), and
  // cartoons for adults
  const CAPES = ['Q1152150', 'Q2246088', 'Q642878', 'Q931597', 'Q18281265', 'Q20775209', 'Q116545465'];
  const ADULT_TOONS = ['Q101199114', 'Q64861227', 'Q113126505'];        // South Park, Family Guy, Hellaverse
  const V = Object.values;
  // Minecraft: not the April Fools' jokes, proposed or removed things, or the mobs of two mods
  const MC_NOT = ['Q29063418', 'Q64728694', 'Q114426460', 'Q114422239'], MC_MODS = ['Q123155833', 'Q114396625'];
  const mc = (...cls) => r => isA(r, ...cls) && !isA(r, ...MC_NOT) && !any(r.works, MC_MODS) && !/^Minecraft /.test(r.label);
  // Harry Potter: the items that describe a group of things rather than name one
  const HP_META = /Harry Potter|\b(in|of|at) (the )?Hogwarts|^(list of|minor) | (student|family)$|^(Hogwarts|Ilvermorny) House$|^Quidditch teams?$/;
  // Tolkien: in The Lord of the Rings (book, appendices, its three volumes, the films) or The Hobbit (book, films)
  const LOTR = ['Q15228', 'Q334335', 'Q74287', 'Q208002', 'Q332388', 'Q332581', 'Q131074', 'Q127367', 'Q164963', 'Q190214', 'Q74331', 'Q919649', 'Q719915', 'Q80379'];
  const HOBBIT_FOLK = 'Q74359';                                         // "Hobbit": the family trees at the end of the book
  const SW_PLACE = ['Q108059870', 'Q108059698', 'Q108059912', 'Q2775969', 'Q17480853', 'Q1964689', 'Q108060255'];
  const MARIO_KINDS = ['Q21192438', 'Q15702752', 'Q15831596', 'Q14514600']; // enemies and other kinds: Goomba, Boo, Chain Chomp

  const feeds = {
    // ------------------------------------------------------------------------------------------- characters
    superheroes: f => f.ab('a Marvel superhero').concat(chars(f, 'superheroes', named), chars(f, 'superheroes_type', named)),
    // a villain who is not also listed as a superhero (Groot and Catwoman started out as villains)
    villains: f => chars(f, 'villains', r => named(r) && !any(r.types, [SUPERHERO])),
    // cartoon characters: animated characters with an article somewhere, without the superhero-comics casts and
    // the adult cartoons; then the casts of the cartoon universes and of Disney's and Pixar's films
    cartoons: f => chars(f, 'animchars', r => known(r) && !inUni(r, ...CAPES, ...ADULT_TOONS) && !isA(r, C.literary, ...LEGEND)).concat(
      chars(f, 'uni_toons', r => isChar(r) && known(r)), chars(f, 'uni_toons2', r => isChar(r) && known(r)),
      chars(f, 'uni_disney', r => isChar(r) && known(r)), chars(f, 'disneychars', known), chars(f, 'pixarchars', known)),
    // video game characters that did not come from a comic or a book (Darth Vader and the Joker are in games too),
    // and the casts of the game universes
    gamechars: f => f.ab('a Nintendo character').concat(
      chars(f, 'vgchars', r => known(r) && (!isA(r, C.comics, C.literary) || inUni(r, ...V(GAMES), MINECRAFT))),
      chars(f, 'uni_games', r => isChar(r) && known(r))),
    // the casts of Disney's and Pixar's films and shows, without the guests from elsewhere (Wreck-It Ralph has
    // M. Bison and Q*bert in it, Who Framed Roger Rabbit has Bugs Bunny)
    disneychars: f => chars(f, 'disneychars', r => named(r) && home(r)).concat(chars(f, 'uni_disney', r => isChar(r) && named(r)), chars(f, 'pixarchars', r => named(r) && home(r))),
    pixarchars: f => chars(f, 'pixarchars', r => named(r) && home(r)).concat(chars(f, 'uni_disney', char(...V(PIXAR)))),
    starwarschars: f => f.ab('a Star Wars character').concat(chars(f, 'uni_starwars', r => isChar(r) && named(r))),
    // planets, moons, cities and other places; not the map squares ("P-2"), and not a place nobody wrote an article
    // about whose name is a plain word ("Earth", "Monastery", "Null")
    starwarsplaces: f => f.things('uni_starwars', r => !isChar(r) && isA(r, ...SW_PLACE) && /^[A-Z]/.test(r.label) && !/^[A-Z]-\d+$/.test(r.label) && (+r.sl >= 1 || !isWord(r.label))),
    hpchars: f => f.ab('a Harry Potter character').concat(chars(f, 'uni_books', char(BOOKS.hp))),
    hpspells: f => f.things('uni_books', r => isA(r, 'Q28872880')),
    // anything of the wizarding world: people, places, shops, spells, potions, creatures, objects
    wizardwords: f => f.things('uni_books', r => inUni(r, BOOKS.hp) && !HP_META.test(r.label) && (!isChar(r) || named(r))),
    lotrchars: f => chars(f, 'uni_books', r => char(BOOKS.tolkien)(r) && (any(r.works, LOTR) || isA(r, HOBBIT_FOLK))),
    percyjackson: f => chars(f, 'uni_books', char(BOOKS.percy)),
    hungergames: f => chars(f, 'uni_books', char(BOOKS.hunger)),
    simpsons: f => f.ab('a Simpsons character').concat(chars(f, 'uni_toons', char(TOONS.simpsons))),
    spongebobchars: f => chars(f, 'uni_toons', char(TOONS.spongebob)),
    avatarchars: f => chars(f, 'uni_toons', char(TOONS.avatar)),
    pokemon: f => f.ab('a Pokémon').concat(f.things('pokemon', r => !/question marks/i.test(r.label))),
    mariochars: f => chars(f, 'uni_games', r => inUni(r, GAMES.mario) && (isChar(r) || isA(r, ...MARIO_KINDS)) && named(r)),
    // Minecraft: the mobs of the game and of its spin-off games (Dungeons, Earth, Legends); blocks and items
    mcmobs: f => f.things('uni_minecraft', mc('Q113904998')),
    mcblocks: f => f.things('uni_minecraft', mc('Q118274151', 'Q141551099')),
  };
  return { jobs, feeds };
};
