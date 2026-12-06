/*
 * Animals, food and science: the Wikidata jobs fetch.js downloads for those lists, and how build.js turns the rows
 * into answers. sources.js loads this file (see the end of it); FEEDS_FORMAT in build.js's header says what a feed is.
 *
 * Every class id below was looked at first (30 or more sample rows). Three rules came out of that:
 *   - a class "tree" on Wikidata is only as good as its loosest branch (pasta holds dumplings, bread holds doughnuts,
 *     soft drink holds yogurt), so most lists ask for the direct members only (`things(..., 'both')`), as before,
 *     with a lower sitelink cut-off; the deep form (`kinds`) is used where the samples were clean;
 *   - kinds only ('sub') where the instances are single things, not kinds (named meteorites, famous diamonds, one
 *     telescope);
 *   - nothing that needs the school-safe scan to be usable: no alcohol classes, medicines and drugs are left out of
 *     the chemicals, and the illnesses leave out sexually transmitted infections and substance use disorders.
 * Wild animals and plants come from the taxa download (fetch.js `taxa`); the ids in TX were each checked against the
 * parent chains in cache/taxa.json (build.js's own T table has several wrong ids: see the notes with this change).
 */
'use strict';
module.exports = (h) => {
  const NAMES = `?item rdfs:label ?label . FILTER(lang(?label)="en")
  OPTIONAL { ?item skos:altLabel ?alt . FILTER(lang(?alt)="en") }
  OPTIONAL { ?en schema:about ?item; schema:isPartOf <https://en.wikipedia.org/> }`;
  const PATH = { sub: 'wdt:P279+', inst: 'wdt:P31/wdt:P279*', both: '(wdt:P31|wdt:P279)/wdt:P279*' };
  // kinds: everything below the classes, any number of steps down. how: 'sub' kinds only, 'inst' instances of the
  // class or of a kind of it, 'both'. The members are collected first in a named subquery (one constant path per
  // class), which is the only form of this query the public endpoint finishes; `not` leaves out the members of
  // other (small) classes the same way; `extra` and `vars` add patterns and columns; `below` is the sitelink count
  // the job stops under (to split a slow one in two).
  function kinds(id, classes, min, how, o) {
    o = o || {};
    const tree = classes.map(c => `{ ?item ${PATH[how || 'both']} wd:${c} }`).join(' UNION ');
    const not = o.not ? `WITH { SELECT DISTINCT ?item WHERE { ${o.not.map(c => `{ ?item (wdt:P31|wdt:P279)/wdt:P279* wd:${c} }`).join(' UNION ')} } } AS %not` : '';
    return { id, q: `SELECT ${h.HEAD} ${o.vars || ''} WITH { SELECT DISTINCT ?item WHERE { ${tree} } } AS %items ${not}
WHERE { INCLUDE %items . ${not ? 'MINUS { INCLUDE %not }' : ''} ?item wikibase:sitelinks ?sl . FILTER(?sl >= ${min}${o.below ? ' && ?sl < ' + o.below : ''}) ${o.extra || ''}
  ${NAMES} FILTER(!CONTAINS(?label, ":")) } GROUP BY ?item ?sl ?label ?en` }; // no "Cookbook:Potato Curry" (a Wikibooks page)
  }
  // Chemicals are "type of chemical entity" (Q113145171, 1.3 million of them), too many to start from, so this one
  // starts from the sitelink count. Left out: anything with a medicine code (ATC), a legal status as a medicine or a
  // condition it treats, and anything whose role or use is a drug, a hallucinogen, an explosive or a chemical weapon.
  const chemicals = (id, lo, hi) => ({ id, q: `SELECT ${h.HEAD} WHERE { ?item wikibase:sitelinks ?sl . hint:Prior hint:rangeSafe true . FILTER(?sl >= ${lo}${hi ? ' && ?sl < ' + hi : ''})
  ?item wdt:P31 wd:Q113145171 .
  FILTER NOT EXISTS { ?item wdt:P267 ?atc } FILTER NOT EXISTS { ?item wdt:P3493 ?legal } FILTER NOT EXISTS { ?item wdt:P2175 ?treats }
  FILTER NOT EXISTS { ?item wdt:P2868|wdt:P366|wdt:P279 ?role . VALUES ?role { wd:Q8386 wd:Q12140 wd:Q194270 wd:Q310491 wd:Q12830468 wd:Q12870 wd:Q21973549 wd:Q2612896 wd:Q662959 } }
  ${NAMES} } GROUP BY ?item ?sl ?label ?en` });
  const NOT_A_DRINK_KIND = 'FILTER NOT EXISTS { ?item (wdt:P31|wdt:P279)/wdt:P279* wd:Q154 } FILTER NOT EXISTS { ?item wdt:P31/wdt:P279* wd:Q431289 } FILTER NOT EXISTS { ?item wdt:P31/wdt:P279* wd:Q4830453 } FILTER NOT EXISTS { ?item wdt:P31/wdt:P279* wd:Q4886 }'; // alcoholic drinks, brands, companies, cultivars
  const HUMAN = '?item wdt:P1402 ?fma .'; // has a Foundational Model of Anatomy id: human anatomy, not a fossil or a fish bone

  const jobs = [
    // ------------------------------------------------------------ animals (wild ones: the `taxa` job in fetch.js)
    h.things('dogs', ['Q39367'], 1),                                    // dog breed; was 3
    h.things('cats', ['Q43577'], 1),                                    // cat breed; was 3
    // taxa that are endemic to Australia or to a place in one of its states (P183); `taxon`, not `item`, so that
    // the safety scan does not fetch 4,500 descriptions of beetles
    { id: 'au_endemic', q: 'SELECT DISTINCT ?taxon WHERE { { ?taxon wdt:P183 wd:Q408 } UNION { ?taxon wdt:P183 ?p . ?p wdt:P131* ?st . ?st wdt:P31 wd:Q5852411 } ?taxon wdt:P225 ?tn . }' },
    // ------------------------------------------------------------ food
    kinds('cheeses', ['Q10943'], 2),                                    // cheese, any depth; was direct, 3
    h.things('breads', ['Q7802'], 2, 'both'),                           // was 4 (deep would bring doughnuts and pancakes)
    h.things('pasta', ['Q178'], 1, 'both'),                             // was 3 (deep would bring dumplings and samosas)
    // dessert, cake, cookie, biscuit, pastry, pie. Was 4, with four ids that are not food at all (Q189175 aether,
    // Q1189163 a video game, Q815290 and Q1076846 mountains)
    h.things('desserts', ['Q182940', 'Q13276', 'Q13266', 'Q13270', 'Q477248', 'Q13360264'], 2, 'both'),
    kinds('soups', ['Q41415'], 2),                                      // was direct, 4
    kinds('sauces', ['Q178359'], 2),                                    // sauce, any depth; was 4 with condiment
    h.things('condiments', ['Q2596997'], 4, 'both'),                    // direct only: deeper is every spice and sugar
    h.things('sandwiches', ['Q28803'], 2, 'both'),                      // was 4
    h.things('salads', ['Q9266'], 2, 'both'),                           // was 4
    // dishes of any depth that say where they are from or which cuisine they belong to; was instances only, 8.
    // In three jobs (14+ Wikipedias, 6 to 13, 3 to 5), because as one it took 28 to 47 s of the endpoint's 60.
    // Some "dishes" are alcoholic drinks (rompope, of Mexico). Leaving them out inside the query takes it past the
    // limit, so their ids are a job of their own (`alcoholic`, 2 s) and the feeds below drop them.
    { id: 'alcoholic', q: 'SELECT DISTINCT ?drink WHERE { ?drink (wdt:P31|wdt:P279)/wdt:P279* wd:Q154 . ?drink wikibase:sitelinks ?sl . FILTER(?sl >= 1) }' },
    ...[['dishes', 14, 0], ['dishes6', 6, 14], ['dishes3', 3, 6]].map(([id, min, below]) => kinds(id, ['Q746549'], min, 'both', { below,
      extra: 'OPTIONAL { ?item wdt:P495 ?origin } OPTIONAL { ?item wdt:P2012 ?cuisine } FILTER(BOUND(?origin) || BOUND(?cuisine))',
      vars: '(GROUP_CONCAT(DISTINCT ?origin; separator="|") AS ?origins) (GROUP_CONCAT(DISTINCT ?cuisine; separator="|") AS ?cuisines)' })),
    // candy, chocolate bar, candy bar; was 4 with Q1056344, Q131419 (sausage) and Q2914, none of them sweets
    kinds('candy', ['Q185583', 'Q1361086', 'Q11312555'], 2),
    kinds('cereal', ['Q768267'], 1),                                    // breakfast cereal; Q2012755 gave no rows
    // fast food restaurant chain; was 8 with Q1751429 (single restaurants), Q18534 (a metaphor) and Q5307737 (a bar)
    h.things('fastfood', ['Q18509232'], 2),
    h.things('softdrinks', ['Q147538'], 3, 'both'),                     // soft drink; was 5 with two wrong ids
    kinds('stews', ['Q2920963', 'Q164606', 'Q6501890'], 2),             // stew, curry, casserole (new)
    h.things('dips', ['Q2046560'], 2, 'both'),                          // dip (new)
    h.things('spreads', ['Q1472481'], 3, 'both'),                       // spread (new)
    kinds('dressings', ['Q1572278'], 1),                                // salad dressing (new)
    kinds('coffee', ['Q37756327'], 4, 'both', { extra: NOT_A_DRINK_KIND }), // coffee drink (new)
    kinds('teas', ['Q6097'], 3, 'both', { extra: NOT_A_DRINK_KIND }),   // tea (new)
    h.things('spices', ['Q42527'], 3, 'both'),                          // spice (new)
    // ------------------------------------------------------------ science
    h.things('minerals', ['Q12089225', 'Q429795'], 3),                  // mineral species, mineral variety; was 8
    kinds('rocktypes', ['Q8063'], 3, 'sub'),                            // kinds of rock; was direct, 8
    kinds('gems', ['Q83437'], 2, 'sub'),                                // kinds of gemstone; was direct, 4
    // illnesses of any depth; was direct, 45 (72 rows)
    kinds('diseases', ['Q12136'], 18, 'both', { not: ['Q12198', 'Q7632070'] }),
    // units of measurement that measure a quantity or convert to another unit, without the currencies; was 10
    kinds('units', ['Q47574'], 8, 'inst', { not: ['Q8142', 'Q1368'], extra: 'FILTER EXISTS { ?item wdt:P111|wdt:P2370|wdt:P2442 ?x }' }),
    // for two questions whose filter is a short closed list (promptFeeds at the end): every unit of length (220 rows
    // at 2+ Wikipedias: verst, li, parasang, cubit...), and every unit named after (P138) a person, without money,
    // cryptocurrencies and physical constants (new)
    kinds('units_length', ['Q1978718'], 2, 'inst'),
    kinds('units_eponym', ['Q47574'], 2, 'inst', { not: ['Q8142', 'Q1368', 'Q13479982', 'Q173227'], extra: '?item wdt:P138 ?who . ?who wdt:P31 wd:Q5 .' }),
    h.things('moons', ['Q2537', 'Q1086783', 'Q1632885'], 1, 'inst', 'OPTIONAL { ?item wdt:P397 ?parent }', '(SAMPLE(?parent) AS ?par)'), // was 3
    h.things('dwarfplanets', ['Q2199'], 1),                             // new
    h.things('spacecraft', ['Q26529', 'Q148578', 'Q40218', 'Q752783', 'Q41291', 'Q697175', 'Q2133344'], 4), // was 14
    h.things('proglangs', ['Q9143', 'Q21562092', 'Q12772052', 'Q28922885', 'Q899523'], 3), // was 8
    chemicals('compounds', 40),                                         // was Q11173 at 60, which gave no rows
    chemicals('compounds35', 35, 40),                                   // in bands: 30 to 39 in one query takes 55 s of the 60 allowed
    chemicals('compounds32', 32, 35),
    chemicals('compounds30', 30, 32),
    kinds('bones', ['Q265868'], 2, 'both', { extra: HUMAN }),           // was 5 with Q55788864 (a defect)
    kinds('muscles', ['Q7365'], 2, 'both', { extra: HUMAN }),           // was 5 with Q4936952 (any structure)
    kinds('cellparts', ['Q45948'], 5, 'sub'),                           // organelle (new)
    h.things('elements', ['Q11344'], 50),                               // for their other names (new)
    kinds('alloys', ['Q37756'], 4),                                     // new
    h.things('constellations', ['Q8928'], 10),                          // for their other names (new)
    h.things('spaceobjects', ['Q17444909'], 6),                         // astronomical object type (new)
    kinds('clouds', ['Q8074'], 3, 'sub'),                               // new
    h.things('biomes', ['Q101998'], 6, 'both'),                         // new
    h.things('geoperiods', ['Q392928', 'Q754897', 'Q630830'], 6),       // period, epoch, era (new)
    h.things('labgear', ['Q834028'], 4, 'both'),                        // laboratory equipment (new)
    h.things('measuring', ['Q2041172'], 5, 'both'),                     // measuring instrument (new)
    kinds('vitamins', ['Q34956'], 6),                                   // vitamin, any depth (new)
    kinds('medics', ['Q39631'], 5, 'sub'),                              // kinds of physician (new)
    h.things('sciences', ['Q2465832'], 15),                             // branch of science (new)
    kinds('polygons', ['Q37555'], 4, 'sub'),                            // new
    kinds('polyhedra', ['Q172937'], 6, 'sub'),                          // new
    // people (two steps in fetch.js): the same occupations, lower cut-offs
    h.people('astronauts', ['Q11631'], 2),                              // was 12
    h.people('sci_physicists', ['Q169470'], 22), h.people('sci_chemists', ['Q593644'], 22), // were 40
    // biologist alone is 248 people: with botanist, zoologist, naturalist, geneticist, biochemist, microbiologist,
    // physiologist, ecologist and geologist
    h.people('sci_biologists', ['Q864503', 'Q2374149', 'Q350979', 'Q18805', 'Q3126128', 'Q2919046', 'Q3779582', 'Q2055046', 'Q15839134', 'Q520549'], 30), // was biologist, 40
    h.people('sci_inventors', ['Q205375'], 25),                         // was 40
    h.people('sci_astronomers', ['Q11063'], 20), h.people('mathematicians', ['Q170790'], 22), // were 35
  ];

  // ---------------------------------------------------------------- taxon ids (each checked in cache/taxa.json)
  const TX = {
    ANIMALS: ['Q729'], BIRDS: ['Q5113'], REPTILES: ['Q10811'], AMPHIBIANS: ['Q10908'], INSECTS: ['Q1390'],
    DINOSAURS: ['Q430'], PTEROSAURS: ['Q179204'],
    SHARKS: ['Q7372'],                                  // Selachimorpha
    RAYS: ['Q6495741', 'Q25366201', 'Q6496983'],        // Batomorphi, Rhinopristiformes, Rajiformes
    CHIMAERAS: ['Q149104'], CETACEANS: ['Q160'], CEPHALOPODS: ['Q128257'], CNIDARIA: ['Q25441'], ECHINODERMS: ['Q44631'],
    PINNIPEDS: ['Q30263', 'Q25587', 'Q26700', 'Q2292156'], // Pinnipedia (only the group "seal" hangs off it), Phocidae, Otariidae, Odobenidae
    SIRENIA: ['Q25431'], SEATURTLES: ['Q219329'],
    OTHERSEA: ['Q102778', 'Q165118', 'Q220457', 'Q29498', 'Q733595', 'Q19430'], // comb jellies, tunicates, barnacles, krill, nudibranchs, horseshoe crabs
    RAYFINNED: ['Q127282'], CARTILAGINOUS: ['Q25371'],
    OTHERFISH: ['Q59166', 'Q1328838', 'Q150624', 'Q161095', 'Q152'], // coelacanths, the two lungfish orders, jawless fish, the group "fish" (salmon, perch)
    FELIDS: ['Q25265'], HOUSECAT: ['Q146', 'Q20980826', 'Q57818409', 'Q127960'], // the house cat, and Panthera, whose names are "big cats"
    CANIDS: ['Q25324'], PETDOG: ['Q144', 'Q26972265', 'Q20717272', 'Q149892', 'Q28266'], // the pet dog, and Canis and Canini ("dogs", "true dog")
    BEARS: ['Q11788'],
    SQUAMATES: ['Q122422', 'Q15879'],                   // Squamata, and Lacertilia for the few taxa that still hang off it
    SNAKES: ['Q25537662', 'Q16986904', 'Q2102'],        // Serpentes, Ophidia, the group "snake" (cobra, boa)
    TURTLES: ['Q223044'], ARACHNIDS: ['Q1358'], LEPIDOPTERA: ['Q28319'], BEETLES: ['Q22671'], CRUSTACEANS: ['Q25364'],
    MOLLUSCS: ['Q25326'], RODENTS: ['Q10850'], PRIMATES: ['Q7380'],
    // the marsupial orders hang straight off Mammalia on Wikidata, not off Marsupialia: Marsupialia, Diprotodontia,
    // Didelphimorphia, Dasyuromorphia, Peramelemorphia, Microbiotheria, Notoryctemorphia, Paucituberculata
    MARSUPIALS: ['Q25336', 'Q26332', 'Q6584653', 'Q213333', 'Q244587', 'Q14196619', 'Q9763859', 'Q13411128'],
    ARTIODACTYLS: ['Q25329'], PERISSODACTYLS: ['Q25374'],
    // penguins, ostriches, rheas, cassowaries and emus, kiwis, moas, elephant birds
    FLIGHTLESS: ['Q12198609', 'Q840849', 'Q1113470', 'Q19173', 'Q11085824', 'Q452969', 'Q3605955'],
    SHELLED: ['Q223044', 'Q25368', 'Q1188550', 'Q1242326'], // turtles, bivalves, nautiluses, armadillos
    TUSKED: ['Q26308', 'Q2292156', 'Q18510798'],        // elephants and mammoths, walruses, the narwhal's genus
    HORNED: ['Q25497', 'Q23390', 'Q34718', 'Q3581369'], // bovids, deer, rhinoceroses, the pronghorn's family
    WATERDEER: ['Q10770117'],                           // the one deer with no antlers (Q12949061 is a second, unnamed item for it)
    // trees: families that are all trees, then tree genera
    TREES: ['Q145977', 'Q101680', 'Q146037', 'Q156064', 'Q156311', 'Q216944', // beech/oak, pine, cypress, birch, elm, walnut families
      'Q14080', 'Q149461', 'Q157214', 'Q216113', 'Q157524', 'Q27355', 'Q429944', 'Q3065538', 'Q12981878', // palms, Ginkgo, Araucaria, Agathis, Podocarpus, Taxus, Torreya, Sciadopitys, Wollemia
      'Q42292', 'Q128887', 'Q36050', 'Q25356', 'Q45669', 'Q1439250', 'Q127849', 'Q163025', 'Q157017', 'Q59798', // Acer, Fraxinus, Salix, Populus, Eucalyptus, Corymbia, Tilia, Platanus, Magnolia, Ficus
      'Q44789', 'Q132557', 'Q117085', 'Q296910', 'Q190545', 'Q104819', 'Q434', 'Q157964', 'Q158752', 'Q472943', // Morus, Crataegus, Ilex, Olea, Prunus, Malus, Pyrus, Sorbus, Aesculus, Robinia
      'Q158072', 'Q183543', 'Q157236', 'Q964952', 'Q165258', 'Q157991', 'Q133418', 'Q9250007', 'Q81666', 'Q218274', // Catalpa, Liquidambar, Liriodendron, Nyssa, Diospyros, Adansonia, Swietenia, Tectona, Acacia, Nothofagus
      'Q27282', 'Q187454', 'Q248582', 'Q161250', 'Q160580', 'Q165173', 'Q311105', 'Q1949728', 'Q284019', 'Q134051', // Cinnamomum, Zelkova, Celtis, Gleditsia, Ailanthus, Paulownia, Jacaranda, Delonix, Ceiba, Khaya
      'Q1370281', 'Q339027', 'Q756005', 'Q29033', 'Q147184', 'Q430057', 'Q35987', 'Q161807', 'Q132039', 'Q2350189', // Dalbergia, Santalum, Casuarina, Cercis, Laburnum, Arbutus, Pistacia, Mangifera, Persea, Hevea
      'Q131532', 'Q21188', 'Q14566708', 'Q2899339', 'Q414264', 'Q12302824', 'Q137091', 'Q132703', 'Q664945', 'Q1340386', // Sassafras, Laurus, Tamarindus, Bertholletia, Cecropia, Ochroma, Maclura, Koelreuteria, Albizia, Erythrina
      'Q312284', 'Q5647550', 'Q16034822', 'Q1469349', 'Q132419', 'Q232722', 'Q162792', 'Q21698', 'Q2703639', 'Q1313015', // Tabebuia, Handroanthus, Spathodea, Terminalia, Shorea, Dipterocarpus, Cedrela, Azadirachta, Melia, Metrosideros
      'Q11815640', 'Q429179', 'Q2700326', 'Q2719926', 'Q15940594', 'Q388277', 'Q3366033', 'Q5406185', 'Q1539986', 'Q2697430'], // Styphnolobium, Gymnocladus, Cladrastis, Halesia, Oxydendrum, Stewartia, Parrotia, Eucommia, Phellodendron, Toona
    // flowers: the orchid family, then genera grown or known for their flowers
    FLOWERS: ['Q25308', 'Q34687', 'Q93201', 'Q29465', 'Q5194627', 'Q156901', 'Q130918', 'Q59882', 'Q26949', 'Q27583', // orchids, Rosa, Tulipa, Narcissus, Lilium, Iris, Dahlia, Chrysanthemum, Helianthus, Bellis
      'Q146095', 'Q158974', 'Q156099', 'Q147105', 'Q158758', 'Q157806', 'Q105415', 'Q158286', 'Q146130', 'Q147641', // Viola, Primula, Dianthus, Paeonia, Hyacinthus, Crocus, Galanthus, Anemone, Ranunculus, Aquilegia
      'Q160107', 'Q156533', 'Q171892', 'Q161103', 'Q158617', 'Q146118', 'Q157211', 'Q161066', 'Q157124', 'Q212815', // Delphinium, Digitalis, Lavandula, Petunia, Begonia, Pelargonium, Geranium, Fuchsia, Hibiscus, Camellia
      'Q189393', 'Q155997', 'Q82014', 'Q740887', 'Q205106', 'Q147552', 'Q147281', 'Q476937', 'Q517130', 'Q156811', // Rhododendron, Hydrangea, Jasminum, Gardenia, Zinnia, Tagetes, Calendula, Cosmos, Aster, Lupinus
      'Q157646', 'Q157069', 'Q147149', 'Q156207', 'Q157392', 'Q161577', 'Q757257', 'Q159541', 'Q161948', 'Q157634', // Antirrhinum, Campanula, Myosotis, Gladiolus, Freesia, Amaryllis, Hippeastrum, Agapanthus, Gypsophila, Clematis
      'Q261903', 'Q161185', 'Q146628', 'Q207427', 'Q147888', 'Q239835', 'Q147043', 'Q134911', 'Q159311', 'Q206998', // Wisteria, Passiflora, Nymphaea, Nelumbo, Strelitzia, Anthurium, Zantedeschia, Convallaria, Hyacinthoides, Erica
      'Q6983007', 'Q1642983', 'Q320510', 'Q732510', 'Q165290', 'Q161065', 'Q156414', 'Q21040', 'Q30024', 'Q141672', // Calluna, Echinacea, Rudbeckia, Gaillardia, Verbena, Nigella, Centaurea, Leucanthemum, Taraxacum, Impatiens
      'Q652016', 'Q917833', 'Q157905', 'Q156275', 'Q156996', 'Q218123', 'Q157449', 'Q672980', 'Q156047', 'Q27961', // Phlox, Alstroemeria, Kniphofia, Hemerocallis, Bougainvillea, Plumeria, Syringa, Forsythia, Lonicera, Matthiola
      'Q165206', 'Q158182', 'Q147772', 'Q147295', 'Q161926', 'Q1414316', 'Q147289', 'Q1483297', 'Q144682', 'Q227822', // Erysimum, Lobelia, Scabiosa, Cyclamen, Eschscholzia, Meconopsis, Helleborus, Leontopodium, Gentiana, Protea
      'Q158271', 'Q158323', 'Q159223', 'Q1096635', 'Q157411', 'Q161151', 'Q157238', 'Q157503', 'Q147764', 'Q161588', // Tropaeolum, Mirabilis, Celosia, Lantana, Colchicum, Muscari, Scilla, Fritillaria, Pulsatilla, Trollius
      'Q148547', 'Q809265', 'Q157658', 'Q1148371', 'Q147325', 'Q158399', 'Q942384', 'Q858999', 'Q132653', 'Q1580155', // Caltha, Penstemon, Oenothera, Alcea, Malva, Armeria, Osteospermum, Gazania, Ageratum, Liatris
      'Q146617', 'Q158670', 'Q161182', 'Q624242', 'Q157591', 'Q157511', 'Q157775', 'Q1057740', 'Q83175', 'Q1163100', // Achillea, Crocosmia, Canna, Heliconia, Consolida, Leucojum, Eranthis, Chionodoxa, Nerine, Clivia
      'Q1288804', 'Q143756', 'Q475629', 'Q133773', 'Q157935', 'Q158380', 'Q842030', 'Q158863', 'Q2738306', 'Q159402', // Calochortus, Erythronium, Trillium, Cypripedium, Aubrieta, Iberis, Lunaria, Lychnis, Nemophila, Clarkia
      'Q141632', 'Q159001', 'Q157857', 'Q10316172', 'Q157505', 'Q147534', 'Q220925', 'Q1050790', 'Q775229', 'Q496460', // Calibrachoa, Astilbe, Dicentra, Lamprocapnos, Hepatica, Adonis, Vinca, Catharanthus, Lagerstroemia, Callistemon
      'Q131258', 'Q1545761', 'Q1427635', 'Q157840', 'Q157860', 'Q107394', 'Q3195486', 'Q157616', 'Q158011', 'Q206127', // Banksia, Grevillea, Kalmia, Weigela, Deutzia, Philadelphus, Kerria, Chaenomeles, Buddleja, Cistus
      'Q1415570', 'Q157706', 'Q136941', 'Q1362995', 'Q1632842', 'Q2709984', 'Q12358274', 'Q2629596', 'Q157017'], // Lavatera, Althaea, Tithonia, Coreopsis, Helenium, Pericallis, Callistephus, Symphyotrichum, Magnolia
  };
  const all = (...lists) => [].concat(...lists);
  // kin: every named taxon or group below the ids, at any rank and any number of Wikipedias (the names were vetted
  // when they were fetched), but not the ids themselves ("bird" is not a kind of bird) nor those in `drop`.
  // Wikidata's common names that are plainly a mistake or mean something else to everybody: the items left out
  // (Homo erectus is listed only as "Caveman"; an unnamed sea cucumber only as "Cucumber") and single names taken
  // off an animal (a viper listed as "Geckos", the American woodcock as "potato", the pike as "wolf").
  const NOT_AN_ANSWER = ['Q101362', 'Q2490702'];
  const NOT_ITS_NAME = { Q2710677: /^geckos?$/i, Q694319: /^potato$/i, Q165278: /^wolf$/i, Q1856890: /^snakes?$/i }; // the last: one burrowing snake listed as "Snake"
  const kin = (f, under, opts, drop) => {
    const o = Object.assign({ ranks: 'all', minSl: 1 }, opts || {}), out = new Set(all(under, o.not || [], drop || [], NOT_AN_ANSWER));
    return f.taxa(under, o).filter(a => !out.has(a.q)).map(a => {
      const no = NOT_ITS_NAME[a.q]; if (!no) return a;
      const names = a.names.filter(n => !no.test(n));
      return names.length ? Object.assign({}, a, { names, title: a.title && names[0] === a.names[0] }) : null;
    }).filter(Boolean);
  };
  const NAMED_MOON = r => !/^S\/\d|^moon of|^satellite of|\d{4}/i.test(String(r.label || ''));
  // a row's label, other names and English Wikipedia title, for name tests
  const lab = r => [r.label, r.alts, String(r.en || '').replace(/^.*\/wiki\//, '').replace(/_/g, ' ')].map(x => String(x || '')).join(' | ');
  // chemicals: keep the names people use ("KCN", "ethyne"), not the systematic strings Wikidata lists as aliases
  const plainNames = list => list.map(a => Object.assign({}, a, { names: a.names.filter((n, i) => i === 0 || !/\d.*[,-]|[,()\[\]{}]|.{32,}/.test(n)) }));
  // the rows of a food job that are not alcoholic drinks (the ids of the `alcoholic` job: rompope, glogg, mirin)
  const sober = (f, id, keep) => { const al = new Set(f.rows('alcoholic').map(r => r.drink)); return f.things(id, r => !al.has(r.item) && (!keep || keep(r))); };
  const DISHES = ['dishes', 'dishes6', 'dishes3'];
  const dishes = (f, keep) => all(...DISHES.map(id => sober(f, id, keep)));
  const from = (f, r, countries) => String(r.origins || '').split('|').length <= 2 && countries.some(c => f.has(r.origins, c));
  const ASIA = ['Q148', 'Q17', 'Q884', 'Q869', 'Q881', 'Q668', 'Q252', 'Q928', 'Q833', 'Q865', 'Q843']; // China, Japan, South Korea, Thailand, Vietnam, India, Indonesia, Philippines, Malaysia, Taiwan, Pakistan
  // second guard on top of the query's own exclusions (and under build.js's blocklist): words no school list wants
  const ADULT = /sexual|porn|penis|penile|vagin|vulv|genital|erectil|ejacul|orgasm|sperm|menstr|menorrh|scrot|testic|prostat|nymphoman|fetish|cannabis|cocaine|heroin|opioid|opium|nicotine|tobacco|addict|overdose|suicid|alcohol|\b(sex|anal|rectal|anorectal|breast|puberty|sterility|infertility|impotence|libido|drunk|poisoning of|death of|murder)\b/i;
  const DRUG = /(amphetamine|psilo|mescalin|lyserg|cannab|cocaine|heroin|morphin|codeine|opium|opioid|fentanyl|ketamine|barbit|methadone|nicotine|ethanol|alcohol|mustard gas|sarin|tabun|soman|nitroglycer|trinitro|dynamite|gunpowder|napalm|explosive|\bVX\b|\bTNT\b|\bLSD\b|\bMDMA\b|\bDMT\b|\bTHC\b|\bGHB\b)/i;

  const feeds = {
    // ------------------------------------------------------------------------------------------- animals
    // every named animal, at any rank ("ant", "shark", "tardigrade") and the common-name groups ("whale", "wasp")
    animals: f => kin(f, TX.ANIMALS),
    allanimals: f => kin(f, TX.ANIMALS),
    birds: f => f.ab('a bird').concat(kin(f, TX.BIRDS)),
    // the orders in which every bird is flightless: penguins, ostriches, rheas, cassowaries and emus, kiwis, moas
    flightless: f => kin(f, TX.FLIGHTLESS),
    // sharks, rays, chimaeras, whales, squid and octopuses, jellyfish and corals, starfish and urchins, seals, sea
    // cows, sea turtles, comb jellies, sea squirts, barnacles, krill, sea slugs, horseshoe crabs
    sea: f => f.ab('a sea creature').concat(kin(f, all(TX.SHARKS, TX.RAYS, TX.CHIMAERAS, TX.CETACEANS, TX.CEPHALOPODS, TX.CNIDARIA, TX.ECHINODERMS, TX.PINNIPEDS, TX.SIRENIA, TX.SEATURTLES, TX.OTHERSEA))),
    '~68': f => kin(f, TX.SHARKS),                                                // a kind of shark
    '~69': f => kin(f, TX.CETACEANS, null, ['Q1865281']),                         // a kind of whale: not "whale" itself
    // ray-finned and cartilaginous fish, coelacanths, lungfish, lampreys and hagfish, and the fish groups ("salmon")
    fish: f => kin(f, all(TX.RAYFINNED, TX.CARTILAGINOUS, TX.OTHERFISH)),
    reptiles: f => kin(f, TX.REPTILES, { not: all(TX.BIRDS, TX.DINOSAURS) }),     // birds and dinosaurs sit below Reptilia
    amphibians: f => kin(f, TX.AMPHIBIANS),
    insects: f => kin(f, TX.INSECTS),
    bigcats: f => kin(f, TX.FELIDS, null, TX.HOUSECAT),                           // the cat family without the house cat
    // dinosaurs and pterosaurs under their scientific names (the fossil genera), without the birds
    dinos: f => f.ab('a dinosaur').concat(kin(f, all(TX.DINOSAURS, TX.PTEROSAURS), { not: TX.BIRDS, latin: true })),
    lizards: f => kin(f, TX.SQUAMATES, { not: TX.SNAKES }),                       // scaled reptiles that are not snakes
    snakes: f => kin(f, TX.SNAKES),
    turtles: f => kin(f, TX.TURTLES),
    spiders: f => kin(f, TX.ARACHNIDS),
    butterflies_moths: f => kin(f, TX.LEPIDOPTERA, null, ['Q11946202', 'Q1725788', 'Q56315380']), // not "butterfly" and "moth" themselves
    beetles: f => kin(f, TX.BEETLES),
    crustaceans: f => kin(f, TX.CRUSTACEANS),
    molluscs: f => kin(f, TX.MOLLUSCS),
    rodents: f => kin(f, TX.RODENTS),
    primates: f => kin(f, TX.PRIMATES),
    marsupials: f => kin(f, TX.MARSUPIALS),
    hoofed: f => kin(f, all(TX.ARTIODACTYLS, TX.PERISSODACTYLS), { not: TX.CETACEANS }), // whales sit below Artiodactyla
    wilddogs: f => kin(f, TX.CANIDS, null, TX.PETDOG),                            // the dog family without the pet dog
    bears: f => kin(f, TX.BEARS),
    sharks_rays: f => kin(f, all(TX.SHARKS, TX.RAYS)),
    cetaceans: f => kin(f, TX.CETACEANS),
    // the animals Wikidata lists as endemic to Australia (the au_endemic job), by their common names
    australia: f => { const au = new Set(f.rows('au_endemic').map(r => r.taxon)); return kin(f, TX.ANIMALS).filter(a => au.has(a.q)); },
    shells: f => kin(f, TX.SHELLED),                                              // turtles, bivalves, nautiluses, armadillos
    tusks: f => kin(f, TX.TUSKED),                                                // elephants and mammoths, walruses, narwhal
    horns: f => kin(f, TX.HORNED, { not: TX.WATERDEER }, ['Q12949061']),                         // bovids, deer, rhinoceroses, pronghorn
    // ------------------------------------------------------------------------------------------- plants
    trees: f => f.ab('a tree').concat(kin(f, TX.TREES)),                          // species of the tree families and genera in TX.TREES
    // species of the flower genera in TX.FLOWERS, without the ones known for something else (tea is a camellia,
    // passion fruit a passion flower, vanilla an orchid)
    flowers: f => kin(f, TX.FLOWERS).filter(a => !/(fruit|granadilla|artichoke|vanilla)$|^(tea|tea plant|tea shrub|mustard)$/i.test(a.names[0])),
    // ------------------------------------------------------------------------------------------- food
    // sauces of any depth, and the direct kinds of condiment without the ones that are an ingredient, not a condiment
    '~138': f => f.ab('a sauce').concat(f.things('sauces'), sober(f, 'condiments', r => !/^(chocolate|spice|cinnamon|chili pepper|sauce|condiment|herb|seasoning|food additive|sweetener|sugar|syrup|sugar syrup|honey|caper)$/i.test(r.label))),
    // dishes by country of origin or cuisine (Italy, Italian cuisine; Mexico, Mexican cuisine; eleven Asian
    // countries): the same tests as build.js, over the three dishes jobs, without the alcoholic drinks
    // (a dish Wikidata gives three or more countries of origin, pierogi or bread rolls, is from none in particular)
    italian: f => dishes(f, r => from(f, r, ['Q38']) || f.has(r.cuisines, 'Q192786')),
    mexican: f => dishes(f, r => from(f, r, ['Q96']) || f.has(r.cuisines, 'Q207965')),
    asianfood: f => dishes(f, r => from(f, r, ASIA)),
    desserts: f => sober(f, 'desserts'),                                          // as build.js, without kogel mogel
    drinks: f => sober(f, 'softdrinks'),                                          // as build.js, without malt beer
    stews: f => f.things('stews'),                                                // stews, curries and casseroles
    dips: f => f.things('dips').concat(f.things('spreads')),
    dressings: f => f.things('dressings'),
    // a kind of coffee drink: not the beans, the trade ("coffee in Japan") or the ones made with spirits
    // (nor the beans and where they grow: Kona, robusta, kopi luwak; nor a brand, nor "coffee" itself)
    '~139': f => f.things('coffee', r => !/^(coffee|caff[eè])$/i.test(r.label) && !/coffee in |beans?\b|specialty|weak coffee|death wish|boss coffee|single-origin|shade-grown|kopi luwak|black ivory|blue mountain|kona|maraba|java coffee|geisha|peaberry|robusta|arabica|monsooned|khawlani|sospeso|pharis|moretta|asi[aá]tico|irish|liqueur|cocktail|martini|whisk|brandy|rum\b/i.test(lab(r))),
    '~140': f => f.things('teas'),                                                // a kind of tea
    spices: f => f.ab('a spice or herb').concat(f.things('spices', r => !/^(spice|spice mix|soup vegetables|seasoning)$/i.test(r.label))),
    // ------------------------------------------------------------------------------------------- science
    elements: f => f.base().concat(f.things('elements', r => !/^(ununennium|unbinilium)$|^eka-/i.test(r.label))), // adds "wolfram", "quicksilver", "aluminum"; not element 119, which nobody has made
    constellations: f => f.base().concat(f.things('constellations')),             // adds their English names
    // moons with a name: not "S/2007 (60621) 1" or "moon of planetoid ..."
    moons: f => f.things('moons', NAMED_MOON),
    planets_moons: f => f.ab('a planet, dwarf planet, or moon in our solar system').concat(f.things('moons', NAMED_MOON), f.things('dwarfplanets')),
    space: f => f.things('spaceobjects'),                                         // kinds of astronomical object
    clouds: f => f.base().concat(f.things('clouds', r => !/pyroclastic|theatrical|ship tracks|san francisco/i.test(r.label))),
    biomes: f => f.things('biomes', r => !/microbiome|anthropogenic/i.test(r.label)),
    geoperiods: f => f.things('geoperiods'),                                      // geological periods, epochs and eras
    labgear: f => f.things('labgear'),
    measuring: f => f.things('measuring', r => !/^(instrumentation|virtual instrumentation|debt clock)$/i.test(r.label)),
    // vitamins and their natural forms, without the man-made ones sold as medicines
    nutrients: f => plainNames(f.things('vitamins', r => !/paricalcitol|tachysterol|sulbutiamine|benfotiamine|fursultiamine|acefurtiamine|allithiamine|prosultiamine|panthenol|folinic|levomefolic|menadiol|acetate|^provitamin$/i.test(r.label))),
    // kinds of doctor by their job titles: not ranks and posts ("town physician"), nor plant doctors
    medics: f => f.things('medics', r => /(ologist|iatrist|iatrician|surgeon|dentist|practitioner|physician|orthopedist|obstetrician|anesthetist|anaesthetist|optometrist|podiatrist|internist|examiner|veterinarian|allergist|periodontist|orthodontist|radiographer|pharmacist)$/i.test(r.label) && !/phyto|pterido|sexo|andro|writer|town|assistant|attending|chief|naval|court|general of/i.test(r.label)),
    // Wikidata's "branch of science" takes in shipbuilding and logical positivism: keep the ones named like a science
    sciences: f => f.base().concat(f.things('sciences', r => /(ology|ography|onomy|istry|metry|physics|botany|anatomy|ics|science|sciences)$/i.test(r.label) && !/^(history|philosophy) of|ethics|aesthetics|politic|poetics|logistics|athletics|orthography|bibliography|historiography|ideology|theology|mythology|astrology|numerology|scientology|technology|cryptozoology|ufology|parapsychology|phrenology|graphology/i.test(r.label))),
    shapes: f => f.base().concat(f.things('polygons'), f.things('polyhedra', r => !/tiling|tessellation|tiles|compound of|regular map/i.test(r.label))),
    solids: f => f.things('polyhedra', r => !/tiling|tessellation|tiles|compound of|regular map/i.test(r.label)),
    metals: f => f.base().concat(f.things('alloys')),
    cellparts: f => f.things('cellparts', r => !/chromosome \d|human [xy] chromosome/i.test(r.label)),
    // kinds of gemstone, without the cuts, the jewellery, the man-made and industrial ones and the word "gem" itself
    gems: f => f.things('gems', r => !/necklace|cabochon|birthstone|precious stone|semiprecious|sealstone|glass|memorial|synthetic|imitation|simulant|doublet|nano|isotopically|industrial|tumble|assembled|engraved|pig dragon|blood diamond|rough diamond|cardinal gem|golconda|lyngurium|cint[aā]ma[nṇ]i|^(gem|bi|brilliant|sardine|trapiche crystal)$/i.test(r.label)),
    diseases: f => f.things('diseases', r => !ADULT.test(lab(r))),
    compounds: f => plainNames([].concat(...['compounds', 'compounds35', 'compounds32', 'compounds30'].map(id => f.things(id, r => !DRUG.test(lab(r)))))),
    // as build.js, without the constants Wikidata also calls units ("1", the speed of light) and two that are not units
    units: f => f.ab('a unit of measurement').concat(f.things('units', r => !/^1$|speed of light|constant$|elementary charge|^passenger$|zakat/i.test(r.label))),
    ab_bodyparts: f => f.base().concat(f.things('bones'), f.things('muscles')),   // "an organ, bone or muscle": the human bones and muscles
    // ---- per-question feeds (promptFeeds below): each adds its answers to that one question, which a closed filter
    // would otherwise hold to the few names it lists (and adds them to the question's list, where they are right too)
    units_length: f => f.things('units_length', r => !/^(span \(unit\)|atomo)$/i.test(r.label)),
    units_eponym: f => f.things('units_eponym', r => !NOT_EPONYM_UNIT.test(r.label)),
    metals_pt: f => ELEMENTS.filter((n, i) => METAL_Z.some(([a, b]) => i + 1 >= a && i + 1 <= b)).map(n => f.entry(n, ELEMENT_ALT[n] || [], { hand: true })),
  };
  // "Name a unit named after a person": not pi, a constant, a statistic, an index, a coin or a wine-bottle size
  const NOT_EPONYM_UNIT = /^pi$|constant|bacon number|yule's q|craniofacial|dirichlet|cardano|trump|coinye|^ada$|jeroboam|salmanazar|nabuchodonosor|m[łl]ynarki|miurg|adamcova|wolf number|cronbach|bovis/i;
  // the 118 elements by atomic number, and the runs of atomic numbers that are metals (lithium and beryllium; sodium
  // to aluminium; potassium to gallium; rubidium to tin; caesium to polonium; francium to livermorium): everything
  // but the nonmetals, the noble gases, the halogens and the metalloids (boron, silicon, germanium, arsenic,
  // antimony, tellurium)
  const ELEMENTS = ('hydrogen helium lithium beryllium boron carbon nitrogen oxygen fluorine neon sodium magnesium aluminum silicon phosphorus sulfur chlorine argon ' +
    'potassium calcium scandium titanium vanadium chromium manganese iron cobalt nickel copper zinc gallium germanium arsenic selenium bromine krypton ' +
    'rubidium strontium yttrium zirconium niobium molybdenum technetium ruthenium rhodium palladium silver cadmium indium tin antimony tellurium iodine xenon ' +
    'cesium barium lanthanum cerium praseodymium neodymium promethium samarium europium gadolinium terbium dysprosium holmium erbium thulium ytterbium lutetium ' +
    'hafnium tantalum tungsten rhenium osmium iridium platinum gold mercury thallium lead bismuth polonium astatine radon ' +
    'francium radium actinium thorium protactinium uranium neptunium plutonium americium curium berkelium californium einsteinium fermium mendelevium nobelium lawrencium ' +
    'rutherfordium dubnium seaborgium bohrium hassium meitnerium darmstadtium roentgenium copernicium nihonium flerovium moscovium livermorium tennessine oganesson').split(' ');
  const METAL_Z = [[3, 4], [11, 13], [19, 31], [37, 50], [55, 84], [87, 116]];
  const ELEMENT_ALT = { aluminum: ['aluminium'], cesium: ['caesium'], tungsten: ['wolfram'], mercury: ['quicksilver'] };
  if (ELEMENTS.length !== 118) throw new Error('sources-nature.js: ELEMENTS has ' + ELEMENTS.length + ' names, not 118');
  // A7 (SPEC): 257 "Name a metal on the periodic table" (filter: 55 names), 461 "Name a unit named after a person"
  // (23), 462 "Name a unit for measuring length or distance" (22)
  const promptFeeds = { 257: 'metals_pt', 461: 'units_eponym', 462: 'units_length' };
  return { jobs, feeds, promptFeeds };
};
