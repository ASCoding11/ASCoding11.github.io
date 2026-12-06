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
 * One job is not Wikidata: geonames1000 downloads GeoNames' towns of 1,000+ people (cities5000 stops at 5,000).
 *
 * Feeds are at the end: for each list in prompts.js, a function of build.js's helpers that returns the answers
 * for that list (the contract is FEEDS_FORMAT.md's; the comment above them says how these are written).
 */
'use strict';
const fs = require('fs'), path = require('path');
// Words a bare name is checked against (see also() in the feeds), read once from two files the build needs anyway:
// plain: the words among Google Books' 20,000 most used that are in the ENABLE dictionary ("egg", "heaven",
//        "club", "useful"); token: any dictionary word, or one of the 50,000 most used in either case ("america").
let WORDS = null;
function words() {
  if (WORDS) return WORDS;
  WORDS = { plain: new Set(), token: new Set() };
  const file = n => path.join(__dirname, 'cache', n);
  if (!fs.existsSync(file('gw.txt')) || !fs.existsSync(file('enable1.txt'))) return WORDS; // then only PLAIN below applies
  const en = new Set(fs.readFileSync(file('enable1.txt'), 'utf8').split(/\s+/));
  for (const w of en) WORDS.token.add(w);
  // (gw.txt gives each word once, in the case it is most often written: "Club", "Rock", "Golden" are capitalised
  // there because of names, but are everyday words all the same, so the test is on the lower case)
  for (const line of fs.readFileSync(file('gw.txt'), 'utf8').split('\n')) {
    const m = /^(\d+)\s+(\S+)/.exec(line); if (!m || +m[1] > 50000) continue;
    const w = m[2].toLowerCase(); WORDS.token.add(w);
    if (+m[1] <= 20000 && en.has(w)) WORDS.plain.add(w);
  }
  return WORDS;
}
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
  const LANGUAGE = ['Q34770', 'Q1288568', 'Q33742', 'Q20162172', 'Q45762', 'Q436240', 'Q33215', 'Q34228', 'Q33289', 'Q838296', 'Q38058796', 'Q2315359']; // language, modern, natural, human, dead (Latin, Old Norse), ancient (Sanskrit, Hittite), constructed (Esperanto, Klingon), sign (ASL, Auslan), creole (Haitian Creole, Tok Pisin), auxiliary (Ido), extinct (Luwian, Yurok), historical (Old English, Middle French, Koine Greek). Not "dialect" (Cockney, American English)
  const BRIDGE = ['Q12280', 'Q537127', 'Q12570', 'Q158555', 'Q158438', 'Q1210334', 'Q1068842', 'Q3397526', 'Q12042110', 'Q911663',
    'Q1825472', 'Q7814330', 'Q5592057', 'Q181348', 'Q1429218', 'Q158218']; // bridge and its kinds: road, suspension, cable-stayed, arch, railway, foot, stone, steel, bascule, covered, toll, through arch, viaduct, cantilever, truss

  const VOLCANO = ['Q8072', 'Q169358', 'Q212057', 'Q332614', 'Q534282', 'Q674775', 'Q1368970', 'Q2143039', 'Q1806785', 'Q1200524',
    'Q1491559', 'Q1330974', 'Q1197120', 'Q771409', 'Q1325302', 'Q159954']; // volcano, stratovolcano, shield volcano, supervolcano, lava dome (Mount Pelée), submarine volcano (Kick-'em-Jenny), volcanic cone, fissure vent (Laki), cinder cone (Parícutin), complex volcano (Mount Asama), somma, active, extinct, subglacial (Katla), dormant, caldera (Krakatoa, Tambora). Three ids in the old list (Q190869, Q1371468, Q213397) have no members and are gone
  const SEA = ['Q165', 'Q204894', 'Q2578218', 'Q1973404', 'Q986177', 'Q9430']; // sea, marginal sea (Sea of Okhotsk, Wadden Sea), inland sea (Seto Inland Sea), adjacent sea (Sea of Marmara), mediterranean sea, ocean
  const GULF = ['Q1322134', 'Q39594', 'Q37901', 'Q1210950', 'Q491713']; // gulf, bay, strait, channel, sound (Puget Sound, Long Island Sound)
  const TERRITORY = ['Q161243', 'Q46395', 'Q462778', 'Q783733', 'Q1352230', 'Q719487', 'Q202216', 'Q11687019', 'Q15304003', 'Q1138279',
    'Q185086', 'Q779415', 'Q66724388', 'Q26934845', 'Q783953']; // dependent territory; British Overseas Territory; US insular area, unincorporated territory and territory; French overseas collectivity and overseas department; Australian external territory; country of the Kingdom of the Netherlands; associated state (Niue, Cook Islands); Crown Dependency; Chinese special administrative region; autonomous country in the Kingdom of Denmark; integral overseas territory (Svalbard, Bonaire); Antarctic claim (Ross Dependency)
  // Towns and cities, in three groups because sitelinks mean different things in each: a "city" with 30 Wikipedias is
  // a known place, while every commune of France and comune of Italy has 30-50 written by bots.
  const CITY = ['Q515', 'Q1549591', 'Q1637706', 'Q5119', 'Q174844', 'Q200250', 'Q208511']; // city, big city, million city, capital city, megacity, metropolis, global city
  const TOWN = ['Q3957', 'Q1093829', 'Q15127012', 'Q494721', 'Q748149'];                  // town, city in the United States, town in the United States, city of Japan, prefecture-level city of China
  const MUNI = ['Q747074', 'Q484170', 'Q2074737', 'Q42744322', 'Q22865', 'Q3184121'];     // comune of Italy, commune of France, municipality of Spain, urban municipality of Germany, independent city of Germany, municipality of Brazil
  // heritage listings (values of P1435) whose members with 35+ Wikipedias are landmarks: World Heritage Site and part
  // of one, Grade I listed building, bien de interés cultural, classified monument historique, Italian national
  // heritage, federal heritage site in Russia, National Monument of Portugal, National Treasure of Japan, scheduled
  // monument, US National Register of Historic Places, Historical Monument of Poland, Historic Monument (Romania)
  const LISTED = ['Q9259', 'Q43113623', 'Q15700818', 'Q23712', 'Q10387684', 'Q26971668', 'Q23668083', 'Q908411', 'Q1139795', 'Q219538',
    'Q19558910', 'Q15981101', 'Q916620'];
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
  const NYC = ['Q60', 'Q11299', 'Q18419', 'Q18424', 'Q18426', 'Q18432']; // New York City, Manhattan, Brooklyn, Queens, the Bronx, Staten Island
  const nyc = (id, where, kind, min) => big(id, `VALUES ?b { ${V(where)} } ?item wdt:P131 ?b . ?item wdt:P31/wdt:P279* wd:${kind} .`, min, 0);
  // cityJob: towns and cities with their countries twice (`cs` QIDs as in big(), `ccs` the countries' ISO codes:
  // Dutch towns belong to the Kingdom of the Netherlands, which has no code) and their largest population figure
  const cityJob = (id, classes, lo, hi) => ({ id, q: `SELECT ${HEAD} ?cs ?ccs ?pop WHERE {
  hint:Query hint:optimizer "None" .
  { SELECT ?item ?sl ${CS} (GROUP_CONCAT(DISTINCT ?cc; separator="|") AS ?ccs) (MAX(?p) AS ?pop) WHERE {
      VALUES ?class { ${V(classes)} } ?item wdt:P31 ?class . ?item wikibase:sitelinks ?sl . FILTER(?sl >= ${lo}${hi ? ` && ?sl < ${hi}` : ''})
      OPTIONAL { ?item wdt:P17 ?c . OPTIONAL { ?c wdt:P297 ?cc } } OPTIONAL { ?item wdt:P1082 ?p }
    } GROUP BY ?item ?sl }
  ${NAMES}
} GROUP BY ?item ?sl ?label ?en ?cs ?ccs ?pop` });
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
    big('seas', SEA, 5, 0),                                   // was 15+ with the gulfs and bays in the same job
    // was 15+; national park and every kind of it (national park of Canada, of South Africa ...): the subclass tree is
    // read first, then its instances (the old P31/P279* path timed out below 15)
    big('nationalparks', '?class wdt:P279* wd:Q46169 . ?item wdt:P31 ?class .', 5, 0),
    // ---------------------------------------------------------------- new
    big('gulfs', GULF, 12, 0),
    // rivers that Wikidata calls a "stream" or a "watercourse" instead (Chattahoochee, Pecos, Tyne, Severn in Maryland)
    big('streams', ['Q47521', 'Q355304'], 8, 0),
    // mountains with a Smithsonian Global Volcanism Program number (P1886): volcanoes that are only "mountain" by
    // class (Mount Tongariro, Masaya, Elbrus). Not every item with a number: islands, lakes and whole ranges have one too
    big('volcanoes_gvp', `VALUES ?mk { ${V(MOUNTAIN)} } ?item wdt:P1886 ?gvp . ?item wdt:P31 ?mk .`, 3, 0),
    big('cryptocurrencies', ['Q13479982'], 20, 0),            // Bitcoin, Ethereum, Dogecoin, Tether
    // below 47 Wikipedias the classes hold only former ones (Venetian Albania, the American zone in Germany)
    big('territories', TERRITORY, 47, 0, { where: 'FILTER NOT EXISTS { ?item wdt:P576 ?gone } FILTER NOT EXISTS { ?item wdt:P31 wd:Q3624078 }' }),
    big('formercountries', ['Q3024240', 'Q99541706'], 30, 0), // historical country (Yugoslavia, Prussia, Ming dynasty); historical unrecognized state (Biafra, Rhodesia, Confederate States)
    big('resorts', ['Q1021711'], 35, 0),                      // seaside resort (Great Yarmouth, Sunny Beach, Acapulco, Scheveningen)
    // the 35+ tier is fetched in two halves: the castles and palaces alone can take 45 s
    big('landmarks20', LM20, 20, 0, { co: true }), big('landmarks35', LM35.slice(0, 14), 35, 0, { co: true }), big('landmarks35b', LM35.slice(14), 35, 0, { co: true }),
    big('landmarks50', LM50, 50, 0, { co: true }), big('landmarks70', LM70, 70, 0, { co: true }),
    // listed sites (LISTED above) with 35+ Wikipedias, a coordinate and no population: the listed buildings and
    // sites, without listed towns (Verona, Quito) or paintings (all P1435 at once is too much for one query)
    big('landmarks_listed', `VALUES ?listing { ${V(LISTED)} } ?item wdt:P1435 ?listing .`, 35, 0, { co: true, where: '?item wdt:P625 ?xy . FILTER NOT EXISTS { ?item wdt:P1082 ?people }' }),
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
  { SELECT DISTINCT ?item ?sl WHERE { VALUES ?class { ${V(CITY)} } ?item wdt:P31 ?class . ?item wikibase:sitelinks ?sl . FILTER(?sl >= 60) } }
  ?item wdt:P1449 ?label . FILTER(lang(?label)="en") ?item rdfs:label ?cl . FILTER(lang(?cl)="en")
  OPTIONAL { ?en schema:about ?item; schema:isPartOf <https://en.wikipedia.org/> } } GROUP BY ?item ?sl ?label ?en ?cl` },
    // towns and cities by their English names (GeoNames lists Cologne as Köln), with ISO country codes (`ccs`)
    // and population (`pop`)
    cityJob('cities_wd', CITY, 60, 0), cityJob('cities_wd42', CITY, 42, 60), cityJob('cities_wd30', CITY, 30, 42), cityJob('towns_wd', TOWN, 45, 0), cityJob('munis_wd', MUNI, 60, 0),
    // New York City (the Abyssal lists): museums and Manhattan neighbourhoods by where they are (P131 = the city or
    // one of its five boroughs) and what they are (museum or neighbourhood, and every kind of each); parks by the
    // three plain classes park, urban park and botanical garden (every kind of park brings in fairgrounds and ballparks)
    nyc('nyc_museums', NYC, 'Q33506', 3), nyc('nyc_hoods', ['Q11299'], 'Q123705', 7),
    big('nyc_parks', `VALUES ?b { ${V(NYC)} } ?item wdt:P131 ?b . VALUES ?pk { wd:Q22698 wd:Q22746 wd:Q167346 } ?item wdt:P31 ?pk .`, 3, 0),
    // GeoNames again, down to towns of 1,000 people (cities5000 stops at 5,000, which leaves out Gettysburg-sized
    // places with a smaller census figure, Keswick, Nantucket, Stowe ...). Same columns as cities5000: unzip it
    // beside cities5000.txt and build.js can read it instead (see the note at the feeds). CC BY 4.0, like the other.
    { id: 'geonames1000', url: 'https://download.geonames.org/export/dump/cities1000.zip', file: 'cities1000.zip' },
    // places named after a real person: anything with a coordinate whose "named after" (P138) is a human, at 40+
    // Wikipedias; `kinds` are the English names of its classes, so the feed can keep places and drop ships,
    // companies and tournaments
    { id: 'named_after_person', q: `SELECT ${HEAD} ?kinds WHERE {
  hint:Query hint:optimizer "None" .
  { SELECT ?item ?sl (GROUP_CONCAT(DISTINCT ?kl; separator="|") AS ?kinds) WHERE {
      { SELECT DISTINCT ?item ?sl WHERE { ?item wdt:P138 ?who . ?who wdt:P31 wd:Q5 . ?item wikibase:sitelinks ?sl . FILTER(?sl >= 40) FILTER EXISTS { ?item wdt:P625 ?xy } } }
      ?item wdt:P31 ?k . ?k rdfs:label ?kl . FILTER(lang(?kl)="en")
    } GROUP BY ?item ?sl }
  ${NAMES}
} GROUP BY ?item ?sl ?label ?en ?kinds` },
  ];
  // ------------------------------------------------------------------ feeds
  // As FEEDS_FORMAT.md asks: feeds[key] is a function of one argument, build.js's helpers as one object `h`
  // (things, ab, placesWhere, has, norm, COUNTRY_CONT, ISO_CONT ...), and returns an array of source answers. `key`
  // is a list name in prompts.js, or '~<index>' for a prompt whose answers are written inline. A feed here
  // replaces build.js's own FEEDS entry of that key; none of them calls base(), because each repeats the ab(...)
  // part the old entry had and reads the replaced jobs itself (rivers is five jobs now, not one).
  // Each feed is written f('what it does', (h, G) => answers); the text is kept on the function as `.what`.
  // geo(h) is what the feeds share (G): the job-id groups, the bare-name spellings, where a row is.
  function geo(h) {
    const { things, has, norm, placesWhere, COUNTRY_CONT, ISO_CONT } = h;
    const all = (ids, fn, opts) => [].concat(...ids.map(id => things(id, fn, opts))); // several jobs, one list
    const RIVERS = ['rivers', 'rivers14', 'rivers10', 'rivers8', 'rivers7'], MOUNTAINS = ['mountains', 'mountains10', 'mountains8', 'mountains7'];
    const LAKES = ['lakes', 'lakes7', 'lakes6'], ISLANDS = ['islands', 'islands9', 'islands7', 'islands6'], LANGS = ['languages', 'languages8'];
    const VOLCANOES = ['volcanoes', 'volcanoes_gvp'], LANDMARKS = ['landmarks20', 'landmarks35', 'landmarks35b', 'landmarks50', 'landmarks70', 'landmarks_listed', 'landmarks_us'];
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
    // A bare name that is an everyday word is a wrong answer waiting to count ("egg" for Egg Island, "america" for
    // Lake Ontario's old name Lake America), so, except in hand-written answers: the bare form of the shown name
    // is left out when it is a plain word and the thing is little known (under 15 sitelinks: the Test, the Mole and
    // Lake Van keep theirs), and the bare form of any other spelling when it is a word at all. The full names
    // ("Egg Island") always count. plainToo turns all of this off (a language is its bare name: "English", "Fox").
    const also = (es, re, plainToo) => es.map(e => {
      const add = [], known = e.hand || +e.sl >= 15;
      e.names.forEach((n, i) => {
        const b = n.replace(re, ' ').replace(/\s+/g, ' ').trim(), k = norm(b);
        if (b === n || k.length < 3 || /^of\s/i.test(b)) return; // not "of Geneva" from "Lake of Geneva"
        if (!plainToo && (PLAIN.has(k) || (!e.hand && (i ? words().token.has(k) : !known && words().plain.has(k))))) return;
        if (!e.names.some(x => norm(x) === k) && !add.some(x => norm(x) === k)) add.push(b);
      });
      return add.length ? Object.assign({}, e, { names: e.names.concat(add) }) : e; // a copy: ab() answers are shared
    });
    const RE = {
      river: /^river\s+|\s+river$/i, mount: /^(mount|mt\.?)\s+/i, lake: /^lake\s+|\s+lake$/i,
      island: /^isle of\s+|\s+(island|islands|atoll)$/i, range: /\s+(mountains|mountain range|range)$/i, desert: /\s+desert$/i,
      park: /\s+national park( and preserve)?$/i, volcano: /^(mount|mt\.?|volc[aá]n)\s+|\s+(volcano|caldera|sopka)$/i, language: /\s+languages?$/i,
      dynasty: /\s+dynasty$/i, // "Ming dynasty" is "Ming"; not "Kingdom of Hungary" to "Hungary", which is still there
    };
    // only(entries, re): keep just the spellings that fit the pattern (GeoNames lists "Mentor" beside New Berlin)
    const only = (es, re) => es.map(e => { const names = e.names.filter(n => re.test(n)), o = Object.assign({}, e, { names });
      if (names[0] !== e.names[0]) delete o.title; return o; }).filter(e => e.names.length);
    // where a row is: its countries (P17) and, for the two seas, its coordinate
    const qids = f => String(f || '').replace(/http:\/\/www\.wikidata\.org\/entity\//g, '').split('|').filter(Boolean);
    const cont = c => String(COUNTRY_CONT[c] || '');
    const eur = c => has(cont(c), 'Q46') && !has(cont(c), 'Q48'), asian = c => has(cont(c), 'Q48') && c !== 'Q159'; // Russia, Turkey and Kazakhstan are in both: left out of Europe; Russia left out of Asia too
    const point = r => { const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(r.co || ''); return m ? [+m[1], +m[2]] : null; };
    const inUS = r => has(r.cs, 'Q30');
    const inEurope = r => qids(r.cs).some(eur);
    const inAsia = r => qids(r.cs).some(asian);
    // languages: a language whose only European country is France is as often from New Caledonia, Guiana or
    // Polynesia (Wikidata gives the state, not the place), so France alone does not make it European
    const langEurope = r => qids(r.cs).some(c => eur(c) && c !== 'Q142');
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
      if (x > 20.5 && x < 21.3 && y > 40.6 && y < 41.2) return false; // Lakes Ohrid and Prespa
      return true; };
    // towns and cities from Wikidata (English names: GeoNames has Köln, Wikidata has Cologne); `ccs` are ISO codes
    const iso = r => String(r.ccs || '').split('|').filter(Boolean).concat(has(r.cs, 'Q29999') ? ['NL'] : []); // Kingdom of the Netherlands
    // a row with no country at all is not a town (one film is classed as a city)
    // and of the municipality classes only real towns: bots gave Spanish villages of 90 people 60 Wikipedias
    const wd = fn => all(['cities_wd', 'cities_wd42', 'cities_wd30', 'towns_wd'], r => !!r.cs && (!fn || fn(r)), { maxAlts: 4 })
      .concat(things('munis_wd', r => !!r.cs && (+r.pop >= 2000 || +r.sl >= 90) && (!fn || fn(r)), { maxAlts: 4 }));
    const wdIn = (codes, min) => wd(r => iso(r).some(c => codes.includes(c)) && (!min || +r.pop >= min || +r.sl >= 60));
    const wdCont = (k, min) => wd(r => iso(r).some(c => ISO_CONT[c] === k) && (!min || +r.pop >= min || +r.sl >= 60));
    const town = (fn) => placesWhere(fn);
    const SEASIA = ['TH', 'VN', 'ID', 'PH', 'MY', 'SG', 'KH', 'LA', 'MM', 'BN', 'TL'];
    const MIDEAST = ['TR', 'IR', 'IQ', 'SA', 'AE', 'IL', 'JO', 'LB', 'SY', 'KW', 'QA', 'BH', 'OM', 'YE', 'EG', 'PS'];
    const EASTEU = ['PL', 'CZ', 'SK', 'HU', 'RO', 'BG', 'UA', 'BY', 'RS', 'HR', 'SI', 'BA', 'LT', 'LV', 'EE', 'MD', 'MK', 'AL', 'ME', 'XK'];
    // rivers: the river bands, and the "streams" job minus the few rows that are something else
    const NOT_RIVER = /\b(estuary|basin|canal|channel|strait|delta|falls|harbou?r|bay|lake|reservoir|glacier)\b/i;
    const rivers = fn => all(RIVERS, fn).concat(things('streams', r => !NOT_RIVER.test(r.label) && (!fn || fn(r))));
    // named after a person: keep rows one of whose classes is a kind of place, drop any that is a ship, a company,
    // a school or an event (`kinds` holds the English names of the row's classes)
    const PLACE_KIND = /\b(city|town|village|settlement|locality|community|place|urban area|municipality|commune|comune|county|parish|borough|capital|state|province|oblast|region|department|district|territory|collectivity|country|continent|island|islands|archipelago|atoll|sea|strait|bay|gulf|channel|lake|river|waterfall|mountain|volcano|stratovolcano|peak|range|massif|glacier|desert|cape|peninsula|airport|aerodrome|airbase|bridge|canal|road|wall|station|park|square|street|stadium|venue|skyscraper|palace|castle|cathedral|basilica|mosque|tower|mausoleum|tomb|monument|cemetery|spaceport)\b/i;
    const NOT_PLACE_KIND = /\b(organi[sz]ation|company(?! town)|business|enterprise|publisher|publishing|brand|chain|ship(?! canal)|cruiser|battlecruiser|battleship|supercarrier|merchantman|shipwreck|tournament|university|college(?! town)|school|institute|institution|foundation|registry|conservatory|library|manufacturer|transit|award|prize|incident|scandal|controversy|council|coup)\b/i;
    const place = r => PLACE_KIND.test(r.kinds || '') && !NOT_PLACE_KIND.test(r.kinds || '');
    // row filters for the lists whose class also holds things that are not answers
    // seas and gulfs: every row but the handful that are something else by name (a park, a canal, a village), and
    // five labels that were wrong when sampled (a gulf entered as "Porto", a town, a vandalised label)
    const water = r => !/national park|canal\b|waterway|beach|cove\b|shelf\b|\bgap\b|creek\b|river\b|^lake /i.test(r.label) && !['Porto', 'Muni', 'Ballito', 'Tseung Kwan O', 'milo es el mejor'].includes(r.label);
    const money = r => !/^(coins|banknotes|coinage|paper money) of |coinage$|coins$|banknotes$| zone$/i.test(r.label); // not "coins of Turkey", "Ruble zone"
    const nick = r => { const n = norm(r.label); return n.length >= 6 && n.length <= 40 && n !== norm(r.cl) && !/\d/.test(n) && !/ and others$/.test(n) && !/^[A-Z. ]{2,6}$/.test(r.label); }; // not ATL, NOLA, "The 313"
    const SAINT = /^(Saint|Sainte|St\.?|San|Santa|Santo|São|Sao|Sankt|Sint)[ -]/;
    const NOT_SAINT = /^(Santa (Cruz|F[eé]|Vera Cruz)|San Salvador|San Tan|Sainte-Croix|Saint-Sauveur|Saint-Esprit|Santo Cristo)(?![a-z])/i; // Holy Cross, Holy Faith, Holy Saviour, Holy Spirit; a Thai-named valley
    const NO_SAINTS = ['TH', 'CN', 'HK', 'MO', 'JP', 'KR', 'KP', 'MM', 'LA', 'VN', 'KH', 'IN', 'BD', 'PK', 'IR', 'TW', 'NP']; // "San" there is not a saint
    const NEW = /\bNew\b/;
    // Names with a colour or an animal in them, as whole words, among the well-known rows of the given jobs.
    const COLOUR = /\b(red|green|blue|black|white|yellow|orange|gold|golden|silver|brown|grey|gray|pink|purple)\b/i;
    const ANIMAL = /\b(buffalo|beaver|eagle|elk|moose|bear|wolf|fox|deer|horse|bull|swan|salmon|turtle|tiger|lion|whale|seal|otter|crow|raven|hawk|falcon|duck|goose|trout|bison|antelope|coyote|cougar|panther|rabbit|goat|sheep|dog|cat|rat|fish|shark|dolphin|crab|pelican|heron|owl|parrot|kangaroo|emu|elephant|camel|monkey|snake|alligator|crocodile|lizard|frog|butterfly|spider|pigeon|stag|boar|badger|mustang|pony|rooster|chicken|turkey|canary|cayman|penguin|walrus|caribou|reindeer|mosquito|bee)s?\b/i;
    const ENGLISH = ['US', 'GB', 'CA', 'AU', 'NZ', 'IE', 'ZA'];
    const named = (re, minSl) => only(all(RIVERS.slice(0, 2).concat(MOUNTAINS.slice(0, 1), LAKES.slice(0, 1), ISLANDS.slice(0, 1), ['ranges', 'seas', 'gulfs', 'deserts', 'nationalparks', 'countries', 'territories']),
      r => +r.sl >= minSl && re.test(r.label), { maxAlts: 2 }), re);
    // natural landmarks: the mountains, volcanoes, lakes and national parks that nearly every Wikipedia has
    const natural = fn => also(all(['mountains'], r => +r.sl >= 70 && (!fn || fn(r))), RE.mount).concat(things('volcanoes', r => +r.sl >= 60 && (!fn || fn(r))),
      also(things('nationalparks', r => +r.sl >= 50 && (!fn || fn(r))), RE.park, true), things('lakes', r => +r.sl >= 80 && (!fn || fn(r))));
    // (landmarks keep up to nine other spellings instead of five: the Wailing Wall, the Golden Pavilion, the Sears Tower)
    const landmarks = fn => all(LANDMARKS, fn, { maxAlts: 10 }).concat(things('bridges', r => +r.sl >= 35 && (!fn || fn(r))), natural(fn));
    return { all, also, RE, RIVERS, MOUNTAINS, LAKES, ISLANDS, LANGS, VOLCANOES, LANDMARKS, qids, eur, asian, inUS, inEurope, inAsia, langEurope, inEuropeAt, caribbean, mediterranean,
      iso, wd, wdIn, wdCont, town, COLOUR, ANIMAL, ENGLISH, named, point, only, water, money, nick, SAINT, NOT_SAINT, NO_SAINTS, NEW, natural, landmarks, rivers, place, SEASIA, MIDEAST, EASTEU };
  }
  let lastH = null, lastG = null; // geo(h) once per helpers object
  const f = (what, fn) => { const feed = h => fn(h, lastH === h ? lastG : (lastH = h, lastG = geo(h))); feed.what = what; return feed; };
  const feeds = {
    // ---------------------------------------------------------------- countries and capitals
    // (the country lists keep their feeds in build.js; the `countries` job above no longer holds vanished states)
    capitals: f('capitals: the two Abyssal lists, then the capital of every sovereign state (second capitals such as Sucre, Cape Town and Bloemfontein included); districts are left to the hand list',
      (h, G) => h.ab('a European capital city').concat(h.ab('a capital city in Asia'), h.things('capitals_wd', r => !/ District$/.test(r.label)))),
    territories: f('territories: dependent territories, overseas departments and collectivities, Crown Dependencies, special administrative regions, Antarctic claims; none that has ended, no sovereign state',
      (h, G) => h.things('territories', r => r.label !== 'British Overseas Territories')),
    former_names: f('old names and vanished countries: historical countries and unrecognised states with 30+ Wikipedias; "Ming dynasty" also answers to "Ming"',
      (h, G) => G.also(h.things('formercountries'), G.RE.dynasty)),
    nationalities: f('nationalities: the English demonyms of every country, minus the few entries that only repeat the country name',
      (h, G) => h.things('demonyms', r => { const d = h.norm(r.label), c = h.norm(r.cl); return d !== c && !c.startsWith(d + ' ') && !/ (and|islands?) /.test(' ' + d + ' '); })),
    state_nicknames: f('US state nicknames from Wikidata (P1449); norm() drops a leading "the", so "The Gopher State" is "Gopher State"',
      (h, G) => h.things('statenicks', r => r.label.length <= 34)),
    city_nicknames: f('nicknames of cities with 60+ Wikipedias; not initials (ATL, NOLA), numbers or the city name itself',
      (h, G) => h.things('citynicks', G.nick)),
    // ---------------------------------------------------------------- towns and cities
    // GeoNames as before with lower population floors, plus Wikidata's English names (cities with 30+ Wikipedias,
    // towns with 45+, municipalities with 60+). Floors under 5,000 only bite once build.js reads cities1000.txt
    // (the geonames1000 job) in place of cities5000.txt; with cities5000 they simply mean "every row".
    cities: f('big cities anywhere: GeoNames 150,000+ (was 500,000+) and Wikidata cities of 150,000+ or with 120+ Wikipedias',
      (h, G) => G.town(r => r.pop >= 150000).concat(G.wd(r => +r.pop >= 150000 || +r.sl >= 120))),
    allcities: f('any city, for the letter prompts (this list had no feed): GeoNames 50,000+ (15,000+ in the US and UK) and Wikidata cities of 15,000+ or with 50+ Wikipedias',
      (h, G) => G.town(r => r.pop >= 50000 || ((r.cc === 'US' || r.cc === 'GB') && r.pop >= 15000)).concat(G.wd(r => +r.pop >= 15000 || +r.sl >= 50))),
    uscities: f('US cities and towns: GeoNames 1,000+ (was 25,000+) and every US city or town in the Wikidata rows',
      (h, G) => G.town(r => r.cc === 'US' && r.pop >= 1000).concat(G.wdIn(['US']))),
    ukcities: f('UK towns and cities: GeoNames 1,000+ (was 10,000+) and Wikidata', (h, G) => G.town(r => r.cc === 'GB' && r.pop >= 1000).concat(G.wdIn(['GB']))),
    eucities: f('cities in Europe: GeoNames 20,000+ (was 50,000+) and Wikidata 15,000+ or with 60+ Wikipedias', (h, G) => G.town(r => h.ISO_CONT[r.cc] === 'EU' && r.pop >= 20000).concat(G.wdCont('EU', 15000))),
    asiacities: f('cities in Asia: GeoNames 100,000+ (was 200,000+) and Wikidata 100,000+ or with 60+ Wikipedias', (h, G) => G.town(r => h.ISO_CONT[r.cc] === 'AS' && r.pop >= 100000).concat(G.wdCont('AS', 100000))),
    '~19': f('Italy: GeoNames 3,000+ (was 10,000+) and Wikidata', (h, G) => G.town(r => r.cc === 'IT' && r.pop >= 3000).concat(G.wdIn(['IT']))),
    aussie: f('Australia: GeoNames 2,000+ (was 5,000+) and Wikidata', (h, G) => G.town(r => r.cc === 'AU' && r.pop >= 2000).concat(G.wdIn(['AU']))),
    '~21': f('Canada: GeoNames 2,000+ (was 5,000+) and Wikidata', (h, G) => G.town(r => r.cc === 'CA' && r.pop >= 2000).concat(G.wdIn(['CA']))),
    cities_india: f('India: GeoNames 30,000+ (was 50,000+) and Wikidata', (h, G) => G.town(r => r.cc === 'IN' && r.pop >= 30000).concat(G.wdIn(['IN'], 30000))),
    cities_china: f('China: GeoNames 100,000+ and Wikidata', (h, G) => G.town(r => r.cc === 'CN' && r.pop >= 100000).concat(G.wdIn(['CN'], 100000))),
    cities_japan: f('Japan: GeoNames 20,000+ and Wikidata', (h, G) => G.town(r => r.cc === 'JP' && r.pop >= 20000).concat(G.wdIn(['JP']))),
    cities_seasia: f('Southeast Asia: GeoNames 30,000+ (was 50,000+) and Wikidata', (h, G) => G.town(r => G.SEASIA.includes(r.cc) && r.pop >= 30000).concat(G.wdIn(G.SEASIA, 30000))),
    cities_mideast: f('Middle East: GeoNames 30,000+ (was 50,000+) and Wikidata', (h, G) => G.town(r => G.MIDEAST.includes(r.cc) && r.pop >= 30000).concat(G.wdIn(G.MIDEAST, 30000))),
    cities_germany: f('Germany: GeoNames 3,000+ (was 10,000+) and Wikidata', (h, G) => G.town(r => r.cc === 'DE' && r.pop >= 3000).concat(G.wdIn(['DE']))),
    cities_france: f('France: GeoNames 3,000+ (was 10,000+) and Wikidata', (h, G) => G.town(r => r.cc === 'FR' && r.pop >= 3000).concat(G.wdIn(['FR']))),
    cities_spain: f('Spain: GeoNames 3,000+ (was 10,000+) and Wikidata', (h, G) => G.town(r => r.cc === 'ES' && r.pop >= 3000).concat(G.wdIn(['ES']))),
    cities_nordic: f('Nordic countries: GeoNames 2,000+ (was 5,000+) and Wikidata', (h, G) => G.town(r => ['SE', 'FI', 'NO', 'DK', 'IS'].includes(r.cc) && r.pop >= 2000).concat(G.wdIn(['SE', 'FI', 'NO', 'DK', 'IS', 'FO', 'GL']))),
    cities_benelux: f('Benelux: GeoNames 2,000+ (was 5,000+) and Wikidata', (h, G) => G.town(r => ['NL', 'BE', 'LU'].includes(r.cc) && r.pop >= 2000).concat(G.wdIn(['NL', 'BE', 'LU']))),
    cities_alpine: f('Switzerland and Austria: GeoNames 1,000+ (was 5,000+) and Wikidata', (h, G) => G.town(r => ['CH', 'AT'].includes(r.cc) && r.pop >= 1000).concat(G.wdIn(['CH', 'AT', 'LI']))),
    cities_easteurope: f('Eastern Europe: GeoNames 10,000+ (was 20,000+) and Wikidata', (h, G) => G.town(r => G.EASTEU.includes(r.cc) && r.pop >= 10000).concat(G.wdIn(G.EASTEU, 10000))),
    cities_africa: f('Africa: GeoNames 30,000+ (was 50,000+) and Wikidata', (h, G) => G.town(r => h.ISO_CONT[r.cc] === 'AF' && r.pop >= 30000).concat(G.wdCont('AF', 30000))),
    cities_southamerica: f('South America: GeoNames 30,000+ (was 50,000+) and Wikidata', (h, G) => G.town(r => h.ISO_CONT[r.cc] === 'SA' && r.pop >= 30000).concat(G.wdCont('SA', 30000))),
    cities_brazil: f('Brazil: GeoNames 20,000+ (was 30,000+) and Wikidata', (h, G) => G.town(r => r.cc === 'BR' && r.pop >= 20000).concat(G.wdIn(['BR'], 20000))),
    cities_mexico: f('Mexico: GeoNames 10,000+ (was 20,000+) and Wikidata', (h, G) => G.town(r => r.cc === 'MX' && r.pop >= 10000).concat(G.wdIn(['MX'], 10000))),
    cities_russia: f('Russia: GeoNames 15,000+ (was 30,000+) and Wikidata', (h, G) => G.town(r => r.cc === 'RU' && r.pop >= 15000).concat(G.wdIn(['RU'], 15000))),
    cities_nz: f('New Zealand: GeoNames 1,000+ (was 5,000+) and Wikidata', (h, G) => G.town(r => r.cc === 'NZ' && r.pop >= 1000).concat(G.wdIn(['NZ']))),
    // (cities_ireland keeps its feed in build.js: Northern Ireland is told apart there by GeoNames region)
    // ---------------------------------------------------------------- rivers, mountains, lakes, islands, seas
    rivers: f('rivers: Abyssal, then every river with 7+ Wikipedias (was 14+), main stems, tributaries and the rivers classed as streams included; each also answers to its bare name',
      (h, G) => G.also(h.ab('a river').concat(G.rivers()), G.RE.river)),
    mountains: f('mountains: Abyssal, mountains and summits with 7+ Wikipedias (was 14+), and the volcanoes; "Mount Wilson" also answers to "Wilson"',
      (h, G) => G.also(h.ab('a mountain or volcano').concat(G.all(G.MOUNTAINS), G.all(G.VOLCANOES)), G.RE.mount)),
    ranges: f('mountain ranges with 6+ Wikipedias (was 10+); "Vindhya Range" also answers to "Vindhya", "Sayan Mountains" to "Sayan"',
      (h, G) => G.also(h.things('ranges'), G.RE.range)),
    volcanoes: f('volcanoes: the volcano classes at 3+ Wikipedias (was 6+) and everything with a Global Volcanism Program number; "Mount Katmai" also answers to "Katmai"',
      (h, G) => G.also(G.all(G.VOLCANOES), G.RE.volcano)),
    lakes: f('lakes of every kind (salt lakes, reservoirs, tarns) with 6+ Wikipedias (was 18+, plain "lake" only); "Cayuga Lake" also answers to "Cayuga"',
      (h, G) => G.also(G.all(G.LAKES), G.RE.lake)),
    islands: f('islands: Abyssal, then islands, atolls, islets and island groups with 6+ Wikipedias (was 18+); "Kodiak Island" also answers to "Kodiak", "Isle of Skye" to "Skye"',
      (h, G) => G.also(h.ab('an island').concat(G.all(G.ISLANDS)), G.RE.island)),
    '~32': f('islands in the Mediterranean (this prompt had no feed): the island rows whose coordinate is in the Mediterranean box and that are not river or lake islands',
      (h, G) => G.also(G.all(G.ISLANDS, G.mediterranean), G.RE.island)),
    deserts: f('deserts and ergs with 2+ Wikipedias (was 5+); "Danakil Desert" also answers to "Danakil"',
      (h, G) => G.also(h.things('deserts'), G.RE.desert)),
    oceans: f('oceans and seas: seas of every kind at 5+ Wikipedias (was 15+), and gulfs, bays, straits, channels and sounds at 12+ (was 15+), minus the few rows that are a park, a canal or a village',
      (h, G) => h.things('seas', G.water).concat(h.things('gulfs', G.water))),
    nationalparks: f('national parks of every country with 5+ Wikipedias (was 15+); "Yoho National Park" also answers to "Yoho"',
      (h, G) => G.also(h.things('nationalparks'), G.RE.park)),
    // ---------------------------------------------------------------- languages, money, landmarks
    languages: f('languages: Abyssal, then languages with 8+ Wikipedias (was 25+), with dead, ancient, constructed, sign and creole languages',
      (h, G) => G.also(h.ab('a language').concat(G.all(G.LANGS)), G.RE.language, true)),
    currencies: f('currencies: Abyssal, currencies with 3+ Wikipedias (was 10+), and the best-known cryptocurrencies',
      (h, G) => h.ab('a currency').concat(h.things('currencies', G.money), h.things('cryptocurrencies', r => r.label !== 'Binance'))),
    landmarks: f('famous landmarks (this list had no feed): towers, statues, palaces, castles, temples, squares, waterfalls and the like by class and fame, heritage-listed sites with 40+ Wikipedias, US National Historic Landmarks, bridges with 35+, and the most famous mountains, volcanoes, lakes and national parks',
      (h, G) => G.landmarks()),
    ab_bridges: f('bridges: Abyssal, then bridges of every kind with 8+ Wikipedias (was 25+)', (h, G) => h.ab('a famous bridge').concat(h.things('bridges'))),
    ab_manhattan: f('Manhattan neighbourhoods: Abyssal, then Wikidata neighbourhoods in Manhattan with 7+ Wikipedias (below that the class is housing estates and historic districts), minus the avenues and circles filed with them',
      (h, G) => h.ab('a Manhattan neighborhood').concat(h.things('nyc_hoods', r => !/(Avenue|Circle|Houses)$/.test(r.label)))),
    ab_nycmuseums: f('museums in New York City: Abyssal, then every museum in the five boroughs with 3+ Wikipedias',
      (h, G) => h.ab('an NYC museum').concat(h.things('nyc_museums'))),
    ab_nycparks: f('parks in New York City: Abyssal, then parks, urban parks and botanical gardens in the five boroughs with 3+ Wikipedias, minus the few rows that are a stadium, a playground or an airfield',
      (h, G) => h.ab('an NYC park').concat(h.things('nyc_parks', r => !/(Stadium|Playground|Boat Basin|Field|Parkway|Island|Community Park)$/.test(r.label)))),
    beach_spots: f('beach holidays: seaside resorts with 35+ Wikipedias (the hand list keeps the countries and coasts)', (h, G) => h.things('resorts')),
    // ---------------------------------------------------------------- names with something in them
    named_person: f('places named after a real person: cities, counties, islands, seas, mountains, airports and the like that Wikidata says are named after (P138) a human, at 40+ Wikipedias; the main name only, because the other spellings are often the name the place had before',
      (h, G) => h.things('named_after_person', G.place, { maxAlts: 1 })),
    saint_places: f('places named after a saint: towns of 20,000+ whose name starts with Saint, St, San, Santa, Santo, São, Sankt or Sint, outside East and South Asia and minus the Holy Cross, Holy Faith and Holy Saviour',
      (h, G) => G.only(G.town(r => r.pop >= 20000 && G.SAINT.test(r.label) && !G.NOT_SAINT.test(r.label) && !G.NO_SAINTS.includes(r.cc)), G.SAINT)),
    new_places: f('places with "New" in the name: towns of 15,000+, and well-known rivers, islands, bays, countries and territories, whose name has the word New',
      (h, G) => G.only(G.town(r => r.pop >= 15000 && G.NEW.test(r.label)), G.NEW).concat(G.named(G.NEW, 15))),
    colour_places: f('places with a colour in the name: well-known rivers, seas, mountains, ranges and the like whose name has a colour word, and towns of 10,000+ in English-speaking countries that have one',
      (h, G) => G.named(G.COLOUR, 15).concat(G.only(G.town(r => r.pop >= 10000 && G.ENGLISH.includes(r.cc) && G.COLOUR.test(r.label)), G.COLOUR))),
    animal_places: f('places with an animal in the name: the same two sources, with an animal word',
      (h, G) => G.named(G.ANIMAL, 15).concat(G.only(G.town(r => r.pop >= 10000 && G.ENGLISH.includes(r.cc) && G.ANIMAL.test(r.label)), G.ANIMAL))),
    // ---------------------------------------------------------------- feeds for one prompt each (promptFeeds below)
    // Ten geo prompts filter a big list with a hand-written pattern of names, so nothing new could ever count
    // there ("Name a river in the United States" took 28 rivers). prompts.js stays as it is; build.js merges each of
    // these feeds into the prompt's list and lets its answers count for that prompt (PROMPT_FEEDS in build.js):
    rivers_us: f('rivers in the United States (prompt 23)', (h, G) => G.also(G.rivers(G.inUS), G.RE.river)),
    rivers_europe: f('rivers in Europe (prompt 24): every country of the river counts, Russia, Turkey and Kazakhstan left to the hand list', (h, G) => G.also(G.rivers(G.inEurope), G.RE.river)),
    islands_caribbean: f('islands in the Caribbean (prompt 31), by coordinate', (h, G) => G.also(G.all(G.ISLANDS, G.caribbean), G.RE.island)),
    languages_europe: f('languages spoken in Europe (prompt 35): a country of the language, other than France alone, is in Europe', (h, G) => G.also(G.all(G.LANGS, G.langEurope), G.RE.language, true)),
    languages_asia: f('languages spoken in Asia (prompt 36)', (h, G) => G.also(G.all(G.LANGS, G.inAsia), G.RE.language, true)),
    landmarks_europe: f('landmarks in Europe (prompt 39), Moscow and Istanbul included by coordinate', (h, G) => G.landmarks(G.inEuropeAt)),
    landmarks_us: f('landmarks in the United States (prompt 40)', (h, G) => G.landmarks(G.inUS)),
    capitals_europe: f('capital cities in Europe (prompt 8); Ankara and Astana are in Asia', (h, G) => h.things('capitals_wd', r => !/ District$/.test(r.label) && G.qids(r.ofs).some(c => h.has(h.COUNTRY_CONT[c], 'Q46') && c !== 'Q43' && c !== 'Q232'))),
    capitals_asia: f('capital cities in Asia (prompt 9); Moscow is in Europe', (h, G) => h.things('capitals_wd', r => !/ District$/.test(r.label) && G.qids(r.ofs).some(c => h.has(h.COUNTRY_CONT[c], 'Q48') && c !== 'Q159'))),
    capitals_africa: f('capital cities in Africa (prompt 10)', (h, G) => h.things('capitals_wd', r => !/ District$/.test(r.label) && G.qids(r.ofs).some(c => h.has(h.COUNTRY_CONT[c], 'Q15')))),
  };
  // prompt index in prompts.js -> the feed whose answers count for that prompt whatever its filter says
  const promptFeeds = { 8: 'capitals_europe', 9: 'capitals_asia', 10: 'capitals_africa', 23: 'rivers_us', 24: 'rivers_europe',
    31: 'islands_caribbean', 35: 'languages_europe', 36: 'languages_asia', 39: 'landmarks_europe', 40: 'landmarks_us' };
  return { jobs, feeds, promptFeeds };
};
