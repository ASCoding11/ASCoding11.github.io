/*
 * Explore: the University of Chicago's campus (see explore/ in README.md).
 *
 * Metres east (x) and north (y) of the middle of the Main Quadrangles. Directions are compass degrees: 0 north, 90 east.
 * For each sight: x, y, r: how close you have to come for its card; go: where the map puts you [x, y, direction, tilt];
 * fly: the tour's flight past it, as points [x, y, height above the ground] to fly through and to look at.
 *
 * Every fact here was checked against a published page in December 2026 (listed in README.md); the words are our own.
 */
EX.place = {
  id: 'chicago', name: 'University of Chicago', short: 'Chicago', lat: 41.7886, noon: 0.61, hours: 15.75, dir: '/explore/chicago/', sets: ['landmarks.js'],
  start: [9, -152, 0, 8], map: [100, 100, 760], bell: [233, 3],
  seasons: [{ id: 'autumn', name: 'Autumn', decl: -10 }, { id: 'summer', name: 'Summer', decl: 21 }, { id: 'spring', name: 'Spring', decl: 9 }],
  opening: [
    { from: [[9.6, -178, 1.8], [11.2, -151.5, 4.8], [9.1, -122.1, 19.8]], at: [[9, -69, 14], [9, -69, 17], [9, -69, 20]], secs: 24 },
    { from: [[185.4, -98.2, 2.3], [195.5, -82.2, 17.3], [220.3, -75.9, 26.1]], at: [[222, -20, 18], [224, -6, 24], [228, 4, 30]], secs: 22 },
    { from: [[-6, 330, 6.3], [0.9, 314, 3.1], [1.5, 297.6, 2.2]], at: [[1.75, 292, 7], [2, 280, 3], [6, 262, 1]], secs: 20 }
  ],
  sights: [
    { id: 'gate', name: 'Cobb Gate', by: '1897. Henry Ives Cobb', x: 1.75, y: 292.5, r: 20, go: [2, 318, 180, 10], fly: { from: [[-14, 330, 5], [0, 311, 3], [2, 297.6, 2.4]], at: [[1.75, 292, 8], [1.75, 286, 4], [6, 262, 1.5]] },
      text: 'Stone creatures climb its gable, and students tell a story about them. The ones at the foot are the admissions officers, keeping people out. Above them the first, second and third years scramble upward, and a fourth year sits at the very top. Nobody has found any of that in the architect’s drawings.' },
    { id: 'pond', name: 'Botany Pond', by: '1902. John C. Olmsted with John M. Coulter', x: 23, y: 257, r: 20, go: [17, 240, 20, -6], fly: { from: [[-4.8, 268.2, 4.6], [2.7, 247.3, 3.3], [24, 240, 2.4]], at: [[20, 258, 1], [22, 257, 0.5], [26, 260, 0.5]] },
      text: 'Coulter, a botany professor, wanted a laboratory he could keep outdoors. The class of 1922 raised $900 for the stone bridge, which took the place of a wooden one. The pond was rebuilt and opened again in 2024, with stepped boulders so that ducklings can climb out.' },
    { id: 'quad', name: 'Main Quadrangles', by: 'Planned by Henry Ives Cobb', x: 3, y: 110, r: 38, go: [3, 142, 180, 3], fly: { from: [[4.1, 209.9, 4.1], [-1.9, 155.4, 4.9], [3.8, 110, 23.9]], at: [[4, 110, 4], [6, 40, 8], [8, -60, 12]] },
      text: 'Six smaller courts lock together around this big one, all in gray limestone. Cobb took Oxford and Cambridge as his pattern, though the university was brand new. Its first building, over on the west side, opened for classes on October 1, 1892.' },
    { id: 'bond', name: 'Bond Chapel', by: '1926. Coolidge & Hodgdon', x: -61, y: 8, r: 38, go: [-95.5, 5.6, 85, 9], fly: { from: [[-87, -36, 3], [-86.6, -8.3, 2], [-85.9, 22, 11.7]], at: [[-76, 8, 8], [-70, 8, 8], [-66, 8, 8]] },
      text: 'A small chapel for the Divinity School, joined to Swift Hall next door by a stone cloister. It remembers Joseph Bond, a trustee of the seminary that the Divinity School grew out of. For its size it is full of stone carving and stained glass.' },
    { id: 'harper', name: 'Harper Memorial Library', short: 'Harper Library', by: '1912. Shepley, Rutan & Coolidge', x: 9, y: -69, r: 87, go: [-32, -142, 28, 11], fly: { from: [[-46.3, -149, 17], [-14.3, -149.8, 18], [30, -132, 26.3]], at: [[-8, -70, 16], [9, -69, 20], [16, -69, 24]] },
      text: 'It was built in memory of the first president, William Rainey Harper. The two towers don’t match: the west one follows King’s College in Cambridge, the east one Christ Church in Oxford. In March 1911, half built, the west tower fell down. None of the 25 men at work was badly hurt.' },
    { id: 'midway', name: 'Midway Plaisance', by: 'Planned in 1871 by Olmsted & Vaux', x: 65, y: -198, r: 40, go: [63.5, -216.6, 340, 4], fly: { from: [[129.1, -231.2, 5.1], [106.3, -221.9, 21], [39.9, -226, 34.1]], at: [[70, -198, 1], [62, -194, 1], [40, -130, 8]] },
      text: 'In 1893 this strip of park was the noisy side of the World’s Columbian Exposition, full of rides, restaurants and pretend villages. The first Ferris wheel stood right here, where the ice rink is. It was 264 feet tall, each of its 36 cars held 60 people, and a ride of two turns cost 50 cents.' },
    { id: 'linne', name: 'Carl von Linné Monument', short: 'Linné', by: '1891. After Frithiof Kjellberg', x: 8, y: -119.4, r: 28, go: [-4, -125, 58, 9], fly: { from: [[-13.9, -132.1, 2.9], [-10.9, -117.9, 4.8], [-4.1, -103, 3.9]], at: [[8, -119, 6], [8, -119, 6], [8, -119, 7]] },
      text: 'The Swedish botanist who gave plants and animals their two-part names. Chicago’s Swedes raised more than $18,000 for this copy of a statue in Stockholm. It stood in Lincoln Park until 1976, when it came here in time for a visit from the king of Sweden.' },
    { id: 'rockefeller', name: 'Rockefeller Memorial Chapel', short: 'Rockefeller Chapel', by: '1928. Bertram Grosvenor Goodhue', x: 220.5, y: -7, r: 46, go: [195.8, -78.9, 20, 15], fly: { from: [[174.9, -75.7, 4.2], [196, -71.9, 14.6], [231.9, -69.9, 32.1]], at: [[221, -30, 14], [224, -10, 24], [230, 2, 36]] },
      text: 'It weighs 32,000 tons and stands on 56 concrete piers that go down 80 feet to rock. Steel holds up only the roof and the bells. There are 72 of those, 100 tons of bronze, and in term time someone climbs the tower twice a day to play them.' },
    { id: 'isac', name: 'Institute for the Study of Ancient Cultures', short: 'Ancient Cultures', by: '1931. Mayers, Murray & Phillip', x: 183, y: 68, r: 58, go: [141, 40.5, 55, 8], fly: { from: [[129.4, 30.4, 3.9], [136, 62, 15.1], [132, 104, 17]], at: [[170, 60, 8], [176, 64, 8], [184, 70, 8]] },
      text: 'A museum of the ancient Middle East. James Henry Breasted started the institute in 1919 and moved it in here in 1931. It owns about 350,000 things, most of them dug up by its own archaeologists between the 1920s and the 1940s, and some 5,000 are on show.' },
    { id: 'saieh', name: 'Saieh Hall', by: '1928. Riddle & Riddle', x: 201, y: 141, r: 52, go: [226, 99, 324, 10], fly: { from: [[150.1, 104, 4.3], [176, 100, 12], [214, 102, 24]], at: [[196, 140, 12], [204, 140, 16], [212, 140, 22]] },
      text: 'Built for the Chicago Theological Seminary, and for years the Seminary Co-op bookstore was in here too. The university bought it in 2008. It is now the home of the economics department.' },
    { id: 'robie', name: 'Robie House', by: '1910. Frank Lloyd Wright', x: 312, y: 135, r: 30, go: [296, 110.5, 33, 4], fly: { from: [[281.3, 103.4, 3], [290, 103.9, 3.6], [333.6, 101, 6]], at: [[306, 134, 5], [312, 134, 5], [318, 134, 5]] },
      text: 'Everything about it runs sideways: the roofs that sail out past the walls on hidden steel, the long bands of colored glass, even the bricks, which are extra thin. Its owners meant to pull it down in 1941 and again in 1957. Wright, by then 90, came back and stood up for it himself.' },
    { id: 'booth', name: 'Booth School, Harper Center', short: 'Harper Center', by: '2004. Rafael Viñoly', x: 342, y: 36, r: 60, go: [276, 103, 139, 6], fly: { from: [[276.3, 107.4, 4.1], [273.8, 70.5, 9], [275.9, 6, 29.8]], at: [[320, 60, 8], [330, 40, 10], [345, 36, 14]] },
      text: 'The business school has Robie House across one street and Rockefeller Chapel across the other, and it borrows from both. The long level roofs come from the house. Inside, a glass garden six floors high rises to steel ribs that meet in Gothic points.' },
    { id: 'noyes', name: 'Ida Noyes Hall', by: '1916. Shepley, Rutan & Coolidge', x: 342, y: -46, r: 54, go: [344, -96, 350, 10], fly: { from: [[292, -107.9, 17.1], [336.2, -109.8, 20.5], [380, -102, 25]], at: [[330, -50, 8], [342, -50, 8], [350, -48, 9]] },
      text: 'LaVerne Noyes paid for it in memory of his wife, Ida. It began as a gym and a meeting place for the women of the university. The old gym has been a movie theater since 1987, and it is where Doc Films shows its films.' },
    { id: 'mitchell', name: 'Mitchell Tower and Hutchinson Court', short: 'Mitchell Tower', by: '1903. Shepley, Rutan & Coolidge', x: 97, y: 285, r: 53, go: [126, 326, 215, 20], fly: { from: [[145.9, 315.9, 3.5], [127, 326.4, 12.6], [98, 328, 30]], at: [[108, 298, 16], [107, 298, 24], [107, 298, 30]] },
      text: 'The tower copies one that Magdalen College in Oxford finished in 1509, and the dining hall beside it copies Christ Church. Teams of ringers still pull the ropes up there by hand. They were banned in 1911, after complaints about the noise, and allowed again in the 1960s.' },
    { id: 'regenstein', name: 'Regenstein Library', by: '1970. Skidmore, Owings & Merrill', x: -20, y: 401, r: 74, go: [22, 322, 336, 8], fly: { from: [[60, 318, 5], [25, 315.7, 9.9], [-30, 306, 34]], at: [[0, 370, 12], [-10, 380, 14], [-20, 400, 12]] },
      text: 'It looks like raw concrete, but the walls are limestone, cut with deep upright grooves. Two of its seven floors are underground. The football stadium, Stagg Field, stood on this block before it.' },
    { id: 'mansueto', name: 'Mansueto Library', by: '2011. Helmut Jahn', x: -97, y: 374, r: 38, go: [-120.1, 333.4, 29, 3], fly: { from: [[-127.8, 325.9, 2.6], [-111.9, 326, 4.9], [-84, 318.2, 19.8]], at: [[-97, 366, 3], [-97, 370, 3], [-97, 376, 1]] },
      text: 'A reading room under a bubble of glass, with the books below you. They sit in metal bins on racks 50 feet high, with room for 3.5 million of them. Ask for one and a robot crane brings up its bin within minutes.' },
    { id: 'nuclear', name: 'Nuclear Energy', by: '1967. Henry Moore', x: -112, y: 432.3, r: 20, go: [-125, 434, 97, 4], fly: { from: [[-134, 436, 3], [-126, 422, 2.4], [-110, 418, 3]], at: [[-112, 432, 2.4], [-112, 432, 2.4], [-112, 432, 2.4]] },
      text: 'On December 2, 1942, at 3:25 in the afternoon, Enrico Fermi’s team started the first controlled nuclear chain reaction here, in a squash court under the stands of the football field. It couldn’t have lit a light bulb. Moore’s bronze is part skull and part mushroom cloud, with something like a cathedral underneath.' },
    { id: 'ratner', name: 'Ratner Athletics Center', short: 'Ratner Center', by: '2003. César Pelli', x: -190, y: 612, r: 60, go: [-141, 522, 310, 8], fly: { from: [[-130, 510, 5.2], [-160, 510, 17.8], [-214, 506, 32]], at: [[-190, 570, 10], [-196, 575, 12], [-200, 590, 12]] },
      text: 'The roofs hang on cables from five masts that reach 100 feet up. Under one of them is a pool 50 meters long.' },
    { id: 'law', name: 'Law School', by: '1959. Eero Saarinen', x: 54, y: -350, r: 34, go: [40, -322, 166, 5], fly: { from: [[17.2, -307.2, 1.8], [47.3, -314, 5], [76.8, -309.9, 14.1]], at: [[54, -390, 10], [54, -396, 11], [54, -396, 12]] },
      text: 'Saarinen folded the library’s glass walls like a paper fan, his answer to the pointed gables next door. The pool has no rim: drain it and it is a plaza. Antoine Pevsner made the bronze that stands beside it.' },
    { id: 'logan', name: 'Logan Center for the Arts', short: 'Logan Center', by: '2012. Tod Williams Billie Tsien', x: -331, y: -363, r: 60, go: [-378, -297.5, 122, 14], fly: { from: [[-383.4, -297.5, 2], [-378, -330, 18], [-374, -392, 44]], at: [[-326, -334, 24], [-325, -334, 32], [-325, -334, 40]] },
      text: 'Eleven floors of studios, stages and practice rooms, faced in long thin slabs of stone. There is a concert hall with 474 seats, and another place to perform up at the top.' },
    { id: 'ihouse', name: 'International House', by: '1932. Holabird & Root', x: 737, y: -40, r: 56, go: [701.4, -90.5, 33, 14], fly: { from: [[666.2, -91.5, 2.1], [704.4, -99.9, 14], [752, -94, 30]], at: [[730, -40, 14], [738, -40, 20], [744, -40, 26]] },
      text: 'John D. Rockefeller Jr. paid for it so that students from different countries would live under one roof and get to know each other. It is one of 19 International Houses around the world, and students still live here.' }
  ]
};
