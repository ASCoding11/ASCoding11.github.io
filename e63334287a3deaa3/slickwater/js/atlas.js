/*
 * What the big map knows and how it is drawn (RP.Atlas): coast, parks, houses, streets, subway, names, about 1,240 places, what every house is, and the search.
 *
 *   Atlas.load()            assets/map/map.json, once (asked for a few seconds after you start, or when the map opens); a promise
 *                           (with assets/map/more.json: the places only seen from close by, and who drew what and when)
 *   Atlas.near()            assets/map/houses.bin and lots.bin, once: every building's outline, address, use, year and floors (asked for when you zoom in or look up an address)
 *   Atlas.at(x, z)          what stands there: a known place, else the house { key, sort, name: its address, use, y: year, f: floors, house }, else null
 *   Atlas.facts(q)          '1884 · Henry J. Hardenbergh · Gothic Revival', or ''
 *                           (doors.bin comes with them: every house number and where its door is, about 45,000)
 *   Atlas.home(q)           the number of the house a place stands in (-1: none)     Atlas.address(q)   'W 72nd St' style address of it, or ''
 *   Atlas.draw(v)           the picture under the names. v: { c, X, Y, x0, z0, x1, z1, s: pixels a metre, w, h, k, U } (js/map.js makes it)
 *   Atlas.names(v, free, on)   the names and signs: free(rect) says whether there is room, on: what is picked. Fills Atlas.signs, what a finger can hit
 *   Atlas.find(text, x, z)   up to 12 answers, best first: { key, sort, name, line, x, z, street? } for streets, crossings, places, stops, parks, quarters
 *   Atlas.add({ key, sort, name, line, x, z, tier })   for others to put a place on it (a shop, say): name and line in English, js/es has the Spanish
 *   Atlas.island(x, z)      true on Manhattan and Roosevelt Island
 *
 * Made by tools/map/build.py and more.py. Words of the places are in map.json itself, in both languages, so that nothing of it loads with the title.
 */
