/*
 * Explore: Princeton's campus (see explore/ in README.md).
 *
 * Metres east (x) and north (y) of Nassau Hall. Directions are compass degrees: 0 north, 90 east. For each sight:
 * x, y, r: how close you have to come for its card; go: where the map puts you [x, y, direction, tilt]; fly: the tour's
 * flight past it, as points [x, y, height above the ground] to fly through and to look at.
 *
 * Every fact here was checked against a published page in December 2026 (listed in README.md); the words are our own.
 */
EX.place = {
  id: 'princeton', name: 'Princeton University', short: 'Princeton', lat: 40.3487, noon: 0.73, hours: 16.25, dir: '/explore/princeton/', sets: ['landmarks.js'],
  start: [-20.5, 81, 160, 3], map: [60, -40, 520], bell: [4, -3],
  seasons: [{ id: 'autumn', name: 'Autumn', decl: -10 }, { id: 'summer', name: 'Summer', decl: 21 }, { id: 'spring', name: 'Spring', decl: 9 }],
  // What climbs which walls (vines.js), from published descriptions of each building (listed in README.md). How much of a wall it covers is our guess.
  vines: [
    { n: 'Nassau Hall', kind: 'english', cover: 0.72, face: [340, 40], clear: [[3.14, 11.86, 2.45, 10.6], [3.14, 11.86, 4.1, 2.3]] },
    { n: 'Nassau Hall', kind: 'english', cover: 0.55 },
    { n: 'Morrison Hall', kind: 'english', cover: 0.95, face: [70, 40] },
    { n: 'Morrison Hall', kind: 'english', cover: 0.62 },
    { n: 'Stanhope Hall', kind: 'english', cover: 0.92, face: [340, 40] },
    { n: 'Stanhope Hall', kind: 'english', cover: 0.45 },
    { n: 'East Pyne Hall', kind: 'boston', cover: 0.62 },
    { n: '1879 Hall', kind: 'english', cover: 0.68 },
    { n: 'Whitman College', kind: 'boston', cover: 0.38 },
    { n: 'Henry Hall', kind: 'hydrangea', cover: 0.5, face: [60, 40] },
    { n: 'Foulke Hall', kind: 'hydrangea', cover: 0.42 }
  ],
  prepare: p => { p.vines = EX.place.vines; },
  opening: [
    { from: [[-20, 164, 23.7], [-21.5, 83.1, 2.8], [-9, 52.2, 4.1]], at: [[6, 6, 9], [4, 4, 11], [5, 0, 13]], secs: 24 },
    { from: [[107.9, -45.6, 3], [131.3, -27.9, 7], [142.2, -12.1, 14.1]], at: [[185, 6, 14], [196, 10, 16], [205, 15, 18]], secs: 20 },
    { from: [[-180, -185.2, 35.8], [-155.2, -175, 5.4], [-141, -153.1, 3.5]], at: [[-130, -128, 14], [-131, -128, 10], [-131, -128, 7]], secs: 22 }
  ],
  sights: [
    { id: 'nassau', name: 'Nassau Hall', by: '1756. Robert Smith', x: 3, y: 14, r: 30, go: [-11, 51, 159, 8], fly: { from: [[-40.9, 58.2, 1.8], [-13.2, 50.7, 4.5], [23.4, 56.5, 30]], at: [[0, 4, 8], [5, 2, 11], [8, 0, 13]] },
      text: 'The oldest building here, and for a while the capitol of the country: Congress met inside from June to November 1783. Fire gutted it in 1802 and again in 1855. The stone walls stood both times. A cannonball from the 1777 battle left a scar on the south side. Classes have planted ivy at its foot since the end of the Civil War, each with a small stone to mark it.' },
    { id: 'gate', name: 'FitzRandolph Gate', short: 'FitzRandolph Gate', by: '1905. McKim, Mead & White', x: -26, y: 95, r: 13, go: [-34.6, 117, 160.7, 3], fly: { from: [[-42.7, 123.2, 7.9], [-33.1, 112.2, 3.1], [-26.4, 97, 2.8]], at: [[-24, 90, 4], [-18, 72, 4], [3, 12, 9]] },
      text: 'It is named for Nathaniel FitzRandolph, who gave the first land. It stayed shut on most days until 1970, when that year’s graduates had it opened for good. Students say that anyone who walks out through the middle before they finish won’t graduate.' },
    { id: 'chapel', name: 'University Chapel', by: '1928. Ralph Adams Cram', x: 176, y: -4, r: 34, go: [139.3, -19.1, 69, 9], fly: { from: [[126.6, -23.7, 5.9], [113.7, -30.3, 23], [196, -38, 40]], at: [[190, 4, 12], [200, 10, 14], [212, 14, 15]] },
      text: 'It is 277 feet long and seats nearly 2,000. Cram gave it Pennsylvania sandstone walls with Indiana limestone round the windows. It took the place of a chapel that burned down in 1920.' },
    { id: 'sundial', name: 'Mather Sundial', by: '1907. A copy of the Turnbull Sundial in Oxford', x: 232, y: -18, r: 15, go: [214, -26, 66, 6], fly: { from: [[203.3, -33.9, 6.2], [216.2, -28, 5.1], [225.9, -28.9, 4]], at: [[232, -18, 5], [232, -18, 5], [232, -18, 5.5]] },
      text: 'The first one has stood in Corpus Christi College, Oxford, since the 1580s. This copy was a gift from Sir William Mather. The pelican on top is that college’s emblem. Only seniors were allowed to sit on the steps.' },
    { id: 'pyne', name: 'East Pyne', by: '1897. William Appleton Potter', x: 58, y: -15, r: 20, go: [40, -14, 87, 11], fly: { from: [[18.2, -31.5, 1.8], [36.2, -22, 5.6], [50, -17.1, 3.4]], at: [[64, -12, 14], [66, -12, 14], [80, -8, 5]] },
      text: 'It was built as the university library. The Boston ivy on its brownstone turns red in autumn. John Witherspoon and James McCosh, two of the university’s presidents, stand in niches over the west arch. Walk through it to reach the courtyard, then out through the arch on the far side.' },
    { id: 'firestone', name: 'Firestone Library', by: '1948. O’Connor and Kilham', x: 156, y: 36, r: 24, go: [150.5, 11.4, 5, 8], fly: { from: [[112, 7.9, 9.2], [138.8, 10, 13.2], [175.9, 6, 29.8]], at: [[160, 60, 14], [164, 70, 16], [168, 80, 14]] },
      text: 'Three of its floors are partly under the lawn, so it looks smaller than it is. The shelves run for more than 70 miles.' },
    { id: 'cannon', name: 'Cannon Green', by: 'Buried in 1840', x: 25.5, y: -50, r: 17, go: [33, -63, 330, -4], fly: { from: [[44.2, -65.8, 11.6], [36.4, -61.8, 5], [29.9, -57, 1.8]], at: [[24, -48, 2], [25.5, -50, 0.4], [25.5, -50, 0.4]] },
      text: 'A cannon stands nose down in the middle of the green, with about two feet showing. When Princeton beats both Harvard and Yale at football in one season, there is a bonfire here.' },
    { id: 'whig', name: 'Whig and Clio Halls', by: '1893. Arthur Page Brown', x: 46, y: -92, r: 30, go: [36.1, -61.3, 181, 5], fly: { from: [[50, -52.4, 6], [25.4, -44.1, 8], [28.1, -62, 12]], at: [[62, -90, 6], [46, -98, 6], [26, -110, 6]] },
      text: 'Two marble temples, built for two debating societies that began in the 1760s and argued with each other for 160 years. They merged in 1928. Whig Hall still belongs to the society.' },
    { id: 'alexander', name: 'Alexander Hall', by: '1894. William Appleton Potter', x: -96, y: -52, r: 34, go: [-93.8, -86.3, 357, 8], fly: { from: [[-68, -93.9, 5.8], [-97.4, -96.5, 12], [-128, -84, 22]], at: [[-94, -48, 10], [-97, -46, 11], [-100, -42, 11]] },
      text: 'Heavy round arches in brownstone and granite, from just before everything on campus turned Gothic. About 900 people can sit inside for a concert. J. Massey Rhind carved the figures round the big window.' },
    { id: 'holder', name: 'Holder Hall', by: '1910. Day and Klauder', x: -180, y: -10, r: 26, go: [-175, -21.2, 316, 12], fly: { from: [[-202.7, -28.9, 3.2], [-188.7, -18.9, 9], [-179.4, -18, 22]], at: [[-196, 8, 14], [-206, 10, 20], [-214, 10, 24]] },
      text: 'A quiet court with a cloister and a tower. The FitzRandolph family’s burial ground lay under it, and a tablet in the east arch says so. The weathervanes on the tower are bronze tigers.' },
    { id: 'blair', name: 'Blair Arch', by: '1897. Cope & Stewardson', x: -132, y: -131, r: 24, go: [-143, -164, 19, 9], fly: { from: [[-161, -185.5, 1.8], [-148.9, -167, 7], [-138, -143, 3.4]], at: [[-131, -128, 14], [-131, -128, 10], [-130, -126, 6]] },
      text: 'Trains used to stop at the foot of these steps, so this arch was the front door to the college. The station moved south in 1918. Singing groups like it for the echo.' },
    { id: 'museum', name: 'Art Museum', by: '2025. Adjaye Associates with Cooper Robertson', x: 92, y: -120, r: 34, go: [50, -170, 85, 7], fly: { from: [[31.2, -192.4, 6.3], [40, -158.5, 1.8], [54, -152.4, 5.6]], at: [[92, -186, 8], [96, -172, 8], [104, -160, 8]] },
      text: 'Nine pavilions that lock together around the old paths across campus, so you can cut through the building on your way somewhere else. It opened on October 31, 2025.' },
    { id: 'prospect', name: 'Prospect House', by: '1852. John Notman', x: 234, y: -200, r: 36, go: [240, -236, 352, 6], fly: { from: [[248.8, -250.3, 14], [245.5, -242.9, 5.6], [225.9, -236, 7.8]], at: [[234, -184, 9], [234, -182, 8], [234, -180, 9]] },
      text: 'An Italian villa in a garden. The university’s presidents lived in it from 1878 to 1968, Woodrow Wilson among them. The garden behind it is open to anyone.' },
    { id: 'arch79', name: '1879 Hall', by: 'A gift from the class of 1879', x: 345, y: -111, r: 20, go: [330.5, -118.5, 63, 5], fly: { from: [[308.2, -132.5, 1.8], [322, -123.9, 4.8], [337.1, -114.9, 2.8]], at: [[346, -109, 9], [348, -109, 7], [362, -102, 4]] },
      text: 'Its arch opens on to Prospect Avenue and the eating clubs. Look for the carvings: one of them is a monkey with a camera.' },
    { id: 'robertson', name: 'Robertson Hall and the Fountain of Freedom', short: 'Robertson Hall', by: '1966. Minoru Yamasaki', x: 384, y: 0, r: 30, go: [373, 24, 152, 4], fly: { from: [[350, 30, 6], [368, 26, 5], [396.6, 27.2, 12]], at: [[386, -14, 6], [392, -20, 6], [398, -26, 6]] },
      text: 'Fifty-eight tapering columns hold up the top floor. Yamasaki went on to design the World Trade Center. James FitzGerald cast the bronze fountain in front of it.' },
    { id: 'lewis', name: 'Lewis Library', by: '2008. Frank Gehry', x: 552, y: -260, r: 36, go: [523.1, -234, 136, 7], fly: { from: [[503.7, -260.4, 8.2], [525.6, -249.9, 18.4], [566.1, -221.9, 24.2]], at: [[552, -276, 12], [562, -278, 13], [574, -278, 12]] },
      text: 'A science library folded out of brick, glass, stucco and stamped steel. Its tower is 105 feet tall.' },
    { id: 'fine', name: 'Fine Hall', by: '1970. Warner, Burns, Toan & Lunde', x: 560, y: -326, r: 34, go: [533.7, -344.5, 69, 24], fly: { from: [[516.1, -363.2, 10], [522.1, -350, 25.8], [530, -318, 48.2]], at: [[560, -336, 24], [561, -336, 32], [562, -336, 40]] },
      text: 'The mathematics department. Ten floors of tower stand on three more, which makes it the easiest thing to steer by on this side of campus. It is named for Henry Burchard Fine, who built the department up.' },
    { id: 'cleveland', name: 'Cleveland Tower', by: '1913. Ralph Adams Cram', x: -440, y: -912, r: 40, go: [-416, -927, 306, 20], fly: { from: [[-396, -950, 12], [-408, -926, 30], [-428, -872, 48]], at: [[-445, -904, 26], [-445, -904, 32], [-446, -905, 36]] },
      text: 'The tower of the Graduate College, 173 feet high, is a memorial to President Grover Cleveland. There is a carillon of 67 bells near the top.' }
  ]
};
