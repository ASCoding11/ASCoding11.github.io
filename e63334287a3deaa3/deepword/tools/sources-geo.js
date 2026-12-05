/*
 * Geography: more answers for the place lists (countries, capitals, cities, rivers, mountains, islands, lakes,
 * seas, deserts, parks, languages, currencies, landmarks and the rest of the `geo` prompts).
 * Loaded by sources.js (jobs) and build.js (feeds): module.exports = (helpers) => ({ jobs, feeds }).
 *
 * Jobs. A job with the id of one in sources.js replaces it; a new id is added before the safety scan.
 * Every class and property below was looked at with a small sample query first (5 Dec 2026); what each one holds
 * is in the comment beside it. Three things were learnt on the public endpoint:
 *   - A class with hundreds of thousands of members (river, mountain, lake, island) only finishes inside the 60 s
 *     limit when the sitelink filter runs before the names are fetched. big() does that with the optimizer turned
 *     off and an inner SELECT, and takes a sitelink band (lo <= sitelinks < hi) so one class can be split into
 *     several jobs of at most about 4,000 rows each (about 30 s).
 *   - `cs` is every country (P17) of the item, '|'-separated QIDs, so build.js can tell a river in the United
 *     States or an island's country without another query. `co` is one coordinate, "Point(lon lat)".
 *   - Subclasses matter: French rivers are "main stem", many lakes are "salt lake" or "reservoir", many national
 *     parks are "national park of <country>", so the lists name those classes too (or walk P279 for small trees).
 *
 * Feeds are at the end: for each list in prompts.js, a small function body (a string) that uses build.js's own
 * helpers and returns the entries for that list. See FEEDS below for the exact contract.
 */
