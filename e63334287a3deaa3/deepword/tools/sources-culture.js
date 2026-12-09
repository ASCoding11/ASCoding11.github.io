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
 *   - LABELS. Wikidata now has a language-neutral label ("mul"), and editors have been moving names that are the same
 *     in every language there and deleting the English one: The Godfather, Titanic, Tintoretto and Serie A have no
 *     English label any more. The queries of sources.js (TAIL) and of fetch.js's people() ask for the English label
 *     only, so such an item is silently left out: of the 1,314 films with 45 or more sitelinks, 500 were missing.
 *     Every job here takes the English label, else the "mul" one (see NAMES), and the jobs of sources.js that feed
 *     the pop, sports and life lists are defined again here for that reason, most with a lower cut-off as well.
 */
'use strict';
const fs = require('fs'), path = require('path');
module.exports = (h) => {
  // The name: the English label, else the language-neutral one. (One label pattern with both languages and the
  // choice made in the SELECT; two OPTIONALs and a COALESCE in the WHERE ran five times as long.)
  const NAMES = `?item rdfs:label ?l . FILTER(lang(?l)="en" || lang(?l)="mul") BIND(IF(lang(?l)="en", ?l, ?none) AS ?l_en)
  OPTIONAL { ?item skos:altLabel ?alt . FILTER(lang(?alt)="en" || lang(?alt)="mul") }
  OPTIONAL { ?en schema:about ?item; schema:isPartOf <https://en.wikipedia.org/> }`;
  const HEAD = '?item ?sl ?en (COALESCE(SAMPLE(?l_en), SAMPLE(?l)) AS ?label) (GROUP_CONCAT(DISTINCT ?alt; separator="|") AS ?alts)';
  const cat = (v, as) => `(GROUP_CONCAT(DISTINCT ?${v}; separator="|") AS ?${as})`;
  // where: a pattern that binds ?item. min: least sitelinks (0: no cut-off). cols: { column: property } extra
  // '|'-separated columns of Wikidata ids (classes: 'P31' and so on), each an OPTIONAL.
  // o.vars: more SELECT expressions over variables of `where`.
  // o.max: fewer sitelinks than this (a band of a class too big for one query). o.ischar: a column ischar, 'true'
  // when the item is a fictional character of any kind (an instance of something below Q95074). o.fam: a column
  // fam, the family name (people).
  function job(id, where, min, cols, o) {
    const c = Object.entries(cols || {}); o = o || {};
    const ch = o.ischar ? 'BIND(EXISTS { ?item wdt:P31/wdt:P279* wd:Q95074 } AS ?ch)' : '';
    const fam = o.fam ? 'OPTIONAL { ?item wdt:P734 ?f . ?f rdfs:label ?fl . FILTER(lang(?fl)="en" || lang(?fl)="mul") }' : '';
    const band = o.max ? `FILTER(?sl >= ${min} && ?sl < ${o.max})` : min > 0 ? `FILTER(?sl >= ${min})` : '';
    return { id, q: `SELECT ${HEAD} ${c.map(([as]) => cat('v_' + as, as)).join(' ')} ${o.ischar ? '(SAMPLE(?ch) AS ?ischar)' : ''} ${o.fam ? '(SAMPLE(?fl) AS ?fam)' : ''} ${o.vars || ''} WHERE { ${where}
  ?item wikibase:sitelinks ?sl . ${band}
  ${NAMES}
  ${c.map(([as, p]) => `OPTIONAL { ?item wdt:${p} ?v_${as} }`).join(' ')} ${ch} ${fam} } GROUP BY ?item ?sl ?en` };
  }
  // things: as in sources.js. how: 'inst' P31, 'sub' P279, 'both' either, 'deep' either and then any number of P279
  const PATH = { inst: 'wdt:P31', sub: 'wdt:P279', both: 'wdt:P31|wdt:P279', deep: '(wdt:P31|wdt:P279)/wdt:P279*', below: 'wdt:P279+' };
  const T = (id, classes, min, how, cols, o, more) => job(id, `VALUES ?cls { ${h.V(classes)} } ?item ${PATH[how || 'inst']} ?cls . ${more || ''}`, min, cols, o);
  // people with one of the occupations, leaving out anyone listed as convicted of a crime (as fetch.js's people())
  const who = (id, occs, min, cols, more) => job(id, `VALUES ?occ { ${h.V(occs)} } ?item wdt:P106 ?occ . ?item wdt:P31 wd:Q5 . FILTER NOT EXISTS { ?item wdt:P1399 ?crime } ${more || ''}`, min, cols, { fam: true });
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

  const FILM = ['Q11424', 'Q29168811', 'Q24869'], FILMCOLS = { mpas: 'P1657', genres: 'P136' };
  const GAMECOLS = { esrbs: 'P852', pegis: 'P908' };
  const BAND = ['Q215380', 'Q5741069', 'Q216337'];
  const CLUB = ['Q476028', 'Q103229495'], STADIUM = ['Q483110', 'Q1076486', 'Q641226'];
  // a song, single or composition performed (P175) by the artist
  const song = who => `?item wdt:P175 wd:${who} . VALUES ?cls { ${h.V(['Q7366', 'Q134556', 'Q105543609'])} } ?item wdt:P31 ?cls .`;
  const LEAGUES = { premierleague: 'Q9448', laliga: 'Q324867', seriea: 'Q15804', bundesliga: 'Q82595', ligue1: 'Q13394', mls: 'Q18543' };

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
    job('animechars', inst('Q80447738'), 1, CHAR),                      // anime character (Ash Ketchum, Seto Kaiba): most are not also "animated character"
    job('vgchars', inst('Q1569167'), 1, CHAR),                          // video game character; was 10

    // ------------------------------------------------------------ films
    // `films` is the job of sources.js with the label put right: 1,313 rows where it had 814. Then two bands below it.
    T('films', FILM, 45, 'inst', FILMCOLS),
    T('films30', FILM, 30, 'inst', FILMCOLS, { max: 45 }),
    T('films20', FILM, 20, 'inst', FILMCOLS, { max: 30 }),
    // animated film, animated feature film, anime film (Spirited Away is an "anime film" and nothing else, so no job had it)
    T('animfilms', ['Q202866', 'Q29168811', 'Q20650540'], 10, 'inst', FILMCOLS),
    // the films Walt Disney Animation Studios, Disneytoon Studios and Pixar produced (P272)
    job('disneyfilms', `VALUES ?co { ${h.V(['Q1047410', 'Q2081339', 'Q127552'])} } ?item wdt:P272 ?co . VALUES ?cls { ${h.V(['Q29168811', 'Q11424', 'Q202866'])} } ?item wdt:P31 ?cls .`, 5, { classes: 'P31', makers: 'P272', mpas: 'P1657' }),
    // ------------------------------------------------------------ games and toys
    T('videogames', ['Q7889'], 22, 'inst', GAMECOLS),
    T('videogames10', ['Q7889'], 10, 'inst', GAMECOLS, { max: 22 }),
    T('boardgames', ['Q131436'], 3),                                    // was 5
    T('cardgames', ['Q142714'], 3),                                     // was 5
    T('toys', ['Q11422'], 3, 'both'),                                   // was 6
    T('consoles', ['Q8076', 'Q941818', 'Q17589470', 'Q1057259'], 2, 'both'), // was 5
    T('chessopenings', ['Q103632'], 1, 'both'),                         // was 5
    T('gamegenres', ['Q659563'], 2),                                    // video game genre
    T('gamecompanies', ['Q210167', 'Q1137109'], 10, 'inst', { classes: 'P31' }), // video game developer, video game publisher
    // ------------------------------------------------------------ music, stage, art, stories
    T('genres', ['Q188451'], 8),                                        // was 15
    T('bands', BAND, 45),
    T('bands15', BAND, 15, 'inst', null, { max: 45 }),
    // a musical is a work whose form (P7937) is "musical"; the old job (instances of "musical") found 51
    job('musicals', '{ ?item wdt:P7937 wd:Q2743 } UNION { ?item wdt:P31 wd:Q2743 }', 3),
    T('dances', ['Q11639', 'Q1792379'], 5, 'both'),                     // was 8
    who('painters', ['Q1028181'], 25),                                  // was 40
    // composers whose genre (P136) is classical music or opera; and film score composers. (Every "composer" would
    // take in each singer-songwriter, which is why build.js fed this list nothing.)
    who('composers', ['Q36834'], 20, { occs: 'P106', born: 'P569' }, 'VALUES ?g { wd:Q9730 wd:Q1344 } ?item wdt:P136 ?g .'),
    who('filmcomposers', ['Q1415090'], 15, { occs: 'P106' }),
    T('paintings', ['Q3305213'], 12),                                   // was 30
    T('fairytales', ['Q699', 'Q693'], 2),                               // fairy tale, and fable; was 8, fairy tales only
    T('deities', ['Q178885', 'Q22989102', 'Q11688446', 'Q24249', 'Q16513881', 'Q205985'], 5, 'both'), // was 10
    T('creatures', ['Q2239243'], 5, 'deep'),                            // was 10
    T('typefaces', ['Q17451'], 2),                                      // was 5
    job('taylorswift', song('Q26876'), 0),
    job('beatles', song('Q1299'), 0),
    T('moviegenres', ['Q201658'], 8),                                   // film genre
    T('tvtypes', ['Q15961987'], 5),                                     // television genre
    T('filmseries', ['Q24856'], 8),                                     // film series
    // ------------------------------------------------------------ sport
    T('soccerclubs', CLUB, 22),
    T('soccerclubs10', CLUB, 10, 'inst', null, { max: 22 }),
    T('stadiums', STADIUM, 22),
    T('stadiums8', STADIUM, 8, 'inst', null, { max: 22 }),
    T('martialarts', ['Q11420'], 3, 'both'),                            // was 8
    T('yoga', ['Q466797'], 1),                                          // asana
    T('sportkinds', ['Q31629'], 8),                                     // type of sport (instances only)
    job('equipment', '?item wdt:P279 wd:Q768186 .', 3),                 // direct kinds of sports equipment
    // the clubs listed as taking part (P1923) in a season (P3450) of a league
    job('leagueclubs', `VALUES ?lg { ${h.V(Object.values(LEAGUES))} } ?season wdt:P3450 ?lg . ?season wdt:P1923 ?item .`, 5, null, { vars: cat('lg', 'leagues') }),
    T('rollercoasters', ['Q204832'], 2),                                // was 4
    T('themeparks', ['Q194195', 'Q2416723'], 5),                        // was 10
    who('ath_football', ['Q937857'], 35),                               // was 45
    who('ath_basketball', ['Q3665646'], 15),                            // was 18
    who('ath_baseball', ['Q10871364'], 8),                              // was 10
    who('ath_amfootball', ['Q19204627'], 8),                            // was 10
    who('ath_hockey', ['Q11774891'], 12),                               // was 14
    who('ath_tennis', ['Q10833314'], 18),                               // was 22
    who('ath_track', ['Q11513337'], 18),                                // was 22
    who('ath_swim', ['Q10843402'], 15),                                 // was 18
    who('ath_boxing', ['Q11338576'], 15),                               // was 18
    who('ath_racing', ['Q378622'], 12),                                 // was 18
    who('ath_golf', ['Q11303721'], 8),                                  // was 12
    who('ath_cricket', ['Q12299841'], 10),                              // was 14
    who('ath_gymnast', ['Q16029547'], 10),                              // was 14
    // sports no job had: cycling, rugby union, volleyball, alpine and cross-country skiing, figure and speed
    // skating, badminton, table tennis, handball, judo, skateboarding, surfing, rowing, artistic gymnastics
    who('ath_more', ['Q2309784', 'Q14089670', 'Q15117302', 'Q4144610', 'Q13382608', 'Q13219587', 'Q10866633', 'Q13141064', 'Q13382519', 'Q12840545', 'Q6665249', 'Q17502714', 'Q13561328', 'Q13382576', 'Q13381572'], 20),
    // ------------------------------------------------------------ everyday life
    T('jobs', ['Q28640', 'Q12737077'], 12),                             // was 25
    T('instruments', ['Q34379', 'Q1798603', 'Q173453', 'Q133163', 'Q52954', 'Q181247', 'Q2140028', 'Q1254773'], 3, 'both'), // was 6
    T('carbrands', ['Q786820', 'Q4830453'], 5, 'inst', null, null, 'FILTER EXISTS { ?item wdt:P452 wd:Q190117 }'), // was 12
    T('carmodels', ['Q3231690', 'Q59773381'], 6),                       // was 12
    T('colors', ['Q1075'], 2),                                          // was 5
    T('clothing', ['Q11460', 'Q80151', 'Q22676'], 4, 'sub'),            // was 8
    T('furniture', ['Q14745'], 4, 'sub'),                               // was 8
    T('holidays', ['Q1445650', 'Q1197685', 'Q2558684', 'Q15275719'], 8), // was 15
    T('boynames', ['Q12308941'], 4),                                    // was 25
    T('girlnames', ['Q11879590'], 4),                                   // was 25
    T('unisexnames', ['Q3409032'], 4),                                  // unisex given name: Alex, Kim, Robin
    T('emotions', ['Q9415'], 5, 'sub'),                                 // was 10
    T('buildings', ['Q41176'], 8, 'sub'),                               // was 15
    T('vehicles', ['Q42889', 'Q1420', 'Q11446', 'Q197', 'Q870'], 8, 'sub'), // was 15
    T('hats', ['Q80151'], 2, 'sub'),                                    // was 5
    T('knots', ['Q1076532', 'Q1361838'], 1, 'both'),                    // was 3
    T('ships', ['Q11446', 'Q2811', 'Q17205', 'Q174736', 'Q182531', 'Q170013'], 15, 'inst'), // was 30
    T('colleges', ['Q3918', 'Q189004', 'Q23002054', 'Q902104'], 10, 'inst', null, null, '?item wdt:P17 wd:Q30 .'), // was 18
    T('hobbies', ['Q47728'], 3),                                        // hobby
    T('kitchenware', ['Q3773693', 'Q1521410', 'Q154038'], 8, 'below'),  // kinds of kitchen utensil, kitchenware, cookware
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
  // superhero comics and their films (most of whose characters have been in a cartoon or a game at some point)
  const CAPES = ['Q1152150', 'Q2246088', 'Q642878', 'Q931597', 'Q18281265', 'Q20775209', 'Q116545465'];
  // the one cartoon universe left out of "a cartoon character": Hazbin Hotel and Helluva Boss, whose cast names are
  // not for a school game. (South Park and Family Guy stay in: Stewie Griffin and Eric Cartman are what people type.)
  const HELLAVERSE = ['Q113126505'];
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
    // cartoon characters: animated and anime characters with an article somewhere (an animated Superman, Kaa or
    // Paddington counts, though each is also a comics or book character), not legends (Santa Claus); then the casts
    // of the cartoon universes and of Disney's and Pixar's films
    cartoons: f => chars(f, 'animchars', r => known(r) && !inUni(r, ...HELLAVERSE) && !isA(r, ...LEGEND)).concat(chars(f, 'animechars', known),
      chars(f, 'uni_toons', r => isChar(r) && known(r)), chars(f, 'uni_toons2', r => isChar(r) && known(r)),
      chars(f, 'uni_disney', r => isChar(r) && known(r)), chars(f, 'disneychars', known), chars(f, 'pixarchars', known)),
    // every video game character with an article somewhere, and the casts of the game universes. A character that
    // is also a comics or book character stays in: Max Payne, Thrall and Revan are all three, and so is Darth Vader,
    // who has been in plenty of games.
    gamechars: f => f.ab('a Nintendo character').concat(
      chars(f, 'vgchars', known),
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