(function () {
  'use strict';
  var M = RP.M, t = RP.t, A = RP.Atlas = { ready: false, signs: [], places: [], labels: [] }, D = null, R = RP.Roads, nice = RP.Gps.nice;
  var es = function () { return window.BackRoomLang && BackRoomLang.get() === 'es'; };
  var CLAY = { water: '#10222f', across: '#1e262d', land: '#2a333c', park: '#28483a', sport: '#325645', lake: '#1a4054', pier: '#39393a', house: ['#38434d', '#435059', '#51606a'], edge: '#222b33', road: '#5b6873', main: '#84919b', dim: '#3c4751' };
  A.CLAY = CLAY;
  // the colours of the lines, and whether the letter on them is dark
  var LINE = [['#d8433a'], ['#1f9a50'], ['#a95abf'], ['#3a78dc'], ['#ee7d2b', 1], ['#f0c33a', 1], ['#a06f3e'], ['#a6adb1', 1], ['#767f84'], ['#79bb48', 1]], OF = { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1, 6: 1, 7: 2, A: 3, C: 3, E: 3, B: 4, D: 4, F: 4, M: 4, N: 5, Q: 5, R: 5, W: 5, J: 6, Z: 6, L: 7, S: 8, G: 9 };
  var SORT = { t: ['tower', 'Tower'], c: ['church', 'Place of worship'], m: ['museum', 'Museum'], e: ['stage', 'Stage and show'], s: ['shop', 'Shop'], f: ['food', 'Food and drink'], g: ['bank', 'Public building'], h: ['home', 'Homes'], k: ['book', 'Library or school'], r: ['subway', 'Station'], l: ['bed', 'Hotel'], o: ['bank', 'Old building'], p: ['tree', 'Park or square'], w: ['tower', 'Offices'], x: ['pin', 'Place'], n: ['pin', 'Neighborhood'], a: ['way', 'Street'], b: ['way', 'Corner'], u: ['subway', 'Subway stop'], y: ['shut', 'Shut'], z: ['boat', 'Boat'], v: ['heli', 'Helicopter'] };
  A.icon = function (q) { return (SORT[q.sort] || SORT.x)[0]; }; A.what = function (q) { return t(q.use != null ? USE[q.use] || 'House' : (SORT[q.sort] || SORT.x)[1]); };
  // what the City says a house is (the order is that of tools/map/more.py), and the sign for it
  var USE = ['', 'One-family house', 'Two-family house', 'Walk-up apartments', 'Apartment house', 'Warehouse', 'Factory', 'Garage', 'Hotel', 'Health', 'Theater', 'Store', 'Lofts', 'Place of worship', 'Home for care', 'Offices', 'Culture and clubs', 'Park or playground', 'Homes over shops', 'Transport', 'City service', 'School', 'Government', 'Firehouse', 'Police', 'Library', 'Museum', 'Condominiums', 'Gas station'], AS = 'xhhhhoowlgesocgwmphrgkgggkmhs';
  A.USE = USE;

  // ------------------------------------------------------------------ reading it
  function ring(p, a) { var x = a[0], z = a[1], i; p.moveTo(x / 10, z / 10); for (i = 2; i < a.length; i += 2) { x += a[i]; z += a[i + 1]; p.lineTo(x / 10, z / 10); } }
  function shape(L) { var p = new Path2D(); L.forEach(function (q) { q.forEach(function (a) { ring(p, a); p.closePath(); }); }); return p; }
  // Places other parts of the game built after the map's own lists: key, sort, x, z, how soon it shows, name and line, and both in Spanish
  var OURS = [
    ['littleIsland', 'p', -996, 2566, 0, 'Little Island', 'A garden with hills, standing in the river on concrete tulips.', 'Little Island', 'Un jardín con colinas, de pie en el río sobre tulipanes de concreto.'],
    ['noodle', 'f', 1256, 4646, 1, 'Number Nine Noodle', 'Nine dollars a bowl. Auntie counts the change twice.', 'Fideos Número Nueve', 'Nueve dólares el tazón. La Tía cuenta el cambio dos veces.'],
    ['clockLoft', 'o', 894, 208, 2, 'The clock loft', 'Behind the big clock of Grand Central, where time runs backwards.', 'El desván del reloj', 'Detrás del gran reloj de Grand Central, donde el tiempo corre al revés.'],
    ['stacks', 'k', 457, 321, 2, 'The library stacks', 'Miles of shelves under the reading room. Whisper.', 'Los depósitos de la biblioteca', 'Kilómetros de estantes bajo la sala de lectura. En voz baja.'],
    ['brownstone', 'h', -363, -2075, 2, 'The brownstone', 'Four floors, one family and a cat with opinions.', 'La casa de piedra', 'Cuatro pisos, una familia y un gato con opiniones.'],
    ['parkflat', 'h', 597, -1474, 2, 'The apartment on the park', 'Quiet neighbors, a doorman and a parrot that talks too much.', 'El apartamento frente al parque', 'Vecinos callados, un portero y un loro que habla de más.'],
    ['stLukes', 'c', -339, -69, 2, 'St. Luke\u2019s Church', 'Brick and quiet, a few steps from the theaters.', 'Iglesia de San Lucas', 'Ladrillo y calma, a pocos pasos de los teatros.'],
    ['stBenedict', 'c', -435, -623, 2, 'St. Benedict the Moor', 'A parish church on 53rd Street.', 'San Benito el Moro', 'Una iglesia de barrio en la calle 53.'],
    ['stClements', 'c', -638, -113, 2, 'St. Clement\u2019s Church', 'A church with a stage inside.', 'Iglesia de San Clemente', 'Una iglesia con un escenario dentro.'],
    ['sacredHeart', 'c', -746, -516, 2, 'Sacred Heart of Jesus', 'Hell\u2019s Kitchen says its prayers here.', 'Sagrado Corazón de Jesús', 'Aquí reza Hell\u2019s Kitchen.'],
    ['operaHouse', 'e', -374, 823, 1, 'Manhattan Opera House', 'Built in 1906 to outsing the other one.', 'Manhattan Opera House', 'Construida en 1906 para cantar más fuerte que la otra.'],
    ['lastRow', 'e', -603, 130, 2, 'The Last Row', 'A small stage. There is only one row.', 'La Última Fila', 'Un escenario pequeño. Solo hay una fila.'],
    ['smallHouse', 'e', -611, 290, 2, 'Small House, Big Feelings', 'Bring a handkerchief.', 'Sala Chica, Emociones Grandes', 'Trae un pañuelo.'],
    ['theMethod', 'e', -665, 101, 2, 'The Method', 'Everybody in here is being a tree.', 'El Método', 'Aquí todos están haciendo de árbol.'],
    ['holdover', 'e', -748, 753, 2, 'The Holdover', 'The same play since anyone can remember.', 'La Prórroga', 'La misma obra desde que hay memoria.'],
    ['understudy', 'e', -891, -744, 2, 'The Understudy', 'Tonight, the other one plays.', 'El Suplente', 'Esta noche actúa el otro.'],
    ['theStub', 'e', -307, 132, 2, 'The Stub', 'Keep your ticket. They check.', 'El Talón', 'Guarda tu boleto. Lo revisan.'],
    ['hartley', 'o', -606, -104, 2, 'Hartley House', 'A neighborhood house: classes, music and soup.', 'Hartley House', 'Una casa del barrio: clases, música y sopa.'],
    ['strawberryFields', 'p', -186, -2155, 1, 'Strawberry Fields', 'A quiet slope with one word set in the path: Imagine.', 'Strawberry Fields', 'Una ladera tranquila con una palabra en el camino: Imagine.'],
    ['ramble', 'p', 117, -2567, 1, 'The Ramble', 'Paths that lose you on purpose.', 'The Ramble', 'Senderos hechos para perderse.'],
    ['parkZoo', 'p', 481, -1522, 1, 'Central Park Zoo', 'The sea lions keep office hours.', 'Zoológico de Central Park', 'Los leones marinos tienen horario de oficina.'],
    ['delacorte', 'e', 41, -2842, 1, 'Delacorte Theater', 'Shakespeare under the sky, in summer, for nothing.', 'Teatro Delacorte', 'Shakespeare al aire libre, en verano y gratis.'],
    ['wollman', 'p', 278, -1424, 1, 'Wollman Rink', 'Skates in winter, bruises all year.', 'Pista Wollman', 'Patines en invierno, moretones todo el año.'],
    ['harlemMeer', 'p', 398, -5174, 1, 'Harlem Meer', 'The quiet lake at the top of the park.', 'Harlem Meer', 'El lago tranquilo en lo alto del parque.'],
    ['tavern', 'f', -197, -1709, 2, 'The Sheepfold', 'It housed the sheep of Sheep Meadow until 1934. The menu has changed.', 'El Redil', 'Fue el establo de las ovejas de Sheep Meadow hasta 1934. El menú cambió.'],
    ['alice', 'x', 486, -2441, 2, 'Alice in Wonderland', 'Bronze, 1959, made to be climbed on.', 'Alicia en el país de las maravillas', 'Bronce de 1959, hecho para trepar.'],
    ['needle', 'o', 316, -2938, 1, 'The Obelisk', 'About 3,500 years old. By far the oldest thing out of doors here.', 'El Obelisco', 'Unos 3500 años. Lo más antiguo que hay aquí al aire libre.'],
    ['conservatoryGarden', 'p', 516, -4840, 1, 'Conservatory Garden', 'Behind an iron gate, the only formal garden in the park.', 'Conservatory Garden', 'Tras un portón de hierro, el único jardín formal del parque.'],
    ['parkCarousel', 'x', 116, -1576, 2, 'The Carousel', 'Fifty-seven horses, none of them in a hurry.', 'El carrusel', 'Cincuenta y siete caballos y ninguno con prisa.'],
    ['boathouse', 'f', 307, -2380, 2, 'The Boathouse', 'Rowboats by the hour. Bring dry socks.', 'La casa de botes', 'Botes de remo por hora. Trae medias secas.'],
    ['theMall', 'p', 230, -1893, 1, 'The Mall', 'A straight walk under elms.', 'The Mall', 'Un paseo recto bajo los olmos.'],
    ['swedish', 'o', -39, -2709, 2, 'Swedish Cottage', 'A schoolhouse sent over from Sweden in 1876. Puppets live there now.', 'Cabaña sueca', 'Una escuela traída de Suecia en 1876. Ahora viven ahí los títeres.'],
    ['northWoods', 'p', -85, -4982, 1, 'North Woods', 'A forest with a skyline.', 'North Woods', 'Un bosque con vista a los rascacielos.'],
    ['blockhouse', 'o', -15, -5186, 2, 'The Blockhouse', 'A little fort of 1814. Nobody ever attacked.', 'El Blockhouse', 'Un fuerte pequeño de 1814. Nadie atacó nunca.'],
    ['sailboats', 'p', 457, -2337, 2, 'Conservatory Water', 'Small boats, serious captains.', 'Conservatory Water', 'Barcos pequeños, capitanes muy serios.'],
    ['hungerMemorial', 'x', 75, 5507, 1, 'Irish Hunger Memorial', 'A cottage and a field, brought here from Ireland.', 'Memorial del Hambre Irlandesa', 'Una cabaña y un campo, traídos de Irlanda.'],
    ['skyscraperMuseum', 'm', 447, 6405, 2, 'Skyscraper Museum', 'Tall subject, small rooms.', 'Museo del Rascacielos', 'Tema muy alto, salas muy bajas.'],
    ['southCove', 'p', 199, 5731, 2, 'South Cove', 'A pocket of river with wooden steps.', 'South Cove', 'Un rincón de río con escalones de madera.'],
    ['stuyHigh', 'k', 61, 5045, 2, 'Stuyvesant High School', 'A school. Drive slowly.', 'Stuyvesant High School', 'Una escuela. Conduce despacio.'],
    ['rockefellerPark', 'p', -48, 5233, 1, 'Rockefeller Park', 'Grass, river and bronze people the size of your hand.', 'Rockefeller Park', 'Pasto, río y gente de bronce del tamaño de tu mano.'],
    ['wagnerPark', 'p', 410, 6477, 1, 'Wagner Park', 'The best bench to look at the Statue of Liberty.', 'Wagner Park', 'La mejor banca para mirar la Estatua de la Libertad.'],
    ['pier57', 'x', -1044, 2407, 1, 'Pier 57', 'A pier that floats on concrete boxes. There is a lawn on the roof.', 'Muelle 57', 'Un muelle que flota sobre cajas de concreto. Tiene pasto en el techo.'],
    ['burialGround', 'x', 953, 4982, 1, 'African Burial Ground', 'Found under a building site in 1991. Walk softly.', 'Cementerio Africano', 'Hallado bajo una obra en 1991. Camina con respeto.'],
    ['eastFerry', 'r', 1807, 775, 2, 'East 34th Street ferry landing', '', 'Embarcadero de la calle 34 Este', ''],
    ['elizabethGarden', 'p', 1263, 3833, 2, 'Elizabeth Street Garden', 'Lions, columns and neighbors with watering cans.', 'Elizabeth Street Garden', 'Leones, columnas y vecinos con regaderas.'],
    ['washMews', 'h', 651, 2991, 2, 'Washington Mews', 'Stables once. The horses had a better address than most people.', 'Washington Mews', 'Antes, establos. Los caballos vivían mejor que mucha gente.'],
    ['groveCourt', 'h', -141, 3253, 2, 'Grove Court', 'Six small houses behind a gate.', 'Grove Court', 'Seis casitas detrás de una reja.'],
    ['zuccotti', 'p', 716, 5774, 1, 'Zuccotti Park', 'Granite benches and lunch.', 'Zuccotti Park', 'Bancas de granito y almuerzo.'],
    ['fiveCorners', 'x', 1262, 4824, 2, 'Five Points', 'Once the roughest corner in America. Now a park and a courthouse.', 'Five Points', 'Fue la esquina más brava del país. Hoy, un parque y un tribunal.'],
    ['paleyPark', 'p', 642, -660, 2, 'The waterfall on 53rd Street', 'A room without a roof, and a wall of water.', 'La cascada de la calle 53', 'Una sala sin techo y una pared de agua.'],
    ['batteryTunnel', 'y', 689, 6284, 2, 'Battery Tunnel', 'Shut for now. Nobody drives off the island.', 'Túnel de Battery', 'Cerrado por ahora. Nadie sale de la isla en auto.'],
    ['fifthPresbyterian', 'c', 540, -827, 2, 'Fifth Avenue Presbyterian', '', 'Presbiteriana de la Quinta Avenida', ''],
    ['leBlood', 'c', 1171, 4443, 2, 'Most Precious Blood Church', '', 'Iglesia de la Preciosísima Sangre', ''],
    ['leBarbara', 'c', 1667, 4510, 2, 'St Barbara', '', 'Santa Bárbara', ''],
    ['leSorrows', 'c', 2325, 3637, 2, 'Our Lady of Sorrows', '', 'Nuestra Señora de los Dolores', ''],
    ['leTeresa', 'c', 2033, 4504, 2, 'St Teresa\u2019s', '', 'Santa Teresa', ''],
    ['leStanton', 'c', 2153, 3590, 2, 'Stanton Street Shul', 'Six meters wide, and standing since 1913.', 'Sinagoga de Stanton Street', 'Seis metros de ancho y en pie desde 1913.'],
    ['stGeorge', 'c', 1314, 2264, 2, 'St George\u2019s', '', 'San Jorge', ''],
    ['cable', 'o', 880, 3576, 2, 'Cable Building', 'Its cellar once pulled the streetcars up Broadway.', 'Edificio Cable', 'Desde su sótano se tiraba de los tranvías de Broadway.'],
    ['chupi', 'h', -529, 3177, 2, 'Palazzo Chupi', 'A pink Venetian palace that sits on a stable.', 'Palazzo Chupi', 'Un palacio veneciano rosa sentado sobre un establo.'],
    ['familyCourt', 'g', 952, 4710, 2, 'Family Court', '', 'Tribunal de Familia', ''],
    ['restaurantRow', 'f', -430, -87, 2, 'Restaurant Row', 'One block, more kitchens than doors.', 'Restaurant Row', 'Una cuadra con más cocinas que puertas.'],
    ['hessTriangle', 'x', 20.9, 3084.35, 1, 'The Hess triangle', 'Half a meter of mosaic in the sidewalk, 1922. The avenue took the house; this bit was never handed over.', 'El triángulo de Hess', 'Medio metro de mosaico en la acera, de 1922. La avenida se llevó la casa; este pedazo nunca se entregó.'],
    ['ps51', 'k', -938, 51, 3, 'P.S. 51', 'A school. Drive slowly.', 'P.S. 51', 'Una escuela. Conduce despacio.'],
    ['ps111', 'k', -725, -606, 3, 'P.S. 111', 'A school. Drive slowly.', 'P.S. 111', 'Una escuela. Conduce despacio.']
  ];
  var ROOMS = [
    ['tailor', 's', 'Seams Likely, tailor and barber', 'Change your clothes at the mirror, and your face in the chair.', 'Seams Likely, sastre y barbero', 'Cambia de ropa ante el espejo y de cara en el sillón.'],
    ['hardware', 's', 'Nuts & Volts, hardware', 'A hammer, a pry bar, and no questions about either.', 'Nuts & Volts, ferretería', 'Un martillo, una palanca y ninguna pregunta.'],
    ['bodyshop', 's', 'Bent Out of Shape, body shop', 'Drive in with one car, drive out with another color.', 'Bent Out of Shape, chapa y pintura', 'Entras con un auto y sales con otro color.'],
    ['deli', 'f', 'Cherry Street Deli', 'Two doors, one counter and everything you forgot to buy.', 'Deli de Cherry Street', 'Dos puertas, un mostrador y todo lo que olvidaste comprar.']
  ];
  // what the map can be asked to show alone (the buttons over it, js/map.js): name, sign, which places
  A.SHOW = [
    ['Food', 'food', /^(shop\.(slice|grocer|cafe|bakery|tavern)\d+|diner|empireDiner|noodle|room\.deli)$/], ['Clothes', 'clothes', /^(room\.tailor|bigStore)$/], ['Barber', 'barber', /^(shop\.barber\d+|room\.tailor)$/],
    ['Pharmacy', 'care', /^shop\.pharmacy\d+$/], ['Shops', 'shop', /^(shop\.(books|vinyl|buttons|laundry)\d+|room\.(hardware|bodyshop)|bigStore|strand)$/], ['Gardens', 'tree', /^(green\d+|elizabethGarden|conservatoryGarden|littleGarden)$/]
  ];
  A.only = null;   // the one of them that is on
  A.shown = function (x, z) { var o = A.only; return o ? A.places.filter(function (q) { return o[2].test(q.key) && A.reach(q.x, q.z); }).sort(function (a, b) { return Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z); }) : []; };
  var job = null, hc = null;
  A.load = function () {
    return job || (job = Promise.all([fetch('assets/map/map.json?v=5').then(function (r) { return r.json(); }), fetch('assets/map/more.json?v=10').then(function (r) { return r.json(); }).catch(function () { return null; })]).then(function (both) {
      var d = both[0], e = both[1], who = function (y, a, s) { return [y, e.arch[a], e.style[s]]; };
      D = d; var pr = document.createElement('canvas').getContext('2d'), own; hc = pr; D.man = shape([[d.man]]); own = d.land.filter(function (q) { return pr.isPointInPath(shape([q]), 0, 0); });
      D.across = shape(d.land); D.land = shape(own); D.lake = shape(d.lake); D.pier = shape(d.pier); D.green = shape(d.green); D.sport = shape(d.sport); D.parks.forEach(function (p) { p.p = shape(p.r); p.r = null; });
      D.sub = d.sub.map(function (q) { var p = new Path2D(); q[1].forEach(function (a) { ring(p, a); }); return [LINE[q[0]][0], p]; });
      var have = {}; d.places.forEach(function (q) { have[q[0]] = 1; A.places.push({ key: q[0], sort: q[1], en: [q[2], q[7]], es: [q[3] || q[2], q[8]], x: q[4], z: q[5], tier: q[6], by: e && e.facts[q[0]] ? who.apply(null, e.facts[q[0]]) : null }); });
      if (e) e.places.forEach(function (q) { if (!have[q[0]]) A.places.push({ key: q[0], sort: q[1], en: [q[2], q[7]], es: [q[3] || q[2], q[8]], x: q[4], z: q[5], tier: q[6], by: who(q[9], q[10], q[11]), at: q[12] }); });
      if (e && e.at) A.places.forEach(function (q) { if (e.at[q.key]) q.at = e.at[q.key]; });   // (addresses.txt: the number everybody knows)
      OURS.forEach(function (q) { if (!A.places.some(function (o) { var d = Math.hypot(o.x - q[2], o.z - q[3]); return o.key === q[0] || d < 14 && o.sort === q[1] || d < 150 && o.en[0] === q[5]; })) A.places.push({ key: q[0], sort: q[1], x: q[2], z: q[3], tier: q[4], en: [q[5], q[6]], es: [q[7], q[8]] }); });
      // the community gardens (js/city/landmarks/villagesgreensdata.js), and the rooms with a trade of their own
      ((RP.Villages || {}).GREENS || []).forEach(function (g, n) { var nm = g[0].replace(/^Toyota Childrens/, 'Children\u2019s').replace(/'/g, '\u2019'), x = g[3] - Math.sin(g[5]) * 4, z = g[4] - Math.cos(g[5]) * 4; D.parks.forEach(function (q) { if (q.n && /garden|jard|green|plaza|sol |slope|outside|community|sembrar|kenkeleba|parque|people|caribe|alley|versailles|amigos|flores/i.test(q.n) && Math.hypot(q.x - g[3], q.z - g[4]) < 40) q.n = ''; }); A.places.push({ key: 'green' + n, sort: 'p', x: Math.round(x), z: Math.round(z), tier: 3, en: [nm, 'Planted by the neighbors on an empty lot. The gate is open.'], es: [nm, 'Lo plantaron los vecinos en un lote vacío. La reja está abierta.'] }); });
      ROOMS.forEach(function (q) { var r = RP.Rooms && RP.Rooms.all[q[0]]; if (r && r.x != null) A.places.push({ key: 'room.' + q[0], sort: q[1], x: Math.round(r.x), z: Math.round(r.z), tier: 2, en: [q[2], q[3]], es: [q[4], q[5]] }); });
      for (var id in RP.PLACES) if (!have[id] && !A.places.some(function (o) { return o.en[0] === RP.PLACES[id].name && Math.hypot(o.x - RP.PLACES[id].x, o.z - RP.PLACES[id].z) < 150; })) A.add({ key: id, sort: 'x', name: RP.PLACES[id].name, x: RP.PLACES[id].x, z: RP.PLACES[id].z, tier: 1 });
      if (RP.Boats) (RP.Boats.AT || []).forEach(function (b, i) { if (A.beyond(b[0], b[1])) return; A.add({ key: 'boat' + i, sort: 'z', name: 'Speedboat', line: 'Tied up with a knot anybody could undo.', x: b[0], z: b[1], tier: 1 }); });
      if (RP.Helis) (RP.Helis.AT || []).forEach(function (b, i) { if (A.beyond(b[0], b[1])) return; A.add({ key: 'heli' + i, sort: 'v', name: 'Helicopter', line: 'On its pad, with the doors unlocked. They trust the fence.', x: b[0], z: b[1], tier: 1 }); });
      A.places.sort(function (a, b) { return a.tier - b.tier; }); chains(); A.ready = true; if (RP.Map && RP.Map.redraw) RP.Map.redraw(); return A;
    }).catch(function (e) { job = null; throw e; }));
  };
  A.add = function (o) { if (o.name && !o.en) { o.en = [o.name, o.line || '']; delete o.name; delete o.line; } if (o.tier == null) o.tier = 1; if (A.places.some(function (q) { return q.key === o.key; })) return; A.places.push(o); index = null; };
  A.words = function (q) { var a = es() && q.es || q.en; return a ? [q.es ? a[0] : t(a[0]), a[1] && !q.es ? t(a[1]) : a[1] || ''] : [q.name, q.line || (q.sort === 'u' && A.stairs(q) ? t('Down the stairs, three dollars, and off to any stop on its lines.') : '')]; };
  // past the line where the bridges are shut
  A.beyond = function (x, z) { return !!RP.Roads.over && RP.Roads.over(x, z) > 0; };
  // can you go there tonight? The island, and what lies tied up or parked along its shore
  A.reach = function (x, z) { return !A.beyond(x, z) && (A.island(x, z) || RP.Roads.near(x, z, 190).some(function (h) { return !h.e.far; })); };
  A.island = function (x, z) { return !D || hc.isPointInPath(D.man, x, z) || x > 1850 && x < 2320 && z > -3400 && z < -150; };

  // ---- houses: outlines in quarter metres, tile by tile (tools/map/build.py houses)
  var H = null, hjob = null;
  function unpack(f) { return fetch(f).then(function (r) { return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }); }
  A.near = function () { return Promise.all([A.houses(), unpackLots(), unpackDoors()]).then(function () { if (RP.Map) RP.Map.redraw(); }); };
  // the outlines alone (the small map draws them too: RP.Plan)
  A.houses = function () {
    if (hjob || typeof DecompressionStream !== 'function') return hjob || Promise.resolve(); return hjob = unpack('assets/map/houses.bin?v=2').then(function (b) {
      var v = new DataView(b), nt = v.getUint32(0, true), nb = v.getUint32(4, true), nv = v.getUint32(8, true), u = new Uint8Array(b), o = 12, i, at = 0, p = 0; H = { t: [], n: u.subarray(o + nt * 6, o + nt * 6 + nb), h: u.subarray(o + nt * 6 + nb, o + nt * 6 + nb * 2), x: o + nt * 6 + nb * 2, nv: nv, u: u, s: new Uint32Array(nb) };
      for (i = 0; i < nt; i++) { var c = v.getUint16(o + i * 6 + 4, true), q = { x: v.getInt16(o + i * 6, true) * 256, z: v.getInt16(o + i * 6 + 2, true) * 256, at: at, c: c, p: p, path: null }; H.t.push(q); for (var j = 0; j < c; j++) { H.s[at + j] = p; p += H.n[at + j]; } at += c; }
      if (RP.Plan) RP.Plan.again();
    }).catch(function () { hjob = null; });
  };
  // the houses of the 256 m square whose corner is at x, z, and what reaches in from next door; false: none known there
  A.blocks = function (c, x, z, ink, edge) {
    var i, j, q, L = [], own = false; if (!H) return false; for (i = 0; i < H.t.length; i++) { q = H.t[i]; if (Math.abs(q.x - x) > 256 || Math.abs(q.z - z) > 256) continue; if (q.x === x && q.z === z) own = q.c > 0; L.push(q); }
    if (!own) return false; if (!c) return true; c.save(); c.translate(-x, -z); c.lineWidth = 1; c.lineJoin = 'round'; c.strokeStyle = edge;
    for (j = 0; j < 3; j++) { c.fillStyle = ink[j]; for (i = 0; i < L.length; i++) { q = L[i]; if (!q.path) tile(q); c.fill(q.path[j]); c.stroke(q.path[j]); } } c.restore(); return true;
  };
  function tile(q) {
    var P = q.path = [new Path2D(), new Path2D(), new Path2D()], u = H.u, a = H.x, b = a + H.nv, c = b + H.nv, d = c + H.nv, k = q.p, i, j;
    for (i = 0; i < q.c; i++) { var n = H.n[q.at + i], h = H.h[q.at + i] * 2, p = P[h > 90 ? 2 : h > 28 ? 1 : 0], x = 0, z = 0; for (j = 0; j < n; j++, k++) { x += (u[a + k] | u[b + k] << 8) << 16 >> 16; z += (u[c + k] | u[d + k] << 8) << 16 >> 16; p[j ? 'lineTo' : 'moveTo'](q.x + 128 + x / 4, q.z + 128 + z / 4); } p.closePath(); }
  }

  // ---- and what each of them is: the City's table of lots (tools/map/more.py): street, number, year, floors, use
  var B = null, ljob = null;
  function unpackLots() {
    return ljob || (ljob = unpack('assets/map/lots.bin?v=3').then(function (b) {
      var v = new DataView(b), k = v.getUint32(0, true), n = v.getUint32(4, true), m = v.getUint32(8, true), u = new Uint8Array(b), o = 12 + k, i, last = 0, two = function (i) { return u[o + i] | u[o + n + i] << 8; };
      B = { S: JSON.parse(new TextDecoder().decode(u.subarray(12, o))), st: new Uint16Array(n), no: new Uint16Array(n), of: new Int32Array(m), first: new Int32Array(n).fill(-1) }; for (i = 0; i < n; i++) B.st[i] = two(i); o += n * 2; for (i = 0; i < n; i++) B.no[i] = two(i); o += n * 2;
      B.y = u.subarray(o, o + n); B.f = u.subarray(o + n, o + n * 2); B.u = u.subarray(o + n * 2, o + n * 3); o += n * 3; for (i = 0; i < m; i++) { last = (last + (u[o + i] | u[o + m + i] << 8)) & 65535; B.of[i] = last - 1; if (last && B.first[last - 1] < 0) B.first[last - 1] = i; } B.k = B.S.map(norm);
    }).catch(function () { ljob = null; }));
  }
  // ---- every house number and its door (tools/map/doors.py): sorted by street, side (even first) and number
  var N = null;
  function unpackDoors() {
    return N ? Promise.resolve() : unpack('assets/map/doors.bin?v=1').then(function (b) {
      var v = new DataView(b), k = v.getUint32(0, true), n = v.getUint32(4, true), u = new Uint8Array(b), J = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + k))), o = 8 + k, at = 0, i; function col(to) { for (var i = 0, a = 0; i < n; i++) to[i] = a = a + (u[o + i] | u[o + n + i] << 8) & 65535; o += n * 2; return to; }
      var D = { S: [], k: [], a: [], no: col(new Uint16Array(n)), x: col(new Int16Array(n)), z: col(new Int16Array(n)), more: u.subarray(o, o + n), st: new Uint16Array(n) }; for (i = 0; i < J.length; i += 2) { D.S.push(J[i]); D.k.push(norm(J[i])); D.a.push(at); D.st.fill(i / 2, at, at += J[i + 1]); } D.a.push(at); N = D;
    }).catch(function () {});   // (without them: the lots' own numbers)
  }
  // the doors of house i
  function doors(i) {
    if (!N) return []; var P = outline(i), x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, L = [], j; for (j = 0; j < P.length; j += 2) { x0 = Math.min(x0, P[j]); x1 = Math.max(x1, P[j]); z0 = Math.min(z0, P[j + 1]); z1 = Math.max(z1, P[j + 1]); }
    for (j = 0; j < N.no.length; j++) if (N.x[j] >= x0 && N.x[j] <= x1 && N.z[j] >= z0 && N.z[j] <= z1 && inside(P, N.x[j], N.z[j])) L.push(j); return L;
  }
  function door(j, n) { return (n || N.no[j]) + ' ' + N.S[N.st[j]]; }
  // house i as seen from x, z: its name is the number of the nearest door, and that is where it is
  function from(i, x, z) { var h = house(i), b = -1, bd = 1e9; doors(i).forEach(function (j) { var d = Math.hypot(N.x[j] - x, N.z[j] - z); if (d < bd) { bd = d; b = j; } }); return b < 0 ? h : atDoor(i, h, b); }
  function atDoor(i, h, j, n) { if (!h) { h = { key: i < 0 ? 'd' + j : 'h' + i, sort: 'x', en: null, line: '', tier: 4, use: 0, y: 0, f: 0 }; if (i >= 0) h.house = i; } h.name = door(j, n); h.x = N.x[j]; h.z = N.z[j]; return h; }
  function tileOf(i) { var a = 0, b = H.t.length - 1; while (a < b) { var m = (a + b + 1) >> 1; if (H.t[m].at <= i) a = m; else b = m - 1; } return H.t[a]; }
  // the corners of house i, in metres
  function outline(i) { var q = tileOf(i), u = H.u, a = H.x, b = a + H.nv, c = b + H.nv, d = c + H.nv, k = H.s[i], n = H.n[i], x = 0, z = 0, P = []; for (var j = 0; j < n; j++, k++) { x += (u[a + k] | u[b + k] << 8) << 16 >> 16; z += (u[c + k] | u[d + k] << 8) << 16 >> 16; P.push(q.x + 128 + x / 4, q.z + 128 + z / 4); } return P; }
  function inside(P, x, z) { var r = false; for (var i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) r = !r; return r; }
  function middle(P) { var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, a = 0, x = 0, z = 0; for (var i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { var k = P[j] * P[i + 1] - P[i] * P[j + 1]; a += k; x += (P[i] + P[j]) * k; z += (P[i + 1] + P[j + 1]) * k; x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } return Math.abs(a) < 1 ? [(x0 + x1) / 2, (z0 + z1) / 2] : [x / a / 3, z / a / 3]; }
  function houseAt(x, z) { if (!H) return -1; for (var i = 0; i < H.t.length; i++) { var q = H.t[i]; if (x < q.x - 90 || x > q.x + 346 || z < q.z - 90 || z > q.z + 346) continue; for (var j = q.at; j < q.at + q.c; j++) if (inside(outline(j), x, z)) return j; } return -1; }
  A.home = function (q) { if (q.house != null) return q.house; if (!H || q.street || q.lines || /[nyzvbpq]/.test(q.sort)) return -1; return q.house = houseAt(q.x, q.z); };
  function name(l) { return B.no[l] + ' ' + B.S[B.st[l]]; }
  A.address = function (q) {
    if (q.at) return q.at; var i = B ? A.home(q) : -1, l = i < 0 ? -1 : B.of[i]; if (l < 0) return ''; var k = B.k[B.st[l]], b = -1, bd = 1e9;   // (the lot's number, if there is such a door; else the door nearest to it in the numbers)
    doors(i).forEach(function (j) { var d = Math.abs(N.no[j] - B.no[l]) + (N.k[N.st[j]] === k ? 0 : 5000); if (d < bd) { bd = d; b = j; } }); return b < 0 ? name(l) : door(b);
  };
  function house(i) { var l = B ? B.of[i] : -1; if (l < 0) return null; var c = middle(outline(i)), u = B.u[l]; return { key: 'h' + i, sort: AS[u] || 'x', name: name(l), en: null, line: '', x: Math.round(c[0]), z: Math.round(c[1]), tier: 4, house: i, use: u, y: B.y[l] ? B.y[l] + 1779 : 0, f: B.f[l] }; }
  // a known place in house i: the best known one
  function within(i) { var P = outline(i), b = null; A.places.forEach(function (q) { if (q.sort !== 'p' && (!b || q.tier < b.tier) && Math.abs(q.x - P[0]) < 260 && Math.abs(q.z - P[1]) < 260 && inside(P, q.x, q.z)) b = q; }); return b; }
  A.at = function (x, z) { var i = houseAt(x, z); return i < 0 ? null : within(i) || from(i, x, z); };
  A.facts = function (q) {
    var a = [], y; if (q.by) { y = q.by[0]; if (y) a.push(y < 0 ? t('about {y}', { y: -y }) : y); if (q.by[1]) a.push(q.by[1]); if (q.by[2]) a.push(t(q.by[2])); }
    else if (q.use != null) { if (q.y) a.push(q.y < 1940 && q.y % 10 === 0 ? t('about {y}', { y: q.y }) : q.y); if (q.f) a.push(t(q.f === 1 ? '1 floor' : '{n} floors', { n: q.f })); } return a.join(' · ');
  };
  // '120 W 14 St': the house with that number, else the nearest number on the same side
  function numbered(txt) {
    var m = /^(\d{1,4}) (.{2,})$/.exec(txt); if (!m || !H || !B || /^(st|ave|pl|sq|blvd)$/.test(m[2])) return []; var n = +m[1], w = m[2], T = N || B, on = [], r = [];
    [function (k) { return k === w; }, function (k) { return k.indexOf(w + ' ') === 0; }, function (k) { return k.indexOf(w) === 0; }, function (k) { return k.slice(2).indexOf(w) === 0 && /^[ew] /.test(k); }].some(function (f) { T.k.forEach(function (k, i) { if (f(k)) on.push(i); }); return on.length; });
    A.places.forEach(function (q) { if (q.at && q.at.indexOf(n + ' ') === 0 && on.some(function (s) { return T.k[s] === norm(q.at.slice(m[1].length + 1)); })) r.push({ s: 0, q: q }); }); if (r.length) return r;
    if (N) on.forEach(function (s) {
      var b = -1, bd = 60, j, d; for (j = N.a[s]; j < N.a[s + 1]; j++) { if ((N.no[j] ^ n) & 1) continue; d = n < N.no[j] ? N.no[j] - n : Math.max(0, n - N.no[j] - N.more[j] * 2); if (d < bd) { bd = d; b = j; } } if (b < 0) return;
      var i = houseAt(N.x[b], N.z[b]), p = i < 0 ? null : within(i); r.push({ s: 0.2 * !!bd + bd / 100 + Math.min(s, 9) / 1e4, q: p || atDoor(i, i < 0 ? null : house(i), b, bd ? 0 : n) });
    });
    else on.slice(0, 4).forEach(function (s) {   // (the lots alone: the City writes the lowest number of a long front)
      var b = -1, bd = 60; for (var i = 0; i < B.st.length; i++) if (B.st[i] === s && B.first[i] >= 0) { var d = B.no[i] - n; d = (d > 0 ? d * 1.6 + 2 : -d) + (d % 2 ? 24 : 0); if (d < bd) { bd = d; b = i; } } if (b >= 0) r.push({ s: 0.2 + bd / 100, q: within(B.first[b]) || house(B.first[b]) });
    });
    return r.sort(function (a, b) { return a.s - b.s; }).slice(0, 6);
  }

  // ---- streets: pieces of one name joined end to end, so that a name can stand anywhere along them
  var runs = A.runs = [], by = {}, arrows = [], MESSY = /Tunnel|^Path Bus|^Lincoln Tnnl|^Queens Midtown|Bus Terminal|Access Rd|Terminal Ramp|^Dyer Av U|Rp |Underpass$|^Unnamed/;
  function chains() {
    var used = new Set(), N = R.N;
    R.E.forEach(function (e) {
      if (used.has(e.i) || e.far || e.kind === 'ramp' || !RP.Gps.clean(e.name) || MESSY.test(e.name)) return; used.add(e.i); var P = Array.from(e.P), w = e.w;
      [1, -1].forEach(function (dir) {
        for (var guard = 0; guard < 400; guard++) {
          var m = P.length, x = dir > 0 ? P[m - 2] : P[0], z = dir > 0 ? P[m - 1] : P[1], ux = dir > 0 ? x - P[m - 4] : x - P[2], uz = dir > 0 ? z - P[m - 3] : z - P[3], ul = Math.hypot(ux, uz) || 1, best = null, bc = 0.82, n = null, last = dir > 0 ? P.eb : P.ea; if (last == null) last = dir > 0 ? e.b : e.a; n = N[last];
          n.e.forEach(function (i) { var o = R.E[i]; if (used.has(i) || o.far || o.name !== e.name || o.kind === 'ramp') return; var f = o.a === last, Q = o.P, q = Q.length, vx = f ? Q[2] - Q[0] : Q[q - 4] - Q[q - 2], vz = f ? Q[3] - Q[1] : Q[q - 3] - Q[q - 1], c = (ux * vx + uz * vz) / ul / (Math.hypot(vx, vz) || 1); if (c > bc) { bc = c; best = o; } });
          if (!best) break; used.add(best.i); w = Math.max(w, best.w); var g = best.a === last, L = Array.from(best.P); if (g !== dir > 0) { var B = []; for (var i = L.length - 2; i >= 0; i -= 2) B.push(L[i], L[i + 1]); L = B; } if (dir > 0) { P = addTo(P, L); P.eb = g ? best.b : best.a; } else { var ob = P.eb; P = addTo(L, P); P.eb = ob; P.ea = g ? best.b : best.a; }
        }
        if (dir > 0) { P.eb = P.eb == null ? e.b : P.eb; P.ea = e.a; }
      });
      var S = [0], x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, l; for (l = 0; l < P.length; l += 2) { x0 = Math.min(x0, P[l]); x1 = Math.max(x1, P[l]); z0 = Math.min(z0, P[l + 1]); z1 = Math.max(z1, P[l + 1]); if (l) S.push(S[S.length - 1] + Math.hypot(P[l] - P[l - 2], P[l + 1] - P[l - 1])); }
      var r = { n: nice(e.name), P: P, S: S, L: S[S.length - 1], w: w, x0: x0, x1: x1, z0: z0, z1: z1, big: e.kind === 'highway' || e.kind === 'deck' }; if (r.L < 25) return; runs.push(r); (by[r.n] = by[r.n] || []).push(r);
    });
    // how much a street matters: its width, and avenues before side streets
    runs.forEach(function (r) { r.rank = r.w + Math.min(12, r.L / 400) + (/Ave|Broadway|Bowery|Park|Houston|Canal|Blvd|Pkwy|Drive/.test(r.n) ? 14 : 0) + (/^[EW] (14|23|34|42|57|59|72|79|86|96|110|125)th|^[EW] (23)rd|^[EW] (42|72)nd/.test(r.n) ? 9 : 0); }); runs.sort(function (a, b) { return b.rank - a.rank; });
    R.E.forEach(function (e) { if (e.kind === 'street' && e.L > 34 && !e.f.length !== !e.r.length) { var a = R.at(e, e.L * 0.5, 0, {}); arrows.push(a.x, a.z, a.yaw + (e.f.length ? 0 : Math.PI)); } });
    bridges(); layers();
  }
  // the streets as shapes: avenues and the wide cross streets in one colour however wide each block of them is
  var roads = [];
  function layers() {
    var to = {}, main = {}; runs.forEach(function (r) { if (r.rank > 33) main[r.n] = 1; }); R.E.forEach(function (e) {
      if (e.kind === 'ramp' && e.w < 5 || !e.P.length) return; var big = !!main[nice(e.name)] && e.kind !== 'ramp' || e.kind === 'deck' || e.kind === 'highway', w = Math.max(6, Math.round(e.w / 3) * 3), Q = e.P, far = !!e.far, k = far + Math.floor(Q[0] / 512) + ',' + Math.floor(Q[1] / 512) + ',' + w + big, r = to[k], i;
      if (!r) roads.push(r = to[k] = { path: new Path2D(), w: w, big: big, far: far, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }); for (i = 0; i < Q.length; i += 2) { r.path[i ? 'lineTo' : 'moveTo'](Q[i], Q[i + 1]); r.x0 = Math.min(r.x0, Q[i]); r.x1 = Math.max(r.x1, Q[i]); r.z0 = Math.min(r.z0, Q[i + 1]); r.z1 = Math.max(r.z1, Q[i + 1]); }
    }); roads.sort(function (a, b) { return a.big - b.big || a.w - b.w; });
  }
  function addTo(a, b) { var q = a.concat(b.slice(2)); q.ea = a.ea; q.eb = a.eb; return q; }
  function along(r, s, o) { var a = 0, b = r.S.length - 2, m, P = r.P; while (a < b) { m = (a + b + 1) >> 1; if (r.S[m] <= s) a = m; else b = m - 1; } var l = r.S[a + 1] - r.S[a] || 1e-6, k = M.clamp((s - r.S[a]) / l, 0, 1); o.x = P[a * 2] + (P[a * 2 + 2] - P[a * 2]) * k; o.z = P[a * 2 + 1] + (P[a * 2 + 3] - P[a * 2 + 1]) * k; return o; }

  // ---- the ways off the island are shut
  var shut = [];
  function bridges() {
    var had = {}; R.decks.forEach(function (d) { var n = nice(d.name), e = R.E[d.e]; if (!/Bridge/.test(n) || had[n]) return; var P = e.P, m = P.length, f = P[0] < P[m - 2], x = f ? P[0] : P[m - 2], z = f ? P[1] : P[m - 1]; if (x > 2600) return; had[n] = 1; (R.cuts || []).forEach(function (q) { if (nice(q.name) === n) { x = q.x; z = q.z; } }); shut.push({ key: 'shut' + n, sort: 'y', en: [n, 'Closed halfway across. Go up for the view, then turn around.'], x: x, z: z }); });
    D.names.forEach(function (q) { if (q[0] === 'x') shut.push({ key: 'shut' + q[1], sort: 'y', name: q[1], en: [q[1], 'Shut for now. Nobody drives off the island.'], x: q[3], z: q[4] }); });
  }

  // ------------------------------------------------------------------ the picture
  A.draw = function (v) {
    var c = v.c, s = v.s, i, q, r, px = 1 / s; function fill(p, f) { c.fillStyle = f; c.fill(p, 'evenodd'); }
    c.fillStyle = CLAY.water; c.fillRect(v.x0, v.z0, v.x1 - v.x0, v.z1 - v.z0); fill(D.across, CLAY.across); fill(D.land, CLAY.land); fill(D.pier, CLAY.pier); fill(D.green, CLAY.park);
    for (i = 0; i < D.parks.length; i++) { q = D.parks[i]; if (q.b[0] < v.x1 && q.b[2] > v.x0 && q.b[1] < v.z1 && q.b[3] > v.z0) fill(q.p, CLAY.park); } if (s > 0.12) fill(D.sport, CLAY.sport); fill(D.lake, CLAY.lake);
    if (s > 0.55 && H) {
      c.lineWidth = Math.min(0.9, 1.1 * px); c.strokeStyle = CLAY.edge; c.lineJoin = 'miter';
      for (i = 0; i < H.t.length; i++) { q = H.t[i]; if (q.x > v.x1 + 60 || q.x + 256 < v.x0 - 60 || q.z > v.z1 + 60 || q.z + 256 < v.z0 - 60) continue; if (!q.path) tile(q); for (var j = 0; j < 3; j++) { c.fillStyle = CLAY.house[j]; c.fill(q.path[j]); if (s > 0.9) c.stroke(q.path[j]); } }
    }
    var me = v.on && !v.on.mark && s > 0.55 ? A.home(v.on) : -1; if (me >= 0) { q = outline(me); c.beginPath(); for (i = 0; i < q.length; i += 2) c[i ? 'lineTo' : 'moveTo'](q[i], q[i + 1]); c.closePath(); c.fillStyle = 'rgba(255,217,174,.34)'; c.fill(); c.lineWidth = 2.2 * px; c.strokeStyle = '#ffd9ae'; c.stroke(); }
    c.lineCap = c.lineJoin = 'round'; var L = roads;
    for (i = 0; i < L.length; i++) { r = L[i]; if (r.x1 < v.x0 || r.x0 > v.x1 || r.z1 < v.z0 || r.z0 > v.z1 || !r.big && s < 0.07) continue; c.lineWidth = Math.max(r.w * 0.8, (r.big ? s < 0.1 ? 1 : 1.6 : 0.6) * px); c.strokeStyle = r.far ? '#2a343d' : r.big ? CLAY.main : s < 0.16 ? CLAY.dim : CLAY.road; c.stroke(r.path); }
    if (s > 0.075) { c.globalAlpha = s > 1.6 ? 0.45 : 0.85; c.lineWidth = (s < 0.2 ? 1.7 : 2.6) * v.U * px; D.sub.forEach(function (q) { c.strokeStyle = q[0]; c.stroke(q[1]); }); c.globalAlpha = 1; }
    if (v.x1 > RP.Plan.X1 - 700 || v.z1 > RP.Plan.Z1 - 300) [[RP.Plan.X1, 0, -700, 0], [0, RP.Plan.Z1, 0, -300]].forEach(function (e) { var g = c.createLinearGradient(e[0] + e[2], e[1] + e[3], e[0], e[1]); g.addColorStop(0, 'rgba(16,34,47,0)'); g.addColorStop(1, CLAY.water); c.fillStyle = g; if (e[2]) c.fillRect(e[0] - 700, v.z0, v.x1 - e[0] + 701, v.z1 - v.z0); else c.fillRect(v.x0, e[1] - 300, v.x1 - v.x0, v.z1 - e[1] + 301); });
    if (v.on && v.on.street) { c.lineWidth = Math.max(9, 7 * px); c.strokeStyle = 'rgba(255,217,174,.75)'; (by[v.on.street] || []).forEach(function (r) { c.beginPath(); for (var j = 0; j < r.P.length; j += 2) c[j ? 'lineTo' : 'moveTo'](r.P[j], r.P[j + 1]); c.stroke(); }); }
  };

  // ------------------------------------------------------------------ the names on it
  function text(c, n, x, y, ink, halo) { c.lineWidth = halo || 3.5; c.strokeStyle = 'rgba(16,23,30,.88)'; c.strokeText(n, x, y); c.fillStyle = ink; c.fillText(n, x, y); A.labels.push(n); }
  var HK = '"Hanken Grotesk", sans-serif', a1 = {}, a2 = {};
  var FAR = ['empireState', 'chrysler', 'worldTrade', 'unitedNations', 'met', 'washingtonArch', 'hudsonYards', 'naturalHistory'];   // (seen from far away)
  A.names = function (v, free, on) {
    var c = v.c, s = v.s, U = v.U, X = v.X, Y = v.Y, w = v.w, h = v.h, sp = es(); A.labels = []; A.signs = []; var had = {}; c.textBaseline = 'middle'; c.lineJoin = 'round';
    function out(x, y, m) { return x < -m || y < -m || x > w + m || y > h + m; }
    function area(kind, f) { D.names.forEach(function (q) { if (q[0] === kind) f(q, sp && q[2] || q[1], X(q[3]), Y(q[4])); }); }
    c.textAlign = 'center';
    // what is picked goes first: it always has its name
    if (on && !on.mark && !on.street && on.name) sign(on, true);
    var alone = A.only; if (alone) A.shown((v.x0 + v.x1) / 2, (v.z0 + v.z1) / 2).forEach(function (q) { sign(q, s > 0.4, alone[1]); });
    // the island in quarters
    area('q', function (q, n, x, y) {
      var l = q[5], a = l === 1 ? s < 0.3 : l === 2 ? s > 0.14 && s < 0.85 : s > 0.34 && s < 1.5; if (!a || out(x, y, 80)) return; var z = (l === 1 ? s < 0.1 ? 12.5 : 16 : l === 2 ? 15 : 13) * U, m; c.font = '600 ' + z + 'px Jost, sans-serif'; m = c.measureText(n).width; if (!free([x - m / 2 - 4, y - z * 0.6, x + m / 2 + 4, y + z * 0.6])) return;
      text(c, n, x, y, l === 1 ? '#f4f1ea' : 'rgba(238,240,236,.82)', 4); A.signs.push({ x: x, y: y, r: 0, o: { key: 'q' + q[1], sort: 'n', name: n, line: '', x: q[3], z: q[4] } });
    });
    area('b', function (q, n, x, y) { if (q[5] === 1 ? s > 0.6 : s < 0.14 || s > 0.9) return; if (out(x, y, 60)) return; c.font = '500 ' + (q[5] === 1 ? 15 : 13) * U + 'px Jost, sans-serif'; var m = c.measureText(n).width; if (free([x - m / 2, y - 9, x + m / 2, y + 9])) text(c, n, x, y, 'rgba(238,240,236,.45)'); });
    c.font = 'italic 500 ' + 14 * U + 'px ' + HK; area('w', function (q, n, x, y) { if (q[5] > 1 && s < (q[5] === 2 ? 0.14 : 0.45) || out(x, y, 60)) return; var m = c.measureText(n).width; if (free([x - m / 2, y - 9, x + m / 2, y + 9])) text(c, n, x, y, '#7fb4cf', 3); });
    c.font = '500 ' + 12.5 * U + 'px ' + HK; area('k', function (q, n, x, y) { if (s < 0.34 || out(x, y, 60)) return; var m = c.measureText(n).width; if (free([x - m / 2 - 3, y - 8, x + m / 2 + 3, y + 8])) { text(c, n, x, y, '#d8cdb8', 3); A.signs.push({ x: x, y: y, r: 0, o: { key: 'k' + q[1], sort: 'p', name: n, line: '', x: q[3], z: q[4] } }); } });
    shut.forEach(function (q) { if (s > 0.1) sign(q, s > 0.32); });
    var P = A.places, i, big = 0;
    for (i = 0; i < P.length && P[i].tier === 0; i++) if (!alone && s > 0.2 || !alone && s > 0.085 && FAR.indexOf(P[i].key) >= 0) sign(P[i], s > 0.26);
    area('s', function (q, n, x, y) { if (s < (q[5] === 1 ? 0.2 : q[5] === 2 ? 0.45 : 0.9) || out(x, y, 60)) return; c.textAlign = 'center'; c.font = '600 ' + 13 * U + 'px ' + HK; var m = c.measureText(n).width; if (free([x - m / 2 - 3, y - 9 * U, x + m / 2 + 3, y + 9 * U])) { had[n] = 1; text(c, n, x, y, '#cfe3c4'); A.signs.push({ x: x, y: y, r: 0, o: { key: 's' + q[1], sort: 'p', name: n, line: '', x: q[3], z: q[4] } }); } });
    streets(v, free, true);
    c.font = '600 ' + 12.5 * U + 'px ' + HK; D.parks.forEach(function (q) { var d = Math.sqrt(q.a) * s; if (!q.n || d < 46 || had[q.n] || had[q.n.replace(/ Park$/, '')]) return; var x = X(q.x), y = Y(q.z); if (out(x, y, 80)) return; c.textAlign = 'center'; c.font = '600 ' + 12.5 * U + 'px ' + HK; var m = c.measureText(q.n).width; if (m > (q.b[2] - q.b[0]) * s + 50 || !free([x - m / 2, y - 8, x + m / 2, y + 8])) return; text(c, q.n, x, y, '#a9d3a4', 3); A.signs.push({ x: x, y: y, r: 0, o: { key: 'p' + q.n + q.x, sort: 'p', name: q.n, line: '', x: q.x, z: q.z } }); });
    if (s > 0.24) D.stops.forEach(stop);
    for (; i < P.length && P[i].tier === 1; i++) if (!alone && s > 0.7) sign(P[i], true);
    streets(v, free, false);
    for (; i < P.length; i++) if (!alone && s > (P[i].tier < 3 ? 1.25 : 2)) sign(P[i], true);
    // which way the one-way streets go
    if (s > 1.3) { c.fillStyle = 'rgba(16,23,30,.85)'; var z = 5.2 * U; for (i = 0; i < arrows.length; i += 3) { var x = X(arrows[i]), y = Y(arrows[i + 1]); if (out(x, y, 0) || !free([x - 7, y - 7, x + 7, y + 7])) continue; c.save(); c.translate(x, y); c.rotate(Math.PI - arrows[i + 2]); c.beginPath(); c.moveTo(0, -z * 1.35); c.lineTo(z * 0.85, -z * 0.1); c.lineTo(z * 0.26, -z * 0.1); c.lineTo(z * 0.26, z * 1.2); c.lineTo(-z * 0.26, z * 1.2); c.lineTo(-z * 0.26, -z * 0.1); c.lineTo(-z * 0.85, -z * 0.1); c.closePath(); c.fill(); c.restore(); } }

    // the famous ones stand on the map as small drawings (js/icons.js), the name under them; a round sign where there is no room
    function drawn(q, named) {
      var x = X(q.x), z = (s < 0.2 ? 28 : M.clamp(31 + (s - 0.2) * 38, 31, 54)) * U * (q === on ? 1.25 : 1), y = Y(q.z) + z * 0.42, r = z * 0.36, n = A.words(q)[0], f = (q === on ? 15 : 13) * U, m, side = -1, B = [x - r, y - z, x + r, y + 2]; if (out(x, y - z / 2, 40)) return true;
      if (named) { c.font = '600 ' + f + 'px ' + HK; m = c.measureText(n).width; var T = [[Math.min(x - m / 2 - 3, B[0]), B[1], Math.max(x + m / 2 + 3, B[2]), y + f * 1.35], [B[0], B[1], x + r + m + 8, B[3]], [x - r - m - 8, B[1], B[2], B[3]]]; for (var i = 0; i < 3 && side < 0; i++) if (free(T[i])) side = i; if (side < 0 && q === on) side = 0; }
      if (side < 0 && !free(B)) return false; RP.Icons.building(c, q.key, x, y, z);
      if (side >= 0) { c.textAlign = side === 0 ? 'center' : side === 1 ? 'left' : 'right'; text(c, n, side === 0 ? x : side === 1 ? x + r + 5 : x - r - 5, side === 0 ? y + f * 0.72 : y - z * 0.4, '#ffe3c2'); c.textAlign = 'center'; }
      A.signs.push({ x: x, y: y - z / 2, r: z * 0.55, o: q }); return true;
    }
    // a small round sign with a name beside it (right, else left, else below)
    function sign(q, named, own) {
      if (on && on.key === q.key && q !== on) return; if (q.tier === 0 && RP.Icons.art(q.key) && drawn(q, named)) return; var x = X(q.x), y = Y(q.z), r = (q === on ? 13 : q.tier === 0 ? 9 : 8) * U; if (out(x, y, 20)) return; var n = A.words(q)[0] + (q.sort === 'y' ? ', ' + RP.t('closed') : ''), f = (q === on ? 15 : 13) * U, m = 0, ok = false, side = 0;
      if (named) {
        c.font = '600 ' + f + 'px ' + HK; m = c.measureText(n).width; var a = f * 0.62, T = [[x - r - 2, y - Math.max(r, a), x + r + m + 9, y + Math.max(r, a)], [x - r - m - 9, y - Math.max(r, a), x + r + 2, y + Math.max(r, a)], [x - m / 2 - 3, y - r, x + m / 2 + 3, y + r + f * 1.25]];
        for (side = 0; side < 3 && !ok; side++) ok = free(T[side]); if (ok) side--; else if (q === on) { ok = true; side = 0; }
      }
      if (!ok && own && !free([x - r, y - r, x + r, y + r])) { c.beginPath(); c.arc(x, y, 3.4 * U, 0, 6.2832); c.fillStyle = '#ffd9ae'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#10151b'; c.stroke(); A.signs.push({ x: x, y: y, r: 9, o: q }); return; }
      if (!ok && !own && (q.tier !== 0 && q.tier !== 1 && q.sort !== 'y' || !free([x - r, y - r, x + r, y + r]))) return;
      var no = q.sort === 'y'; RP.Icons.mark(c, own || A.icon(q), x, y, r, no ? { back: '#c9433b', ink: '#fff', ring: '#10151b' } : q === on ? { back: '#ffd9ae', ink: '#17202a', ring: '#10151b' } : { back: '#18222c', ink: '#ffd9ae', ring: 'rgba(255,217,174,.55)' });
      if (ok && named) { c.font = '600 ' + f + 'px ' + HK; c.textAlign = side === 0 ? 'left' : side === 1 ? 'right' : 'center'; text(c, n, side === 0 ? x + r + 5 : side === 1 ? x - r - 5 : x, side === 2 ? y + r + f * 0.68 : y + 0.5, no ? '#ffb4ac' : '#ffe3c2'); c.textAlign = 'center'; }
      A.signs.push({ x: x, y: y, r: r + 7, o: q });
    }
    function stop(q) {
      var x = X(q[2]), y = Y(q[3]); if (out(x, y, 30)) return; var L = q[1], r = 6.8 * U, m = L.length * r * 2.05, o = { key: 'u' + q[0] + q[2], sort: 'u', name: q[0], line: '', x: q[2], z: q[3], lines: L };
      if (s > 0.5 && free([x - m / 2 - 2, y - r - 1, x + m / 2 + 2, y + r + 1])) {
        A.bullets(c, L, x - m / 2 + r, y, r); A.signs.push({ x: x, y: y, r: Math.max(12, m / 2), o: o });
        if (s > 1.05) { c.font = '500 ' + 12 * U + 'px ' + HK; m = c.measureText(q[0]).width; if (free([x - m / 2, y + r + 2, x + m / 2, y + r + 16 * U])) text(c, q[0], x, y + r + 9 * U, '#eef0ec'); }
      } else if (free([x - 4, y - 4, x + 4, y + 4])) { c.beginPath(); c.arc(x, y, (s > 0.5 ? 3.6 : 2.7) * U, 0, 6.2832); c.fillStyle = '#eef0ec'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#10171e'; c.stroke(); A.signs.push({ x: x, y: y, r: 10, o: o }); }
    }
  };
  A.bullets = function (c, L, x, y, r) { c.textAlign = 'center'; c.font = '700 ' + r * 1.45 + 'px ' + HK; for (var i = 0; i < L.length; i++) { var q = LINE[OF[L[i]]] || LINE[8]; c.beginPath(); c.arc(x + i * r * 2.05, y, r, 0, 6.2832); c.fillStyle = q[0]; c.fill(); c.fillStyle = q[1] ? '#10151b' : '#fff'; c.fillText(L[i], x + i * r * 2.05, y + r * 0.08); } };
  A.lineColor = function (l) { var q = LINE[OF[l]] || LINE[8]; return [q[0], q[1] ? '#10151b' : '#fff']; };

  // names along the streets, every so often, wherever you look; first the avenues, then the rest
  var GAP = 430, seen = {};
  function streets(v, free, main) {
    var c = v.c, s = v.s, U = v.U, count = 0, i; if (main) seen = {}; if (s < 0.13) return; c.textAlign = 'center';
    for (i = 0; i < runs.length && count < 260; i++) {
      var r = runs[i], top = r.rank > 33; if (top !== main) continue; if (r.x0 > v.x1 || r.x1 < v.x0 || r.z0 > v.z1 || r.z1 < v.z0) continue; if (r.rank < 33 && s < 0.4 || r.rank < 16 && s < 0.62 || r.rank < 10 && s < 1) continue;
      var f = (top ? s > 0.6 ? 14 : 12.5 : s > 1.6 ? 13.5 : 12) * U; c.font = (top ? '600 ' : '500 ') + f + 'px ' + HK; var tw = c.measureText(r.n).width, half = (tw / 2 + 5) / s, gap = Math.max(GAP / s, half * 3), n = Math.max(1, Math.floor(r.L / gap)), step = r.L / n; if (r.L < half * 2) continue;
      for (var k = 0; k < n; k++) for (var tries = 0; tries < 3; tries++) {
        var at = step * (k + 0.5) + [0, 0.27, -0.27][tries] * step; at = M.clamp(at, half, r.L - half); along(r, at, a1); var x = v.X(a1.x), y = v.Y(a1.z); if (x < -tw / 2 || y < -tw / 2 || x > v.w + tw / 2 || y > v.h + tw / 2) continue;
        along(r, at - half, a1); along(r, at + half, a2); var dx = a2.x - a1.x, dz = a2.z - a1.z, d = Math.hypot(dx, dz); if (d < half * 1.96) continue; var a = Math.atan2(dz, dx); if (a > Math.PI / 2 + 0.02) a -= Math.PI; else if (a <= -Math.PI / 2 + 0.02) a += Math.PI; x = v.X((a1.x + a2.x) / 2); y = v.Y((a1.z + a2.z) / 2);
        var ca = Math.cos(a), sa = Math.sin(a), was = seen[r.n]; if (was && was.some(function (q) { return Math.hypot(q[0] - x, q[1] - y) < 240; })) break;
        // (a slanting name is several small boxes, so that it doesn't keep the whole square to itself)
        var m = Math.max(1, Math.ceil(tw / (f * 1.6) * Math.min(1, Math.abs(ca * sa) * 4))), B = [], g; for (g = 0; g < m; g++) { var u = ((g + 0.5) / m - 0.5) * tw, ex = Math.abs(ca) * tw / m / 2 + Math.abs(sa) * f * 0.6 + 1, ey = Math.abs(sa) * tw / m / 2 + Math.abs(ca) * f * 0.6 + 1; B.push([x + ca * u - ex, y + sa * u - ey, x + ca * u + ex, y + sa * u + ey]); }
        if (!free(B, true)) continue; (seen[r.n] = was || []).push([x, y]); c.save(); c.translate(x, y); c.rotate(a); text(c, r.n, 0, 0.5, top ? '#ffffff' : 'rgba(238,240,236,.9)', 3.4); c.restore(); count++; break;
      }
    }
  }

  // ------------------------------------------------------------------ the search
  var NUM = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, primera: 1, segunda: 2, tercera: 3, cuarta: 4, quinta: 5, sexta: 6, septima: 7, octava: 8, novena: 9, decima: 10 }, WORD = { street: 'st', avenue: 'ave', av: 'ave', avenida: 'ave', place: 'pl', square: 'sq', plaza: 'plaza', west: 'w', east: 'e', south: 's', north: 'n', oeste: 'w', este: 'e', boulevard: 'blvd', drive: 'dr', road: 'rd', saint: 'st', lane: 'ln', bway: 'broadway', bdwy: 'broadway', cpw: 'central park w', cps: 'central park s', pas: 'park ave s', plz: 'plaza', pennsylvania: 'penn', theatre: 'theater', lex: 'lexington', aves: 'ave', avs: 'ave', '1ra': '1', '2da': '2', '3ra': '3', '4ta': '4', '5ta': '5', '6ta': '6', '7ma': '7', '8va': '8', '9na': '9', '10ma': '10', the: '', of: '', de: '', la: '', el: '', los: '', las: '', calle: '' };
  function norm(q) { return q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’.]/g, '').replace(/\bav(e|enue|enida)? (of the|de las) americas/, '6 ave').replace(/\bmac dougal/, 'macdougal').replace(/\bdewitt/, 'de witt').replace(/\bla guardia/, 'laguardia').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').map(function (w) { var m = /^(\d+)(st|nd|rd|th|a)$/.exec(w); return m ? m[1] : NUM[w] || (w in WORD ? WORD[w] : w); }).filter(Boolean).join(' '); }
  A.norm = norm;
  // what people call them: found, never shown. The map answers with our own name (tools/map/also.txt)
  var ALSO = { battery: 'battery park', moma: 'moma', met: 'met|met museum of art', library: 'new york public library nypl', stockExchange: 'nyse new york stock exchange', hudsonYards: 'vessel', garden: 'msg', worldTrade: 'freedom tower wtc', unitedNations: 'un united nations headquarters', naturalHistory: 'american museum of natural history amnh', washingtonArch: 'washington square park', metLife: 'park avenue tower over grand central', grandCentral: 'grand central station', liberty: 'lady liberty', jefferson: 'jefferson market', guggenheim: 'the guggenheim', brooklynBridge: 'brooklyn bridge', manhattanBridge: 'manhattan bridge', williamsburgBridge: 'williamsburg bridge', memorial: '9 11 memorial|ground zero', katz: 'katzs delicatessen', bigStore: 'macys herald square', plaza: 'plaza hotel|plaza', rockefeller: 'fao schwarz|top of the rock observation deck|rockefeller plaza|30 rock|30 rockefeller plaza', gm: 'apple store fifth avenue cube', fifth727: 'tiffanys tiffany and co', fifth725: 'trump tower', strand: 'strand bookstore', broadway26: 'charging bull wall street bull', bedford90: 'friends apartment building', firehouse8: 'ghostbusters firehouse hook and ladder 8', sullivan: 'ed sullivan theater late show', musicHall: 'radio city music hall', saks: 'saks fifth avenue', bergdorf: 'bergdorf goodman', bloomingdale: 'bloomingdales', waldorf: 'waldorf astoria hotel', chelseaHotel: 'chelsea hotel', a200west75street: 'beacon theatre', russ: 'russ and daughters', mcsorley: 'mcsorleys old ale house', cooper: 'cooper union', sardi: 'sardis', newAmsterdam: 'new amsterdam theatre', a8955avenue: 'frick collection', a10485avenue: 'neue galerie', morgan: 'morgan library', a1393lexingtonavenue: '92nd street y 92y', r103: 'nintendo store', r82: 'lego store', r75: 'american girl store', seagram: 'seagram building', lever: 'lever house', citigroup: 'citigroup center', park432: '432 park avenue', west57_111: 'steinway tower', west57_217: 'central park tower', vanderbilt1: 'one vanderbilt summit', puck: 'puck building', bobst: 'nyu bobst library', r1627: 'new school', paramountPlaza: 'gershwin theatre wicked', r149: 'al hirschfeld theatre', fifth200: 'eataly', r737: 'harry potter store', fraunces: 'fraunces tavern', fedReserve: 'federal reserve gold', chinaPell: 'nom wah tea parlor dim sum', hudson30: 'the edge observation deck sky deck' },
    // (houses without a name here: the map answers with the address. From tools/map/also.txt)
    AT = [['minetta tavern', '113 MacDougal St', 'h', 390, 3331], ['cafe wha', '115 MacDougal St', 'h', 391, 3312], ['the bitter end', '147 Bleecker St', 'h', 583, 3431], ['pearl river mart', '477 Broadway', 'h', 872, 4141], ['the tombs manhattan detention complex', '125 White St', 'h', 1120, 4617], ['grays papaya', '2090 Broadway', 'h', -809, -2150], ['fairway market', '2131 Broadway', 'h', -948, -2386], ['joes pizza', '7 Carmine St', 'h', 249, 3334], ['lombardis pizza', '32 Spring St', 'h', 1204, 3937], ['johns of bleecker pizza', '278 Bleecker St', 'h', 105, 3282], ['magnolia bakery', '401 Bleecker St', 'h', -250, 2932], ['zabars', '2245 Broadway', 's', -1009, -2864], ['levain bakery', '167 W 74th St', 'h', -801, -2351], ['veselka', '144 2nd Ave', 'w', 1438, 2869], ['serendipity 3', '225 E 60th St', 'h', 1312, -1224], ['carbone', '181 Thompson St', 'h', 533, 3502], ['comedy cellar', '117 MacDougal St', 'h', 392, 3305], ['blue note jazz club', '131 W 3rd St', 's', 336, 3249], ['village vanguard', '178 7th Ave S', 's', -10, 2787], ['caffe reggio', '119 MacDougal St', 'h', 392, 3297], ['irving plaza', '17 Irving Pl', 'm', 1038, 2343], ['bowery ballroom', '6 Delancey St', 's', 1444, 3966], ['cbgb', '315 Bowery', 'g', 1288, 3440], ['studio 54', '254 W 54th St', 'x', -217, -713], ['birdland', '315 W 44th St', 'w', -365, 61], ['madame tussauds', '234 W 42nd St', 's', -157, 254], ['rubin museum', '150 W 17th St', 'm', 59, 2224], ['ellens stardust diner', '1650 Broadway', 'w', -64, -469], ['majestic theatre', '245 W 44th St', 'e', -222, 61], ['keens steakhouse', '72 W 36th St', 's', 321, 724]],
    TOO = { 'W 110th St': ['Cathedral Pkwy', 'Central Park N'], 'Fashion Ave': ['7th Ave'], 'West Side Hwy': ['West St', '12th Ave', '11th Ave'], 'West Side Highway': ['West St', '12th Ave', '11th Ave'] };
  // nicknames, and names of companies that the map answers with our own: found, never shown
  var NICK = { bethesda: 'bethesda fountain|angel of the waters', needle: 'cleopatras needle', tavern: 'tavern on the green', sailboats: 'model boat pond|the boat pond', alice: 'alice in wonderland statue|alice statue', jewelStreet: 'diamond district', farley: 'moynihan train hall|moynihan station|penn station', fashionInstitute: 'fit fashion institute of technology', flowersNorthWest: 'flower district', metLifeTower: 'met life tower|metlife tower', columbus10: 'time warner center|deutsche bank center', redSteps: 'tkts|tkts booth', standard: 'standard hotel|the standard high line', spring326: 'ear inn', chelseaPiers: 'chelsea piers', intrepid: 'intrepid|intrepid museum|uss intrepid', brookfield2: 'brookfield place|world financial center', ferry: 'whitehall terminal|staten island ferry terminal', policePlaza: 'police plaza|1 police plaza|one police plaza|police headquarters', stockExchange: 'fearless girl', pierre: 'pierre hotel|the pierre', citigroup: 'citicorp center|citicorp', batteryTunnel: 'brooklyn battery tunnel|hugh l carey tunnel', paleyPark: 'paley park', fiveCorners: 'five points', heli8: 'wall street heliport|downtown heliport', parkZoo: 'the zoo|zoo', reservoir: 'jackie o reservoir|jacqueline kennedy onassis reservoir', eastFerry: '34th street ferry|east 34th street ferry' };
  for (var nk in NICK) ALSO[nk] = (ALSO[nk] ? ALSO[nk] + '|' : '') + NICK[nk];
  // short forms of the quarters, by their English name
  var SHORTQ = { 'Lower East Side': 'les', 'Upper East Side': 'ues', 'Upper West Side': 'uws', 'Financial District': 'fidi wall street district', "Hell's Kitchen": 'hk midtown west', 'Koreatown': 'k town ktown barrio coreano', 'Chinatown': 'barrio chino', 'Little Italy': 'pequena italia', 'Two Bridges': 'dos puentes', 'Meatpacking District': 'mepa', 'Midtown': 'midtown manhattan', 'Greenwich Village': 'the village gv', 'Battery Park City': 'bpc', 'East Village': 'ev', 'West Village': 'wv', 'Stuyvesant Town': 'stuytown stuy town' };
  // words that only say what sort of thing is meant: a stop, a quarter, a corner
  var STOP = /\b(subway|metro|station|stop|estaci[oó]n|parada|subterr[aá]neo|subte)\b/gi, FILL = /\b(neighbou?rhood|barrio(?! chino)|district of|corner of|esquina de|(?:la )?esquina|near|cerca de|at the)\b/gi, TOWN = /[,\s]+(new york( city)?|nueva york|nyc?|manhattan)(,? ?(ny|n\.y\.))?( \d{5})?\s*$/i;
  var index = null, cross = null, said = '';
  function build() {
    index = []; var push = function (n, w, q) { index.push({ k: norm(n), n: n, w: w, q: q }); }; said = es() ? 'es' : 'en';
    Object.keys(by).forEach(function (n) { var L = by[n].filter(function (r) { return A.island((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2) || A.island(r.P[0], r.P[1]); }); if (L.length) push(n, 1, { key: 'a' + n, sort: 'a', name: n, line: '', street: n, runs: L }); });
    A.places.forEach(function (q) { var a = A.words(q)[0]; push(a, q.tier * 0.4, q); if (es() && q.en[0] !== a) push(q.en[0], q.tier * 0.4 + 0.2, q); }); shut.forEach(function (q) { push(A.words(q)[0], 0.6, q); if (es() && q.en[0] !== A.words(q)[0]) push(q.en[0], 0.6, q); if (/^Queensboro/.test(q.en[0])) push('59th street bridge', 0.4, q); if (/^Midtown Tunnel/.test(q.en[0])) push('queens midtown tunnel', 0.4, q); });
    for (var a in ALSO) A.places.forEach(function (q) { if (q.key === a) ALSO[a].split('|').forEach(function (n) { push(n, 0.3, q); index[index.length - 1].also = true; }); });
    AT.forEach(function (o) { push(o[0], 0.4, { key: 'k' + o[1], sort: o[2], name: o[1], line: '', x: o[3], z: o[4], tier: 4 }); });
    for (a in TOO) TOO[a].forEach(function (n) { index.some(function (o) { if (o.n !== n || !o.q.street) return false; push(a, 1, o.q); return true; }); });
    D.stops.forEach(function (q) { if (q[4]) push(q[0], 1.4, { key: 'u' + q[0] + q[2], sort: 'u', name: q[0], line: '', x: q[2], z: q[3], lines: q[1] }); });
    D.names.forEach(function (q) { if (q[0] === 'q' || q[0] === 's' || q[0] === 'i' || q[0] === 'k') { var o = { key: q[0] + q[1], sort: q[0] === 's' || q[0] === 'k' ? 'p' : 'n', name: es() && q[2] || q[1], line: '', x: q[3], z: q[4] }; push(o.name, 0.5, o); if (q[2]) push(es() ? q[1] : q[2], 0.6, o); if (SHORTQ[q[1]]) push(SHORTQ[q[1]], 0.4, o); } });
    D.parks.forEach(function (q) { if (q.n && !/^(park|plaza|garden|playground|triangle|square|strip|mall|lawn)$/i.test(q.n)) push(q.n, 1.2, { key: 'p' + q.n + q.x, sort: 'p', name: q.n, line: '', x: q.x, z: q.z }); });
    index.some(function (o) { if (o.q.sort !== 'p' || o.n !== 'Central Park') return false; ['park', 'parque'].forEach(function (n) { push(n, 0.3, o.q); index[index.length - 1].also = true; }); return true; });   // (the park)
    if (!cross) { cross = []; R.N.forEach(function (n) { if (n.e.length < 2 || !A.island(n.x, n.z)) return; var L = []; n.e.forEach(function (i) { var e = R.E[i], a = e.kind !== 'ramp' && by[nice(e.name)] && nice(e.name); if (a && L.indexOf(a) < 0) L.push(a); }); if (L.length > 1) cross.push({ x: n.x, z: n.z, L: L, k: L.map(norm) }); }); }
  }
  // how well a name answers: 0 the very thing … 4 not at all
  function fit(k, q) { if (k === q) return 0; if (k.indexOf(q) === 0) return k[q.length] === ' ' ? 0.6 : 1; var i = k.indexOf(' ' + q); if (i >= 0) return k.length === i + 1 + q.length || k[i + 1 + q.length] === ' ' ? 1.5 : 2; var w = q.split(' '); if (w.length > 1 && w.every(function (a) { return (' ' + k).indexOf(' ' + a) >= 0; })) return 2.4; return q.length > 3 && k.indexOf(q) >= 0 ? 3 : 4; }
  function near(a, b) { if (Math.abs(a.length - b.length) > 1 || a.replace(/\D/g, '') !== b.replace(/\D/g, '')) return false; var i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a[i] === b[j + 1] && a[i + 1] === b[j]) { i += 2; j += 2; } else if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return e + a.length - i + b.length - j <= 1; }
  // words that ask for a kind of place and not for one of them: the nearest first (being famous counts for about two kilometres). Which sort they mean, when there is one
  var KIND = {}; [['hotel', 'l'], ['church iglesia', 'c'], ['museum museo', 'm'], ['theater theatre teatro show', 'e'], ['restaurant restaurante food comida eat comer', 'f'], ['shop store tienda shopping', 's'], ['park parque', 'p'], ['subway metro station estacion subte train tren', 'u'],
    ['pharmacy farmacia drugstore pizza pizzeria diner cafe coffee bar deli bakery panaderia bank banco library biblioteca school escuela garage taller playground market mercado synagogue sinagoga gym laundry supermarket grocery bookstore', '']].forEach(function (k) { k[0].split(' ').forEach(function (w) { KIND[w] = k[1] || 1; }); });
  var SAME = { drugstore: 'pharmacy', pizzeria: 'pizza', theatre: 'theater' };
  function kinds(q, x, z) {
    var s = KIND[q], out = []; q = SAME[q] || q; index.forEach(function (o) {
      var f = o.q.street ? 4 : s === 'u' ? 4 : fit(o.k, q); if (f >= 3) { if (o.q.sort !== s) return; f = s === 'u' ? 0 : 3; }
      out.push({ s: Math.hypot(o.q.x - x, o.q.z - z) / 2900 + o.w * 0.5 + (f === 3 ? 0.35 : 0) - (o.also && !f ? 0.5 : 0), q: o.q });
    }); return out;
  }
  A.find = function (txt, x, z) {
    if (!D || !txt.trim()) return []; if (!index || said !== (es() ? 'es' : 'en')) build(); var out = [], had = {}, raw = txt, m = /^\s*(?:(?:the|el) )?(?:(?:line|l[ií]nea|train|tren) ([1-7a-z])|([1-7a-z]) (?:line|train|l[ií]nea|tren))\s*$/i.exec(txt);
    // 'L train': its stops, the nearest first
    if (m) { var l = (m[1] || m[2]).toUpperCase(); index.forEach(function (o) { if (o.q.lines && o.q.lines.indexOf(l) >= 0) out.push({ s: Math.hypot(o.q.x - x, o.q.z - z) / 1000, q: o.q }); }); }
    txt = txt.replace(TOWN, ''); var sub = txt.search(STOP) >= 0; if (sub || txt.search(FILL) >= 0) txt = txt.replace(STOP, ' ').replace(FILL, ' '); if (!norm(txt)) { txt = raw; sub = false; }
    var two = txt.trim().split(/\s+(?:and|y|con|with|at|&|\/|@)\s+|\s*[&\/@,]\s*/i).map(norm).filter(Boolean), q = norm(txt);
    if (two.length === 2) {
      cross.forEach(function (n) { var b = 9; n.k.forEach(function (a, i) { n.k.forEach(function (c, j) { if (i !== j) b = Math.min(b, fit(a, two[0]) + fit(c, two[1])); }); }); if (b >= 4) return; var i = 0, j = 1, bb = 9; n.k.forEach(function (a, p) { n.k.forEach(function (c, r) { if (p !== r && fit(a, two[0]) + fit(c, two[1]) < bb) { bb = fit(a, two[0]) + fit(c, two[1]); i = p; j = r; } }); });
        var m = n.L[i] + ' & ' + n.L[j]; out.push({ s: b + Math.hypot(n.x - x, n.z - z) / 20000, q: { key: 'b' + m, sort: 'b', name: m, line: '', x: n.x, z: n.z } }); });
    }
    var many = KIND[norm(raw)] ? kinds(norm(raw), x, z) : []; if (many.length) { out = many; q = ''; two = []; }
    if (two.length !== 2 && !sub) numbered(q).forEach(function (o) { out.push(o); });
    if (q) index.forEach(function (o) { var f = fit(o.k, q); if (f < 4) out.push({ s: f + (o.also && !f ? -1 : 0) + o.w * 0.5 + o.k.length / 200 + (o.q.street ? 0 : Math.min(1, Math.hypot(o.q.x - x, o.q.z - z) / 12000) * 0.01) + (/^\d+$/.test(q) && !o.q.street ? 2 : 0) + (sub && o.q.sort !== 'u' ? 5 : 0), q: o.q }); });
    if (!out.length && q.length > 3) { var qa = q.split(' '); index.forEach(function (o) { var k = o.k.split(' '); if (near(o.k, q) || qa.every(function (a) { return k.some(function (b) { return a === b || a.length > 3 && near(a, b.length > a.length + 1 ? b.slice(0, a.length) : b); }); })) out.push({ s: 5 + o.w * 0.5 + o.k.length / 200, q: o.q }); }); }
    out.sort(function (a, b) { return a.s - b.s; }); var r = [];
    for (var i = 0; i < out.length && r.length < 12; i++) { var o = out[i].q, nm = norm(A.words(o)[0]) + (o.sort === 'u' ? 'u' : ''); if (had[o.key] || r.some(function (b) { return b.nm === nm && Math.hypot(b.x - o.x, b.z - o.z) < 400; })) continue; had[o.key] = 1; o.nm = nm; if (o.street) place(o, x, z); r.push(o); } return r;
  };
  // a street has no middle worth going to: the point of it nearest you
  function place(o, x, z) { var b = 1e9; o.runs.forEach(function (r) { for (var i = 0; i < r.P.length; i += 2) { var d = Math.hypot(r.P[i] - x, r.P[i + 1] - z); if (d < b && A.island(r.P[i], r.P[i + 1])) { b = d; o.x = r.P[i]; o.z = r.P[i + 1]; } } }); }
  // where you can stand to be there: its door, else the curb of the nearest street
  // a subway stop: its way down that is nearest you (js/rooms/subway.js), or null
  A.stairs = function (o) {
    var p = RP.G.player && RP.G.player.pos, b = null, bd = 1e9; if (o.sort !== 'u' || !RP.Subway || !RP.Subway.stops) return null;
    RP.Subway.stops().forEach(function (s) { if (Math.hypot(s.x - o.x, s.z - o.z) > 320 || !s.lines.some(function (l) { return (o.lines || '').indexOf(l) >= 0; })) return; s.ways.forEach(function (w) { var d = Math.hypot(w[0] - o.x, w[1] - o.z); if (d > 260) return; d += p ? Math.hypot(w[0] - p.x, w[1] - p.z) * 0.5 : 0; if (d < bd) { bd = d; b = w; } }); }); return b;
  };
  // doors that aren't on the side of the nearest street (as in js/rooms/daisys.js, longshelf.js and chromediner.js)
  var DOORS = { market: [-675, 2362.5], littleIsland: [-903, 2587], bigStore: [172, 866], strand: [924.5, 2611], empireDiner: [-812.5, 1804.7] };
  A.foot = function (o) {
    var w = A.stairs(o); if (w) return [w[0], w[1]];
    var g = DOORS[o.key] ? { door: DOORS[o.key] } : RP.PLACES[o.key]; if (g && g.door) return [g.door[0], g.door[1]]; var L = R.near(o.x, o.z, 170).filter(function (h) { return h.e.kind !== 'ramp' && h.e.kind !== 'highway' && h.e.kind !== 'deck'; }), h = L[0]; if (!h) return [o.x, o.z]; var p = R.at(h.e, h.s, 0, {}), d = h.d || 1, k = Math.min(d, h.e.w / 2 + 1.5); return [p.x + (o.x - p.x) / d * k, p.z + (o.z - p.z) / d * k];
  };
  RP.on('start', function () { setTimeout(function () { A.load().catch(function () {}); }, 9000); });
})();
