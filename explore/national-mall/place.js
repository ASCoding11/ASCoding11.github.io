/*
 * Explore: the west end of the National Mall in Washington (see explore/ in README.md).
 *
 * Metres east (x) and north (y) of a point in the middle of the Reflecting Pool. Directions are compass degrees: 0 north, 90 east.
 * For each sight: x, y, r: how close you have to come for its card; go: where the map puts you [x, y, direction, tilt];
 * fly: the tour's flight past it, as points [x, y, height above the ground] to fly through and to look at.
 *
 * Every fact here was checked against a published page in December 2026 (listed in README.md); the words are our own.
 */
(function () {
  'use strict';
  // the shore of the Tidal Basin, roughly: the cherry trees stand along it
  const SHORE = [[113, -1054], [169, -1038], [200, -999], [120, -718], [71, -667], [-104, -573], [-147, -516], [-159, -453], [-129, -393], [-73, -351], [141, -321], [160, -263], [135, -223], [215, -170], [337, -168], [424, -216], [425, -238], [397, -263], [398, -290], [486, -367], [532, -473], [574, -496], [652, -495], [727, -532], [785, -602], [835, -719], [818, -752], [765, -769], [686, -832], [538, -800], [445, -822], [425, -852], [409, -955], [386, -988], [250, -1020]];
  const shore = (x, y) => { let m = 1e9; for (let i = 1; i < SHORE.length; i++) { const p = SHORE[i - 1], q = SHORE[i], dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(p[0] + dx * t - x, p[1] + dy * t - y)); } return m; };
  const cherry = (x, y, h) => h < 15 && x > -230 && x < 900 && y < -140 && y > -1080 && shore(x, y) < (h < 11 ? 46 : 26);
  const jones = (x, y) => Math.hypot(x - 278, y + 140) < 60;

  EX.place = {
    id: 'national-mall', name: 'National Mall', short: 'National Mall', lat: 38.8894, noon: 1.2, hours: 16.5, dir: '/explore/national-mall/', sets: ['landmarks.js', 'around.js'],
    far: 5200, haze: 0.5, mirror: true, statues: true, start: [-627, -14.2, 90, -4], map: [40, -330, 1900],
    surfaces: ['yule', 'smooth', 'black', 'names', 'lattice', 'rubble', 'pale', 'steel'], without: ['sand', 'clap', 'shingle'],
    // cherries round the Tidal Basin, elms beside the Reflecting Pool, and hardly a pine anywhere
    kind: (x, y, h, r) => { if (cherry(x, y, h) || jones(x, y)) return 3; if (x > -500 && x < 150 && Math.abs(y + 5) > 18 && Math.abs(y + 5) < 95 && h > 9) return 1; const k = EX.flora.kindOf(x, y, h, r); return k === 4 ? (h < 10 ? 3 : 2) : k; },
    tone: (x, y, k) => k === 3 && (cherry(x, y, 9) || jones(x, y)) ? 'cherry' : undefined,
    // inside the two temples, and the floodlights that come on at dusk
    rooms: [
      { box: [-668, -633.66, -36, 7.6], h: [14, 34], dark: 0.16, way: [-634, -14.2], reach: 16, lamp: [-645, -14.2, 31, 1.5, 16] },
      { disc: [532.5, -892.3, 17.4], h: [5.2, 35], dark: 0.42, way: [532.5, -876], reach: 16, lamp: [532.5, -881, 22, 1.5, 15] },
      { disc: [-647, -14, 52], h: [7, 40], flood: [0.24, 0.5], reach: 14 },
      { disc: [646, 8.4, 20], h: [9.5, 182], flood: [0.34, 0.55], reach: 7 },
      { disc: [532.5, -892.3, 34], h: [4, 40], flood: [0.25, 0.6], reach: 9 },
      { disc: [189, 0, 74], h: [-2.4, 13], flood: [0.16, 0.6], reach: 12 },
      { disc: [-139, -346, 26], h: [-1, 9.6], flood: [0.30, 0.6], reach: 9 },
      { disc: [-436, -180, 36], h: [-1, 4.5], flood: [0.13, 0.5], reach: 12 },
      { disc: [-69, -200.4, 13], h: [1, 14], flood: [0.26, 0.6], reach: 5 }
    ],
    seasons: [{ id: 'spring', name: 'Spring', decl: 5 }, { id: 'summer', name: 'Summer', decl: 21 }, { id: 'autumn', name: 'Autumn', decl: -10, noon: 0.89 }],
    opening: [
      { from: [[-420, -14, 2.2], [-505, -14.1, 5], [-572, -14.2, 11]], at: [[-647, -14.2, 16], [-647, -14.2, 18], [-647, -14.2, 19]], secs: 24 },
      { from: [[-560, -14, 14], [-380, -8, 9], [-160, -5, 16]], at: [[646, 8, 60], [646, 8, 70], [646, 8, 80]], secs: 26 },
      { from: [[392, -690, 5], [440, -742, 6], [486, -778, 9]], at: [[532, -892, 14], [532, -892, 16], [532, -892, 17]], secs: 24 }
    ],
    sights: [
      { id: 'lincoln', name: 'Lincoln Memorial', by: '1922. Henry Bacon; statue by Daniel Chester French', x: -647.4, y: -14.2, r: 70, go: [-560, -14.2, 270, 8], fly: { from: [[-490, 34, 5], [-520, 4, 9], [-596, -14.2, 17]], at: [[-647, -14, 14], [-647, -14.2, 16], [-655, -14.2, 11]] },
        text: 'Go up and in. Lincoln is 19 feet high and just as wide, put together from 28 pieces of Georgia marble; if he stood up he would be 28 feet tall. Outside there are 36 columns, one for each state at the time he died. On these steps in 1963 Martin Luther King Jr. told the crowd about his dream.' },
      { id: 'pool', name: 'Reflecting Pool', by: '1920s. Henry Bacon', x: -390, y: -5, r: 92, go: [-481, -5, 90, 1], fly: { from: [[-470, -5, 3.4], [-330, -5, 2.6], [-150, -5, 7]], at: [[646, 8, 40], [646, 8, 60], [646, 8, 80]] },
        text: 'It was dug in the 1920s on marshland, with nothing under it to hold it up, and it sank and leaked. By the end it was losing half a million gallons a week. It was rebuilt by 2012, shallower, with water from the Tidal Basin instead of the tap, and in 2026 its floor was coated dark blue.' },
      { id: 'wwii', name: 'World War II Memorial', by: '2004. Friedrich St. Florian', x: 189, y: 0, r: 68, go: [226, 14, 262, 4], fly: { from: [[262, -34, 12], [228, 26, 9], [176, 48, 7]], at: [[189, 0, 1], [178, 0, 1], [152, 0, 2]] },
        text: 'Fifty-six granite pillars stand in a ring, for the states, the territories and the District of Columbia as they were in the war, joined by a rope of bronze. The wall at the west end holds 4,048 gold stars. Each one is for a hundred Americans who died.' },
      { id: 'wamo', name: 'Washington Monument', by: '1848 to 1884. Robert Mills', x: 646.1, y: 8.4, r: 74, go: [574, -30, 62, 27], fly: { from: [[590, -52, 8], [566, 40, 60], [628, 118, 168]], at: [[646, 8, 40], [646, 8, 100], [646, 8, 164]] },
        text: 'At 555 feet it was the tallest building in the world when it was finished. Look about a third of the way up, where the marble changes shade. The money ran out in 1854, and by the time work started again the stone came from another quarry.' },
      { id: 'vietnam', name: 'Vietnam Veterans Memorial', by: '1982. Maya Lin', x: -433.8, y: 203, r: 74, go: [-388, 197.6, 284, 0], fly: { from: [[-470, 162, 6], [-448, 184, 3.4], [-400, 192, 4]], at: [[-434, 209, 0], [-420, 207, 0], [-370, 199, 0.5]] },
        text: 'Two walls of polished black granite, each nearly 247 feet long, meet at an angle in a cut in the ground. They hold more than 58,000 names, in the order the people were lost. Maya Lin was still a student when her design was picked. The lettering here is only a pattern; the real names are on the real wall.' },
      { id: 'korea', name: 'Korean War Veterans Memorial', short: 'Korean War Memorial', by: '1995. Statues by Frank Gaylord', x: -434, y: -178, r: 44, go: [-405, -181, 288, 1], fly: { from: [[-392, -196, 4.4], [-418, -168, 3], [-452, -160, 5]], at: [[-434, -178, 1.6], [-440, -178, 1.6], [-440, -184, 1.6]] },
        text: 'Nineteen soldiers in ponchos, cast in stainless steel, walk uphill in bad weather. Reflected in the polished wall they become 38, for the line that divides North and South Korea. The faces in the wall come from more than 2,400 photographs of people who served.' },
      { id: 'mlk', name: 'Martin Luther King Jr. Memorial', short: 'King Memorial', by: '2011. ROMA Design Group; statue by Lei Yixin', x: -139, y: -346, r: 44, go: [-116, -372, 325, 9], fly: { from: [[-176, -326, 5], [-149, -343, 3.6], [-116, -376, 6]], at: [[-140, -348, 5], [-128, -356, 5], [-134, -352, 6]] },
        text: 'In his most famous speech King hoped to cut a stone of hope out of a mountain of despair, so that is what this is. You walk through the split mountain, and the missing piece stands ahead with King coming out of it, 30 feet high. The address, 1964 Independence Avenue, is the year of the Civil Rights Act.' },
      { id: 'jefferson', name: 'Thomas Jefferson Memorial', short: 'Jefferson Memorial', by: '1943. John Russell Pope; statue by Rudulph Evans', x: 532.5, y: -892.3, r: 70, go: [532.5, -838, 180, 11], fly: { from: [[420, -776, 9], [488, -800, 7], [534, -846, 12]], at: [[532, -892, 16], [532, -892, 16], [532, -892, 11]] },
        text: 'Pope drew it round and domed, the shape Jefferson liked best for his own buildings. The bronze Jefferson inside is 19 feet tall and looks straight at the White House. Four walls carry his words, on freedom, on religion, on slavery, and on laws keeping up with the times.' },
      { id: 'basin', name: 'Tidal Basin and the cherry trees', short: 'Tidal Basin', by: 'Trees given by Tokyo in 1912', x: 556, y: -512, r: 60, go: [553, -483, 176, 3], fly: { from: [[806, -700, 2.6], [774, -640, 3.6], [716, -572, 7]], at: [[756, -560, 6], [676, -470, 9], [646, 8, 60]] },
        text: 'For about a week each spring the whole shore is in bloom. The first 2,000 trees from Japan arrived full of insects in 1910 and had to be burned. Tokyo sent 3,020 more. The basin itself is plumbing: the tide fills it twice a day, then rushes out and sweeps the silt from the channel next door.' },
      { id: 'fdr', name: 'Franklin Delano Roosevelt Memorial', short: 'Roosevelt Memorial', by: '1997. Lawrence Halprin', x: -2, y: -712, r: 76, go: [15, -706, 218, 3], fly: { from: [[52, -738, 3], [22, -718, 2.6], [-12, -702, 3.2]], at: [[20, -730, 2], [-10, -712, 2], [-52, -690, 2]] },
        text: 'Four outdoor rooms of red granite, one for each time he was elected. The water tells the story too: it falls in steps for the dams he built, then breaks up over tumbled blocks for the war, and at last lies still. Fala, his Scottish terrier, sits by his side.' },
      { id: 'dcwar', name: 'D.C. War Memorial', by: '1931. Frederick H. Brooke', x: -69, y: -200.4, r: 34, go: [-58, -181, 205, 7], fly: { from: [[-50, -186, 2.4], [-62, -179, 4], [-78, -182, 6]], at: [[-69, -200, 6], [-69, -200, 7], [-69, -200, 7]] },
        text: 'Twelve marble columns in a ring, for the 499 people of the District of Columbia who died in the First World War. It was meant to double as a bandstand, big enough for the whole Marine Band, which played when it opened.' },
      { id: 'gardens', name: 'Constitution Gardens', by: 'Opened in 1976', x: -17, y: 181, r: 62, go: [-14.7, 215, 180, -3], fly: { from: [[62, 150, 6], [26, 158, 5], [-14, 166, 5]], at: [[-14, 190, 1], [-14, 190, 1], [-14.6, 191, 1]] },
        text: 'Offices put up in a hurry for wartime covered this ground for decades. Now there is a lake of about four acres. On its island low granite blocks carry the names of the 56 people who signed the Declaration of Independence.' },
      { id: 'einstein', name: 'Albert Einstein Memorial', short: 'Einstein', by: '1979. Robert Berks', x: -497.7, y: 333.6, r: 26, go: [-501, 322.5, 17, 4], fly: { from: [[-512, 312, 4], [-500, 318, 2.6], [-488, 320, 3.4]], at: [[-498, 334, 2.4], [-498, 335, 2.6], [-498, 335, 2.6]] },
        text: 'He weighs about four tons, and there is always room beside him for a picture. The paper in his hand sums up his work in three equations. At his feet more than 2,700 metal studs mark the stars, the planets and the moon where they stood on the day the statue was unveiled.' },
      { id: 'nmaahc', name: 'National Museum of African American History and Culture', short: 'African American Museum', by: '2016. Freelon Adjaye Bond / SmithGroupJJR', x: 866.1, y: 184.9, r: 66, go: [806, 126, 45, 9], fly: { from: [[784, 116, 5], [800, 210, 16], [838, 258, 34]], at: [[866, 185, 14], [866, 185, 16], [866, 185, 18]] },
        text: 'Its three tiers follow the crown on top of a carved Yoruba column. The 3,600 bronze-colored panels look back to ironwork made by enslaved craftsmen in New Orleans. More than half of the building is underground.' },
      { id: 'bridge', name: 'Arlington Memorial Bridge', short: 'Memorial Bridge', by: '1932. McKim, Mead & White', x: -817, y: -88, r: 46, go: [-782, -78, 252, 5], fly: { from: [[-774, -76, 4], [-800, -82, 8], [-812, -84, 13]], at: [[-818, -88, 6], [-840, -96, 6], [-900, -126, 4]] },
        text: 'It joins the Lincoln Memorial to Arlington House, once the home of Robert E. Lee: North and South, tied together again after the Civil War. The middle span was built to open like a drawbridge. The golden horses at this end were cast in Italy and came as a gift from its people.' },
      { id: 'mason', name: 'George Mason Memorial', by: '2002. Wendy M. Ross', x: 329, y: -1107, r: 26, go: [324, -1101.5, 138, 2], fly: { from: [[300, -1078, 5], [316, -1090, 3], [330, -1092, 3]], at: [[329, -1107, 1.6], [329, -1107, 1.6], [329, -1107, 1.6]] },
        text: 'Mason wrote Virginia’s Declaration of Rights in 1776, and Jefferson had it in mind when he wrote the Declaration of Independence. He held people in slavery all his life, yet he refused to sign the Constitution, partly because it let the slave trade go on. He sits here with his hat and his books beside him.' }
    ]
  };
})();