'use strict';
module.exports = h => {
  const { things, people, V, HEAD, TAIL } = h; // eslint-disable-line no-unused-vars
  const NAMES = `?item rdfs:label ?label . FILTER(lang(?label)="en")
  OPTIONAL { ?item skos:altLabel ?alt . FILTER(lang(?alt)="en") }
  OPTIONAL { ?en schema:about ?item; schema:isPartOf <https://en.wikipedia.org/> }`;
  const CS = '(GROUP_CONCAT(DISTINCT ?c; separator="|") AS ?cs)';
  // big: instances (P31) of the classes with lo <= sitelinks < hi (hi 0 = no upper limit), with their countries.
  //   `classes` can also be a ready-made pattern that binds ?item (a property instead of a class, say).
  //   opts.co  also one coordinate; opts.cls also the item's classes; opts.where extra pattern inside the inner
  //   SELECT (it runs before the names are fetched); opts.path instead of wdt:P31.
  // The countries (and coordinate, classes) are gathered in the inner SELECT: gathered beside the aliases they
  // multiply the rows (the Danube has ten countries and twenty aliases) and the query runs out of time.
  function big(id, classes, lo, hi, opts) {
    opts = opts || {};
    const band = hi ? `FILTER(?sl >= ${lo} && ?sl < ${hi})` : `FILTER(?sl >= ${lo})`;
    const more = (opts.co ? ' ?co' : '') + (opts.cls ? ' ?cls' : '');
    return { id, q: `SELECT ${HEAD} ?cs${more} WHERE {
  hint:Query hint:optimizer "None" .
  { SELECT ?item ?sl ${CS}${opts.co ? ' (SAMPLE(?coord) AS ?co)' : ''}${opts.cls ? ' (GROUP_CONCAT(DISTINCT ?k; separator="|") AS ?cls)' : ''} WHERE {
      ${typeof classes === 'string' ? classes : `VALUES ?class { ${V(classes)} } ?item ${opts.path || 'wdt:P31'} ?class .`} ?item wikibase:sitelinks ?sl . ${band} ${opts.where || ''}
      OPTIONAL { ?item wdt:P17 ?c }${opts.co ? ' OPTIONAL { ?item wdt:P625 ?coord }' : ''}${opts.cls ? ' OPTIONAL { ?item wdt:P31 ?k }' : ''}
    } GROUP BY ?item ?sl }
  ${NAMES}
} GROUP BY ?item ?sl ?label ?en ?cs${more}` };
  }
  // bands: one class list cut into several jobs by sitelinks; ids[i] takes cuts[i] <= sitelinks < cuts[i-1].
  const bands = (ids, classes, cuts, opts) => ids.map((id, i) => big(id, classes, cuts[i], i ? cuts[i - 1] : 0, opts));

  // ------------------------------------------------------------------ classes (each sampled; see the header)
  const RIVER = ['Q4022', 'Q573344', 'Q159675']; // river; main stem (Rhine, Loire, Var: how French and German rivers are filed); tributary (Aare, Big Sioux River)
  const MOUNTAIN = ['Q8502', 'Q207326', 'Q3116906']; // mountain; summit (Weisshorn, Botev Peak); ultra-prominent peak (Mont Blanc, Musala)
  const LAKE = ['Q23397', 'Q131681', 'Q188025', 'Q211302', 'Q204324', 'Q100900880', 'Q2912558', 'Q1165822', 'Q3497768', 'Q1851937',
    'Q9019918', 'Q3215290', 'Q6341928', 'Q11349558', 'Q2623499', 'Q4862348', 'Q1140477', 'Q458063', 'Q3511952', 'Q4735538',
    'Q1734500', 'Q2430594', 'Q317995', 'Q1320719', 'Q7205721', 'Q4862338', 'Q3738260', 'Q3267675', 'Q11688146', 'Q3488975',
    'Q3293106', 'Q3496214', 'Q11726988', 'Q1571114']; // lake, reservoir (Lake Mead, Walden Pond), salt lake (Lop Nur), glacial, crater, hypersaline (Lake Tuz), meromictic, dry, tarn, endorheic, artificial, rift, soda (Lake Natron), ribbon (Ullswater), polymictic (Inle Lake), subglacial (Lake Vostok), ancient, tectonic, alpine, karst, moraine- and landslide-dammed, proglacial, pluvial, the mixing and nutrient kinds, impact-crater and pink lakes
  const ISLAND = ['Q23442', 'Q33837', 'Q42523', 'Q207524', 'Q1161185', 'Q1402592', 'Q1205140', 'Q555937']; // island, archipelago, atoll (Kwajalein, Kiritimati), islet, volcanic island (Moorea), island group (Thousand Islands), barrier island (Padre Island), tidal island (Lindisfarne)
  const LANGUAGE = ['Q34770', 'Q1288568', 'Q33742', 'Q20162172', 'Q45762', 'Q436240', 'Q33215', 'Q34228', 'Q33289', 'Q838296']; // language, modern, natural, human, dead (Latin, Old Norse), ancient (Sanskrit, Hittite), constructed (Esperanto, Klingon), sign (ASL, Auslan), creole (Haitian Creole, Tok Pisin), auxiliary (Ido). Not "dialect" (Cockney, American English)
  const BRIDGE = ['Q12280', 'Q537127', 'Q12570', 'Q158555', 'Q158438', 'Q1210334', 'Q1068842', 'Q3397526', 'Q12042110', 'Q911663',
    'Q1825472', 'Q7814330', 'Q5592057', 'Q181348', 'Q1429218']; // bridge and its kinds: road, suspension, cable-stayed, arch, railway, foot, stone, steel, bascule, covered, toll, through arch, viaduct, cantilever

  const VOLCANO = ['Q8072', 'Q169358', 'Q212057', 'Q332614', 'Q534282', 'Q674775', 'Q1368970', 'Q2143039', 'Q1806785', 'Q1200524',
    'Q1491559', 'Q1330974', 'Q1197120', 'Q771409', 'Q1325302', 'Q159954']; // volcano, stratovolcano, shield volcano, supervolcano, lava dome (Mount Pelée), submarine volcano (Kick-'em-Jenny), volcanic cone, fissure vent (Laki), cinder cone (Parícutin), complex volcano (Mount Asama), somma, active, extinct, subglacial (Katla), dormant, caldera (Krakatoa, Tambora). Three ids in the old list (Q190869, Q1371468, Q213397) have no members and are gone
  const SEA = ['Q165', 'Q204894', 'Q2578218', 'Q1973404', 'Q986177', 'Q9430']; // sea, marginal sea (Sea of Okhotsk, Wadden Sea), inland sea (Seto Inland Sea), adjacent sea (Sea of Marmara), mediterranean sea, ocean
  const GULF = ['Q1322134', 'Q39594', 'Q37901', 'Q1210950', 'Q491713']; // gulf, bay, strait, channel, sound (Puget Sound, Long Island Sound)
  const TERRITORY = ['Q161243', 'Q46395', 'Q462778', 'Q783733', 'Q1352230', 'Q719487', 'Q202216', 'Q11687019', 'Q15304003', 'Q1138279',
    'Q185086', 'Q779415', 'Q66724388', 'Q26934845', 'Q783953']; // dependent territory; British Overseas Territory; US insular area, unincorporated territory and territory; French overseas collectivity and overseas department; Australian external territory; country of the Kingdom of the Netherlands; associated state (Niue, Cook Islands); Crown Dependency; Chinese special administrative region; autonomous country in the Kingdom of Denmark; integral overseas territory (Svalbard, Bonaire); Antarctic claim (Ross Dependency)
  const CITY = ['Q515', 'Q1549591', 'Q1637706', 'Q5119', 'Q174844', 'Q200250', 'Q208511', 'Q3957', 'Q1093829', 'Q15127012', 'Q494721',
    'Q748149', 'Q747074', 'Q484170', 'Q2074737', 'Q42744322', 'Q22865', 'Q3184121']; // city, big city, million city, capital city, megacity, metropolis, global city, town, city and town in the United States, city of Japan, prefecture-level city of China, comune of Italy, commune of France, municipality of Spain, urban municipality and independent city of Germany, municipality of Brazil
  // Landmarks: what a class holds decides how well known an item must be before it is "a famous landmark".
  const LM20 = ['Q570116', 'Q1779653', 'Q143912', 'Q1967454', 'Q954501', 'Q1440300', 'Q202570', 'Q83471', 'Q34038', 'Q11166728',
    'Q853854', 'Q1035294', 'Q12516', 'Q170980', 'Q7362268', 'Q150784']; // tourist attraction (London Eye, Hollywood Sign), colossal statue (Christ the Redeemer), triumphal arch, US National Memorial, natural arch, observation tower (Space Needle), Ferris wheel, geyser, waterfall, television tower, clock tower, henge, pyramid, obelisk, Roman amphitheatre, canyon
  const LM35 = ['Q2319498', 'Q16560', 'Q23413', 'Q751876', 'Q11303', 'Q4989906', 'Q82117', 'Q483453', 'Q162875', 'Q381885', 'Q39715',
    'Q12518', 'Q5003624', 'Q575759', 'Q53536964', 'Q2114972', 'Q1139493', 'Q5393308', 'Q842402', 'Q845945', 'Q44539', 'Q32815',
    'Q1785071', 'Q57831', 'Q153562', 'Q7138926', 'Q54114', 'Q22746']; // architectural landmark, palace, castle, château, skyscraper, monument, city gate, fountain, mausoleum, tomb, lighthouse, tower, memorial, war memorial, royal and presidential palace, inselberg (Uluru), Buddhist and Hindu temple, Shinto shrine, temple, mosque, fort, fortress, opera house, parliament building, boulevard, urban park
  const LM50 = ['Q839954', 'Q174782', 'Q2977', 'Q56242215', 'Q120560', 'Q16970', 'Q160742', 'Q44613', 'Q12284', 'Q79007', 'Q35509', 'Q107679']; // archaeological site, square, cathedral, Catholic cathedral, minor basilica, church building, abbey, monastery, canal, street, cave, cliff
  const LM70 = ['Q33506', 'Q207694']; // museum, art museum (Louvre, British Museum)
  // Left out on purpose after sampling: "ancient city" (holds Cairo and Trier), World Heritage Site as a class (Lake
  // Baikal, Wrangel Island), "statue" (David, Venus de Milo), "massif" (Mount Kilimanjaro) and "dialect" (Cockney).

  const WHO = '(GROUP_CONCAT(DISTINCT ?of; separator="|") AS ?ofs)';
  const jobs = [
    // ---------------------------------------------------------------- replaced: the same lists, deeper
    // countries: as before, minus states that no longer exist (the old query let "Russian Empire", "Kingdom of
    // Romania" and "Principality of Waldeck" in as countries, and as countries in Europe)
    things('countries', ['Q3624078', 'Q6256'], 40, 'inst', 'OPTIONAL { ?item wdt:P30 ?cont } FILTER NOT EXISTS { ?item wdt:P576 ?gone }', '(GROUP_CONCAT(DISTINCT ?cont; separator="|") AS ?conts)'),
    ...bands(['rivers', 'rivers14', 'rivers10', 'rivers8', 'rivers7'], RIVER, [20, 14, 10, 8, 7]),  // was 14+
    ...bands(['mountains', 'mountains10', 'mountains8', 'mountains7'], MOUNTAIN, [14, 10, 8, 7]),   // was 14+
    ...bands(['lakes', 'lakes7', 'lakes6'], LAKE, [10, 7, 6]),                                    // was 18+, lake only
    ...bands(['islands', 'islands9', 'islands7', 'islands6'], ISLAND, [14, 9, 7, 6], { co: true, cls: true }), // was 18+
    ...bands(['languages', 'languages8'], LANGUAGE, [12, 8]),                                     // was 25+
    big('bridges', BRIDGE, 8, 0),                                                                 // was 25+ (and took 57 s)
    big('ranges', ['Q46831', 'Q1437459', 'Q674541'], 6, 0),   // was 10+; mountain range, range that is not one geological unit (Rocky Mountains, Carpathians), low mountain range (Ore Mountains, Black Forest)
    big('volcanoes', VOLCANO, 3, 0),                          // was 6+
    big('deserts', ['Q8514', 'Q319120'], 2, 0),               // was 5+; desert, erg (Grand Erg Oriental, An Nafud)
    big('currencies', ['Q8142'], 3, 0),                       // was 10+
    big('seas', SEA, 3, 0),                                   // was 15+ with the gulfs and bays in the same job
    big('nationalparks', ['Q46169'], 3, 0, { path: 'wdt:P31/wdt:P279*' }), // was 15+, and missed "national park of Canada / South Africa / England and Wales ..."
    // ---------------------------------------------------------------- new
    big('gulfs', GULF, 12, 0),
    // every item with a Smithsonian Global Volcanism Program number (P1886): a volcano whatever class it has
    // (Mount Tongariro, Masaya and Elbrus are only "mountain" by class)
    big('volcanoes_gvp', '?item wdt:P1886 ?gvp .', 3, 0),
    big('cryptocurrencies', ['Q13479982'], 20, 0),            // Bitcoin, Ethereum, Dogecoin, Tether
    big('territories', TERRITORY, 10, 0, { where: 'FILTER NOT EXISTS { ?item wdt:P576 ?gone }' }),
    big('formercountries', ['Q3024240', 'Q99541706'], 30, 0), // historical country (Yugoslavia, Prussia, Ming dynasty); historical unrecognized state (Biafra, Rhodesia, Confederate States)
    big('resorts', ['Q1021711'], 15, 0),                      // seaside resort (Great Yarmouth, Sunny Beach, Acapulco)
    big('landmarks20', LM20, 20, 0, { co: true }), big('landmarks35', LM35, 35, 0, { co: true }), big('landmarks50', LM50, 50, 0, { co: true }), big('landmarks70', LM70, 70, 0, { co: true }),
    // anything with a heritage listing (P1435) and 40+ Wikipedias that has no population: the listed buildings and
    // sites of every country, without the listed towns
    big('landmarks_listed', '?item wdt:P1435 ?listing .', 40, 0, { co: true, where: 'FILTER NOT EXISTS { ?item wdt:P1082 ?people }' }),
    // US National Historic Landmarks (P1435 = Q624232): the Alamo, Graceland, Monticello, Fenway Park
    big('landmarks_us', '?item wdt:P1435 wd:Q624232 .', 12, 0),
    // capitals: the capital (P36) of every sovereign state that still exists; `ofs` is the state(s)
    { id: 'capitals_wd', q: `SELECT ${HEAD} ${WHO} WHERE { ?of wdt:P31 wd:Q3624078 . FILTER NOT EXISTS { ?of wdt:P576 ?gone } ?of wdt:P36 ?item .
  ${TAIL.replace('MIN', 10)} } GROUP BY ?item ?sl ?label ?en` },
    // demonyms: what the people of each country are called (P1549, English). The row's item is the country, its
    // label the demonym and `cl` the country's own name (a few countries carry their own name as a "demonym")
    { id: 'demonyms', q: `SELECT ?item ?sl ?label ?en ?cl WHERE { VALUES ?class { wd:Q3624078 wd:Q6256 } ?item wdt:P31 ?class . FILTER NOT EXISTS { ?item wdt:P576 ?gone }
  ?item wikibase:sitelinks ?sl . FILTER(?sl >= 40) ?item wdt:P1549 ?label . FILTER(lang(?label)="en") ?item rdfs:label ?cl . FILTER(lang(?cl)="en")
  OPTIONAL { ?en schema:about ?item; schema:isPartOf <https://en.wikipedia.org/> } } GROUP BY ?item ?sl ?label ?en ?cl` },
    // nicknames (P1449, English) of US states, and of cities with 60+ Wikipedias; `cl` is the place
    { id: 'statenicks', q: `SELECT ?item ?sl ?label ?en ?cl WHERE { ?item wdt:P31 wd:Q35657 . ?item wikibase:sitelinks ?sl . ?item wdt:P1449 ?label . FILTER(lang(?label)="en")
  ?item rdfs:label ?cl . FILTER(lang(?cl)="en") OPTIONAL { ?en schema:about ?item; schema:isPartOf <https://en.wikipedia.org/> } } GROUP BY ?item ?sl ?label ?en ?cl` },
    { id: 'citynicks', q: `SELECT ?item ?sl ?label ?en ?cl WHERE { hint:Query hint:optimizer "None" .
  { SELECT DISTINCT ?item ?sl WHERE { VALUES ?class { ${V(CITY.slice(0, 7))} } ?item wdt:P31 ?class . ?item wikibase:sitelinks ?sl . FILTER(?sl >= 60) } }
  ?item wdt:P1449 ?label . FILTER(lang(?label)="en") ?item rdfs:label ?cl . FILTER(lang(?cl)="en")
  OPTIONAL { ?en schema:about ?item; schema:isPartOf <https://en.wikipedia.org/> } } GROUP BY ?item ?sl ?label ?en ?cl` },
    // host cities of the Summer (Q159821) and Winter (Q82414) Olympic Games: the place (P276) of each edition
    { id: 'olympic_hosts', q: `SELECT ${HEAD} WHERE { VALUES ?kind { wd:Q159821 wd:Q82414 } ?games wdt:P31 ?kind . ?games wdt:P276 ?item .
  ${TAIL.replace('MIN', 10)} } GROUP BY ?item ?sl ?label ?en` },
    // cities by their English names (GeoNames lists Cologne as Köln), with ISO country codes and population
    { id: 'cities_wd', q: `SELECT ${HEAD} ?ccs ?pop WHERE {
  hint:Query hint:optimizer "None" .
  { SELECT ?item ?sl (GROUP_CONCAT(DISTINCT ?cc; separator="|") AS ?ccs) (MAX(?p) AS ?pop) WHERE {
      VALUES ?class { ${V(CITY)} } ?item wdt:P31 ?class . ?item wikibase:sitelinks ?sl . FILTER(?sl >= 30)
      OPTIONAL { ?item wdt:P17 ?c . ?c wdt:P297 ?cc } OPTIONAL { ?item wdt:P1082 ?p }
    } GROUP BY ?item ?sl }
  ${NAMES}
} GROUP BY ?item ?sl ?label ?en ?ccs ?pop` },
  ];
  // ------------------------------------------------------------------ feeds
  // feeds[key] is the body of a function, as text, for the list `key` in prompts.js ('~<index>' for a prompt whose
  // answers are written inline). build.js runs it with no arguments where its own helpers are in scope:
  //     things(id, rowFilter, opts)  rows(id)  has(field, qid)  ab(question)  placesWhere(fn)  norm(s)
  //     COUNTRY_CONT  ISO_CONT        (Wikidata country -> continents, ISO country code -> GeoNames continent)
  // and it returns what those return: [{ names: [shown, spelling...], sl, pv, pop, q }]. For example:
  //     const run = new Function('things', 'rows', 'has', 'ab', 'placesWhere', 'norm', 'COUNTRY_CONT', 'ISO_CONT', feeds.rivers);
  //     FEEDS.rivers = () => run(things, rows, has, ab, placesWhere, norm, COUNTRY_CONT, ISO_CONT);
  // A feed here stands in for the FEEDS entry of the same key in build.js (each one repeats the ab(...) part the
  // old entry had, so nothing is lost); the Linguabase additions (LBFEEDS) still go on top.
  // geo() below holds what the bodies share. It is real code (so it is checked when this file loads) and each body
  // carries it as text: `const G = (geo)(...)`. It is also exported as `helpers` in case build.js prefers one copy.
  function geo(things, rows, has, norm, placesWhere, COUNTRY_CONT, ISO_CONT) {
    const all = (ids, fn, opts) => [].concat(...ids.map(id => things(id, fn, opts))); // several jobs, one list
    const RIVERS = ['rivers', 'rivers14', 'rivers10', 'rivers8', 'rivers7'], MOUNTAINS = ['mountains', 'mountains10', 'mountains8', 'mountains7'];
    const LAKES = ['lakes', 'lakes7', 'lakes6'], ISLANDS = ['islands', 'islands9', 'islands7', 'islands6'], LANGS = ['languages', 'languages8'];
    const VOLCANOES = ['volcanoes', 'volcanoes_gvp'], LANDMARKS = ['landmarks20', 'landmarks35', 'landmarks50', 'landmarks70', 'landmarks_listed', 'landmarks_us'];
    // Plain words that must not become an answer on their own: the Red River is not "Red", Bear Lake is not "Bear".
    const PLAIN = new Set(('red black white blue green yellow orange grey gray brown pink purple gold golden silver big little great grand long new old ' +
      'north south east west northern southern eastern western upper lower middle central high low round flat deep dry lost mad swift clear cold warm hot ' +
      'sweet bitter salt sand sandy rocky stony muddy snowy rainy bear wolf fox fish eel snake moose deer elk beaver otter eagle goose duck swan crow raven ' +
      'turtle salmon trout pike bass seal dog cat horse pig hog goat rabbit bird pine cedar oak elm maple willow rock stone mud iron copper diamond crystal ' +
      'pearl sugar milk wind powder tongue table test mole peace hope paradise liberty treasure fire block channel cook thousand virgin christmas easter ' +
      'coast painted crater french english indian spanish russian american canadian st saint san santa mount lake river island sea ocean the of and').split(' '));
    // also(entries, re): every entry also answers to its name without the generic word, as a player would say it:
    // "Yalu River" to "Yalu", "Mount Katmai" to "Katmai", "Yoho National Park" to "Yoho", "Badain Jaran Desert" to
    // "Badain Jaran". (The game strips those words from what is typed, but then looks for the bare name in the list.)
    const also = (es, re, plainToo) => {
      for (const e of es) {
        const add = [];
        for (const n of e.names) {
          const b = n.replace(re, ' ').replace(/\s+/g, ' ').trim(), k = norm(b);
          if (b === n || k.length < 3 || (!plainToo && PLAIN.has(k))) continue;
          if (!e.names.some(x => norm(x) === k) && !add.some(x => norm(x) === k)) add.push(b);
        }
        for (const b of add) e.names.push(b);
      }
      return es;
    };
    const RE = {
      river: /^river\s+|\s+river$/i, mount: /^(mount|mt\.?)\s+/i, lake: /^lake\s+|\s+lake$/i,
      island: /^isle of\s+|\s+(island|islands|atoll)$/i, range: /\s+(mountains|mountain range|range)$/i, desert: /\s+desert$/i,
      park: /\s+national park( and preserve)?$/i, volcano: /^(mount|mt\.?|volc[aá]n)\s+|\s+(volcano|caldera)$/i, language: /\s+languages?$/i,
      state: /^(kingdom|grand duchy|duchy|principality|county|republic|sultanate|emirate|khanate|empire|crown colony|colony|dominion|protectorate|province|state) of (the )?|\s+dynasty$/i,
    };
    // where a row is: its countries (P17) and, for the two seas, its coordinate
    const qids = f => String(f || '').replace(/http:\/\/www\.wikidata\.org\/entity\//g, '').split('|').filter(Boolean);
    const cont = c => String(COUNTRY_CONT[c] || '');
    const eur = c => has(cont(c), 'Q46') && !has(cont(c), 'Q48'), asian = c => has(cont(c), 'Q48') && c !== 'Q159'; // Russia, Turkey and Kazakhstan are in both: left out of Europe; Russia left out of Asia too
    const point = r => { const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(r.co || ''); return m ? [+m[1], +m[2]] : null; };
    const inUS = r => has(r.cs, 'Q30');
    const inEurope = r => qids(r.cs).some(eur);
    const inAsia = r => qids(r.cs).some(asian);
    // with a coordinate the two-continent countries can be split: Russia west of the Urals, Turkey west of the Bosphorus
    const inEuropeAt = r => { if (inEurope(r)) return true; const p = point(r); if (!p) return false; return (has(r.cs, 'Q159') && p[0] > 19 && p[0] < 60 && p[1] > 41) || (has(r.cs, 'Q43') && p[0] < 29.05 && p[1] > 40); };
    const inland = r => has(r.cls, 'Q162602') || has(r.cls, 'Q863974'); // river island, lake island
    // Rough boxes (longitude x, latitude y), drawn to leave out the nearest wrong islands:
    // Caribbean: Bahamas to Trinidad; not the Pacific side of Central America, Lake Nicaragua or the Florida Keys.
    const caribbean = r => { const p = point(r); if (!p || inland(r)) return false; const x = p[0], y = p[1];
      return x >= -89 && x <= -59 && y <= 27.6 && y >= (x < -83.5 ? 15.5 : 9.2) && !(y > 24 && x < -79.5); };
    // Mediterranean: Gibraltar to the Levant; not the Atlantic or Biscay coasts, the Alpine lakes and Po valley, the
    // Balkan interior, the Marmara and Black Seas, inland Anatolia, or the Nile and the Red Sea.
    const mediterranean = r => { const p = point(r); if (!p || inland(r)) return false; const x = p[0], y = p[1];
      if (x < -5.6 || x > 35.95 || y < 30 || y > 45.85) return false;
      if (x < 3 && y > 42.6) return false;
      if (x < 12 && y > 44.45) return false;
      if (x > 18.6 && y > 42.5) return false;
      if (x > 19.6 && y > 41.05) return false;
      if (x > 26.8 && y > 40.3) return false;
      if (x > 28.3 && y > 37) return false;
      if (x > 25 && y < 31) return false;
      return true; };
    // towns and cities from Wikidata (English names: GeoNames has Köln, Wikidata has Cologne); `ccs` are ISO codes
    const iso = r => String(r.ccs || '').split('|').filter(Boolean);
    const wd = fn => things('cities_wd', fn, { maxAlts: 4 });
    const wdIn = (codes, min) => wd(r => iso(r).some(c => codes.includes(c)) && (!min || +r.pop >= min || +r.sl >= 60));
    const wdCont = (k, min) => wd(r => iso(r).some(c => ISO_CONT[c] === k) && (!min || +r.pop >= min || +r.sl >= 60));
    const town = (fn) => placesWhere(fn);
    // Names with a colour or an animal in them, as whole words, among the well-known rows of the given jobs.
    const COLOUR = /\b(red|green|blue|black|white|yellow|orange|gold|golden|silver|brown|grey|gray|pink|purple)\b/i;
    const ANIMAL = /\b(buffalo|beaver|eagle|elk|moose|bear|wolf|fox|deer|horse|bull|swan|salmon|turtle|tiger|lion|whale|seal|otter|crow|raven|hawk|falcon|duck|goose|trout|bison|antelope|coyote|cougar|panther|rabbit|goat|sheep|dog|cat|rat|fish|shark|dolphin|crab|pelican|heron|owl|parrot|kangaroo|emu|elephant|camel|monkey|snake|alligator|crocodile|lizard|frog|butterfly|spider|pigeon|stag|boar|badger|mustang|pony|rooster|chicken|turkey|canary|cayman|penguin|walrus|caribou|reindeer|mosquito|bee)s?\b/i;
    const ENGLISH = ['US', 'GB', 'CA', 'AU', 'NZ', 'IE', 'ZA'];
    const named = (re, minSl) => all(RIVERS.slice(0, 2).concat(MOUNTAINS.slice(0, 1), LAKES.slice(0, 1), ISLANDS.slice(0, 1), ['ranges', 'seas', 'gulfs', 'deserts', 'nationalparks', 'countries', 'territories']),
      r => +r.sl >= minSl && re.test(r.label), { maxAlts: 1 });
    return { all, also, RE, RIVERS, MOUNTAINS, LAKES, ISLANDS, LANGS, VOLCANOES, LANDMARKS, qids, eur, asian, inUS, inEurope, inAsia, inEuropeAt, caribbean, mediterranean,
      iso, wd, wdIn, wdCont, town, COLOUR, ANIMAL, ENGLISH, named, point };
  }
  const G = `const G = (${geo})(things, rows, has, norm, placesWhere, COUNTRY_CONT, ISO_CONT);\n`;
  const f = (what, body) => `// ${what}\n${G}return ${body};`;
  const feeds = {
    // ---------------------------------------------------------------- countries and capitals
    // (the country lists keep their feeds in build.js; the `countries` job above no longer holds vanished states)
    capitals: f('capitals: the two Abyssal lists, then the capital of every sovereign state (second capitals such as Sucre, Cape Town and Bloemfontein included); districts are left to the hand list',
      `ab('a European capital city').concat(ab('a capital city in Asia'), things('capitals_wd', r => !/ District$/.test(r.label)))`),
    territories: f('territories: dependent territories, overseas departments and collectivities, Crown Dependencies, special administrative regions, Antarctic claims; none that has ended',
      `things('territories')`),
    former_names: f('old names and vanished countries: historical countries and unrecognised states with 30+ Wikipedias; "Kingdom of Castile" also answers to "Castile", "Ming dynasty" to "Ming"',
      `G.also(things('formercountries'), G.RE.state)`),
    nationalities: f('nationalities: the English demonyms of every country, minus the few entries that only repeat the country name',
      `things('demonyms', r => { const d = norm(r.label), c = norm(r.cl); return d !== c && !c.startsWith(d + ' ') && !/ (and|islands?) /.test(' ' + d + ' '); })`),
    state_nicknames: f('US state nicknames from Wikidata (P1449); norm() drops a leading "the", so "The Gopher State" is "Gopher State"',
      `things('statenicks', r => r.label.length <= 34)`),
    city_nicknames: f('nicknames of cities with 60+ Wikipedias; not initials (LA, NYC), not the bare name repeated, not one bare word',
      `things('citynicks', r => { const n = norm(r.label); return n.includes(' ') && n.length >= 7 && n.length <= 40 && n !== norm(r.cl) && !/^[A-Z.]{2,6}$/.test(r.label); })`),
    olympic_cities: f('host cities of the Summer and Winter Olympic Games (the place of each edition; venue towns are not included)',
      `things('olympic_hosts')`),
    megacities: f('megacities: Wikidata\'s own "megacity" class (New York, Cairo, Dhaka, Bengaluru), at 20+ Wikipedias',
      `things('megacities_wd')`),
    // ---------------------------------------------------------------- towns and cities: GeoNames as before, with
    // lower population floors, plus Wikidata's English names for the same countries
    cities: f('big cities anywhere: GeoNames 150,000+ and Wikidata cities of 150,000+ (or 120+ Wikipedias)',
      `G.town(r => r.pop >= 150000).concat(G.wd(r => +r.pop >= 150000 || +r.sl >= 120))`),
    allcities: f('any city, for the letter prompts (this list had no feed): GeoNames 50,000+ (15,000+ in the US and UK) and Wikidata cities of 15,000+ or 50+ Wikipedias',
      `G.town(r => r.pop >= 50000 || ((r.cc === 'US' || r.cc === 'GB') && r.pop >= 15000)).concat(G.wd(r => +r.pop >= 15000 || +r.sl >= 50))`),
    uscities: f('US cities: GeoNames 10,000+ (was 25,000+) and every US city or town with 30+ Wikipedias (Tombstone, Gettysburg, Nantucket)',
      `G.town(r => r.cc === 'US' && r.pop >= 10000).concat(G.wdIn(['US']))`),
    ukcities: f('UK towns and cities: GeoNames (all, 5,000+) and Wikidata', `G.town(r => r.cc === 'GB').concat(G.wdIn(['GB']))`),
    eucities: f('cities in Europe: GeoNames 20,000+ (was 50,000+) and Wikidata', `G.town(r => ISO_CONT[r.cc] === 'EU' && r.pop >= 20000).concat(G.wdCont('EU', 15000))`),
    asiacities: f('cities in Asia: GeoNames 100,000+ (was 200,000+) and Wikidata', `G.town(r => ISO_CONT[r.cc] === 'AS' && r.pop >= 100000).concat(G.wdCont('AS', 100000))`),
    '~19': f('Italy: GeoNames (all, 5,000+) and Wikidata', `G.town(r => r.cc === 'IT').concat(G.wdIn(['IT']))`),
    aussie: f('Australia: GeoNames (all) and Wikidata', `G.town(r => r.cc === 'AU').concat(G.wdIn(['AU']))`),
    '~21': f('Canada: GeoNames (all) and Wikidata', `G.town(r => r.cc === 'CA').concat(G.wdIn(['CA']))`),
    cities_india: f('India: GeoNames 30,000+ and Wikidata', `G.town(r => r.cc === 'IN' && r.pop >= 30000).concat(G.wdIn(['IN'], 30000))`),
    cities_china: f('China: GeoNames 100,000+ and Wikidata', `G.town(r => r.cc === 'CN' && r.pop >= 100000).concat(G.wdIn(['CN'], 100000))`),
    cities_japan: f('Japan: GeoNames 20,000+ and Wikidata', `G.town(r => r.cc === 'JP' && r.pop >= 20000).concat(G.wdIn(['JP']))`),
    cities_seasia: f('Southeast Asia: GeoNames 30,000+ and Wikidata', `G.town(r => ['TH', 'VN', 'ID', 'PH', 'MY', 'SG', 'KH', 'LA', 'MM', 'BN', 'TL'].includes(r.cc) && r.pop >= 30000).concat(G.wdIn(['TH', 'VN', 'ID', 'PH', 'MY', 'SG', 'KH', 'LA', 'MM', 'BN', 'TL'], 30000))`),
    cities_mideast: f('Middle East: GeoNames 30,000+ and Wikidata', `G.town(r => ['TR', 'IR', 'IQ', 'SA', 'AE', 'IL', 'JO', 'LB', 'SY', 'KW', 'QA', 'BH', 'OM', 'YE', 'EG', 'PS'].includes(r.cc) && r.pop >= 30000).concat(G.wdIn(['TR', 'IR', 'IQ', 'SA', 'AE', 'IL', 'JO', 'LB', 'SY', 'KW', 'QA', 'BH', 'OM', 'YE', 'EG', 'PS'], 30000))`),
    cities_germany: f('Germany: GeoNames (all) and Wikidata', `G.town(r => r.cc === 'DE').concat(G.wdIn(['DE']))`),
    cities_france: f('France: GeoNames (all) and Wikidata', `G.town(r => r.cc === 'FR').concat(G.wdIn(['FR']))`),
    cities_spain: f('Spain: GeoNames (all) and Wikidata', `G.town(r => r.cc === 'ES').concat(G.wdIn(['ES']))`),
    cities_nordic: f('Nordic countries: GeoNames (all) and Wikidata', `G.town(r => ['SE', 'FI', 'NO', 'DK', 'IS'].includes(r.cc)).concat(G.wdIn(['SE', 'FI', 'NO', 'DK', 'IS', 'FO', 'GL']))`),
    cities_benelux: f('Benelux: GeoNames (all) and Wikidata', `G.town(r => ['NL', 'BE', 'LU'].includes(r.cc)).concat(G.wdIn(['NL', 'BE', 'LU']))`),
    cities_alpine: f('Switzerland and Austria: GeoNames (all) and Wikidata', `G.town(r => ['CH', 'AT'].includes(r.cc)).concat(G.wdIn(['CH', 'AT', 'LI']))`),
    cities_easteurope: f('Eastern Europe: GeoNames 10,000+ and Wikidata', `G.town(r => ['PL', 'CZ', 'SK', 'HU', 'RO', 'BG', 'UA', 'BY', 'RS', 'HR', 'SI', 'BA', 'LT', 'LV', 'EE', 'MD', 'MK', 'AL', 'ME', 'XK'].includes(r.cc) && r.pop >= 10000).concat(G.wdIn(['PL', 'CZ', 'SK', 'HU', 'RO', 'BG', 'UA', 'BY', 'RS', 'HR', 'SI', 'BA', 'LT', 'LV', 'EE', 'MD', 'MK', 'AL', 'ME', 'XK'], 10000))`),
    cities_africa: f('Africa: GeoNames 30,000+ and Wikidata', `G.town(r => ISO_CONT[r.cc] === 'AF' && r.pop >= 30000).concat(G.wdCont('AF', 30000))`),
    cities_southamerica: f('South America: GeoNames 30,000+ and Wikidata', `G.town(r => ISO_CONT[r.cc] === 'SA' && r.pop >= 30000).concat(G.wdCont('SA', 30000))`),
    cities_brazil: f('Brazil: GeoNames 20,000+ and Wikidata', `G.town(r => r.cc === 'BR' && r.pop >= 20000).concat(G.wdIn(['BR'], 20000))`),
    cities_mexico: f('Mexico: GeoNames 10,000+ and Wikidata', `G.town(r => r.cc === 'MX' && r.pop >= 10000).concat(G.wdIn(['MX'], 10000))`),
    cities_russia: f('Russia: GeoNames 15,000+ and Wikidata', `G.town(r => r.cc === 'RU' && r.pop >= 15000).concat(G.wdIn(['RU'], 15000))`),
    cities_nz: f('New Zealand: GeoNames (all) and Wikidata', `G.town(r => r.cc === 'NZ').concat(G.wdIn(['NZ']))`),
    // (cities_ireland keeps its feed in build.js: Northern Ireland is told apart there by GeoNames region)
    // ---------------------------------------------------------------- rivers, mountains, lakes, islands, seas
    rivers: f('rivers: Abyssal, then every river with 7+ Wikipedias (was 14+), main stems and tributaries included; each also answers to its bare name',
      `G.also(ab('a river').concat(G.all(G.RIVERS)), G.RE.river)`),
    mountains: f('mountains: Abyssal, mountains and summits with 7+ Wikipedias (was 14+), and the volcanoes; "Mount Wilson" also answers to "Wilson"',
      `G.also(ab('a mountain or volcano').concat(G.all(G.MOUNTAINS), G.all(G.VOLCANOES)), G.RE.mount)`),
    ranges: f('mountain ranges with 6+ Wikipedias (was 10+); "Vindhya Range" also answers to "Vindhya", "Sayan Mountains" to "Sayan"',
      `G.also(things('ranges'), G.RE.range)`),
    volcanoes: f('volcanoes: the volcano classes at 3+ Wikipedias (was 6+) and everything with a Global Volcanism Program number; "Mount Katmai" also answers to "Katmai"',
      `G.also(G.all(G.VOLCANOES), G.RE.volcano)`),
    lakes: f('lakes of every kind (salt lakes, reservoirs, tarns) with 6+ Wikipedias (was 18+, plain "lake" only); "Cayuga Lake" also answers to "Cayuga"',
      `G.also(G.all(G.LAKES), G.RE.lake)`),
    islands: f('islands: Abyssal, then islands, atolls, islets and island groups with 6+ Wikipedias (was 18+); "Kodiak Island" also answers to "Kodiak", "Isle of Skye" to "Skye"',
      `G.also(ab('an island').concat(G.all(G.ISLANDS)), G.RE.island)`),
    '~32': f('islands in the Mediterranean (this prompt had no feed): the island rows whose coordinate is in the Mediterranean box and that are not river or lake islands',
      `G.also(G.all(G.ISLANDS, G.mediterranean), G.RE.island)`),
    deserts: f('deserts and ergs with 2+ Wikipedias (was 5+); "Danakil Desert" also answers to "Danakil"',
      `G.also(things('deserts'), G.RE.desert)`),
    oceans: f('oceans and seas: seas of every kind at 3+ Wikipedias (was 15+), and gulfs, bays, straits, channels and sounds at 12+',
      `things('seas').concat(things('gulfs'))`),
    nationalparks: f('national parks of every country with 3+ Wikipedias (was 15+); "Yoho National Park" also answers to "Yoho"',
      `G.also(things('nationalparks'), G.RE.park, true)`),
    // ---------------------------------------------------------------- languages, money, landmarks
    languages: f('languages: Abyssal, then languages with 8+ Wikipedias (was 25+), with dead, ancient, constructed, sign and creole languages',
      `G.also(ab('a language').concat(G.all(G.LANGS)), G.RE.language, true)`),
    currencies: f('currencies: Abyssal, currencies with 3+ Wikipedias (was 10+), and the best-known cryptocurrencies',
      `ab('a currency').concat(things('currencies'), things('cryptocurrencies'))`),
    landmarks: f('famous landmarks (this list had no feed): towers, statues, palaces, castles, temples, squares, waterfalls and the like by class and fame, heritage-listed buildings with 40+ Wikipedias, US National Historic Landmarks, and bridges with 35+',
      `G.all(G.LANDMARKS).concat(things('bridges', r => +r.sl >= 35))`),
    ab_bridges: f('bridges: Abyssal, then bridges of every kind with 8+ Wikipedias (was 25+)', `ab('a famous bridge').concat(things('bridges'))`),
    beach_spots: f('beach holidays: seaside resorts with 15+ Wikipedias (the hand list keeps the countries and coasts)', `things('resorts')`),
    // ---------------------------------------------------------------- names with something in them
    named_person: f('places named after a real person: anything with a coordinate that Wikidata says is named after (P138) a human, at 40+ Wikipedias',
      `things('named_after_person')`),
    saint_places: f('places named after a saint: towns of 20,000+ whose name starts with Saint, St, San, Santa, Santo, São or Sankt, outside East and South Asia (Thai "San" is not a saint) and minus the Holy Cross, Holy Faith and Holy Saviour',
      `G.town(r => r.pop >= 20000 && /^(Saint|Sainte|St\\.?|San|Santa|Santo|São|Sao|Sankt|Sint)[ -]/.test(r.label) && !/^(Santa (Cruz|Fe|Vera Cruz)|San Salvador|San Tan|Santo Tirso)\\b/.test(r.label) && !['TH', 'CN', 'JP', 'KR', 'KP', 'MM', 'LA', 'VN', 'KH', 'IN', 'BD', 'PK', 'IR', 'TW', 'NP'].includes(r.cc))`),
    new_places: f('places with "New" in the name: towns of 15,000+ and countries, islands and territories whose name has the word New',
      `G.town(r => r.pop >= 15000 && /\\bNew\\b/.test(r.label) && G.ENGLISH.concat(['IN', 'PG']).includes(r.cc)).concat(G.named(/\\bNew\\b/, 15))`),
    colour_places: f('places with a colour in the name: well-known rivers, seas, mountains, ranges and the like whose name has a colour word, and towns of 10,000+ in English-speaking countries that have one',
      `G.named(G.COLOUR, 15).concat(G.town(r => r.pop >= 10000 && G.ENGLISH.includes(r.cc) && G.COLOUR.test(r.label)))`),
    animal_places: f('places with an animal in the name: the same two sources, with an animal word',
      `G.named(G.ANIMAL, 15).concat(G.town(r => r.pop >= 10000 && G.ENGLISH.includes(r.cc) && G.ANIMAL.test(r.label)))`),
    // ---------------------------------------------------------------- lists these prompts would need (see the notes)
    // Seven geo prompts filter a big list with a hand-written pattern of names, so nothing new can ever count
    // there ("Name a river in the United States" takes 28 rivers). If prompts.js gives each its own list (the
    // names in the pattern as its hand list, no filter), these feeds fill them:
    rivers_us: f('rivers in the United States (prompt 23)', `G.also(G.all(G.RIVERS, G.inUS), G.RE.river)`),
    rivers_europe: f('rivers in Europe (prompt 24): every country of the river counts, Russia, Turkey and Kazakhstan left to the hand list', `G.also(G.all(G.RIVERS, G.inEurope), G.RE.river)`),
    islands_caribbean: f('islands in the Caribbean (prompt 31), by coordinate', `G.also(G.all(G.ISLANDS, G.caribbean), G.RE.island)`),
    languages_europe: f('languages spoken in Europe (prompt 35): a country of the language is in Europe', `G.also(G.all(G.LANGS, G.inEurope), G.RE.language, true)`),
    languages_asia: f('languages spoken in Asia (prompt 36)', `G.also(G.all(G.LANGS, G.inAsia), G.RE.language, true)`),
    landmarks_europe: f('landmarks in Europe (prompt 39), Moscow and Istanbul included by coordinate', `G.all(G.LANDMARKS, G.inEuropeAt).concat(things('bridges', r => +r.sl >= 35 && G.inEuropeAt(r)))`),
    landmarks_us: f('landmarks in the United States (prompt 40)', `G.all(G.LANDMARKS, G.inUS).concat(things('bridges', r => +r.sl >= 35 && G.inUS(r)))`),
    capitals_europe: f('capital cities in Europe (prompt 8); Ankara and Astana are in Asia', `things('capitals_wd', r => !/ District$/.test(r.label) && G.qids(r.ofs).some(c => has(COUNTRY_CONT[c], 'Q46') && c !== 'Q43' && c !== 'Q232'))`),
    capitals_asia: f('capital cities in Asia (prompt 9); Moscow is in Europe', `things('capitals_wd', r => !/ District$/.test(r.label) && G.qids(r.ofs).some(c => has(COUNTRY_CONT[c], 'Q48') && c !== 'Q159'))`),
    capitals_africa: f('capital cities in Africa (prompt 10)', `things('capitals_wd', r => !/ District$/.test(r.label) && G.qids(r.ofs).some(c => has(COUNTRY_CONT[c], 'Q15')))`),
  };
  return { jobs, feeds, helpers: geo };
};
