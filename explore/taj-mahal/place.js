(function (G) {
  'use strict';
  const EX = G.EX, HX = 150.42, CY = -205.55;
  // under a roof: the tomb's rooms, the mosque and its twin, the hall of the Great Gate. Nobody flies in there
  const roofed = (x, y, h) => h > 6 && h < 34 && Math.abs(x) < 23.2 && Math.abs(y) < 23.2 && (h < 16.5 || Math.hypot(x, y) < 9.2) || h > 1 && h < 14 && Math.abs(x) > 126.8 && Math.abs(x) < 151 && Math.abs(y) < 24.6 || h > 0.5 && h < 18 && Math.abs(x) < 9.6 && y > -386 && y < -355;
  // what flyers have to go round: the middle, half the sides, the level of the foot, the height (boxes, so a very tall point), the top
  const box = (x, y, a, b, g, top) => ({ x, y, a, b, g, h: 1e5, top }), HULLS = [box(0, 0, 28.6, 28.6, 7.2, 23), box(0, 0, 14.2, 14.2, 7.2, 61), box(0, 0, 11, 29, 7.2, 27.4), box(0, 0, 29, 11, 7.2, 27.4), box(0, -370.7, 20.6, 17.4, 0, 18), box(0, -370.7, 9, 18, 0, 25.5)];
  for (const s of [-1, 1]) { for (const t of [-1, 1]) { HULLS.push(box(s * 47.75, t * 47.75, 3.1, 3.1, 7.2, 44)); HULLS.push(box(s * 146.6, t > 0 ? 50.6 : -53.6, 4.8, 4.8, 0, 19)); } HULLS.push(box(s * 138.9, 0, 12, 28.4, 1.2, 14.4), box(s * 138.4, 0, 6.2, 22, 1.2, 25), box(s * 147, CY, 5.2, 10.6, 0, 14)); }
  // nobody lands inside a wall or in the water: the nearest open ground beside it
  const outside = (x, y) => {
    for (const [cx, cy, a, b] of [[0, 0, 30.6, 30.6], [0, -370.7, 21, 19.6]]) if (Math.abs(x - cx) < a && Math.abs(y - cy) < b) return a - Math.abs(x - cx) < b - Math.abs(y - cy) ? [cx + (x < cx ? -a : a), y] : [x, cy + (y < cy ? -b : b)];
    for (const s of [-1, 1]) { if (s * x > 125 && s * x < 152 && Math.abs(y) < 30) return [s * 124, y]; if (s * x > 139 && s * x < 153 && Math.abs(y - CY) < 12) return [s * 138.4, y]; for (const t of [-1, 1]) if (Math.hypot(x - s * 47.75, y - t * 47.75) < 3.8) return [s * 43.4, t * 43.4]; if (Math.hypot(x - s * 122, y + 482) < 8.2) return [s * 112.6, -482]; if (s * x > 72.6 && s * x < 83.4 && Math.abs(y) < 7) return [s * 71.6, y]; }
    if (Math.abs(x) < 9.6 && Math.abs(y - CY) < 9.6) return [x, CY + (y < CY ? -11 : 11)]; if (Math.abs(x) < 3.4 && y > -349 && y < -62) return [x < 0 ? -4 : 4, y]; if (Math.abs(y - CY) < 3.4 && Math.abs(x) < 134) return [x, CY + (y < CY ? -4 : 4)]; return null;
  };
  EX.place = {
    id: 'taj-mahal', name: 'Taj Mahal', short: 'Taj Mahal', lat: 27.175, up: 359.72, noon: 0, hours: 9.2, dir: '/explore/taj-mahal/', sets: ['marble.js', 'tomb.js', 'inside.js', 'terrace.js', 'gate.js', 'garden.js', 'agra.js'],
    haze: [0.35, 0.2], far: 14000, start: [0, -379.5, 0, 3], map: [0, -200, 760], level: true, mirror: true, kinds: ['neem', 'cypress', 'palm', 'elm'], woods: true, ceiling: 300,
    flags: 'flagred', walk: 'walkpave', bed: 'redfield', lamplit: true, grass: { autumn: [0.98, 0.90, 0.74], spring: [0.80, 1.0, 0.72], summer: [1.0, 0.94, 0.74] },
    surfaces: ['makrana', 'minar', 'agra', 'starpave', 'walkpave', 'flagred', 'plinthpave', 'hallfloor', 'chevron', 'jali', 'vault', 'redfield'],
    without: ['lime', 'sand', 'schist', 'slate', 'tile', 'clap', 'shingle', 'brown', 'pathB', 'mulch', 'pave', 'turf'],
    kind: (x, y, h, r) => r < 1 ? 1 : 0,
    hulls: HULLS, roofed, outside,
    rooms: [
      // the tomb: its light is worked out in inside.js
      { box: [-22.9, 22.9, -22.9, 22.9], h: [7.0, 26.5], dark: 0.03, way: [0, -26], reach: 3.2, lamp: [0, 0, 20, 1.5, 1000] },
      { disc: [0, 0, 11.6], h: [26.5, 37], dark: 0.0, way: [0, 400], reach: 5, lamp: [0, 0, 20, 1.5, 1000] },
      { box: [-150.2, -127.1, -24.5, 24.5], h: [1.6, 18], dark: 0.5, way: [-127, 0], reach: 22, lamp: [-129, 0, 1.6, 1.5, 24] },
      { box: [127.1, 150.2, -24.5, 24.5], h: [1.6, 18], dark: 0.5, way: [127, 0], reach: 22, lamp: [129, 0, 1.6, 1.5, 24] },
      { box: [-11, 11, -385, -357], h: [0, 21], dark: 0.4, way: [0, -354], reach: 18, lamp: [0, -371, 1.0, 1.5, 16] }
    ],
    seasons: [{ id: 'autumn', name: 'Winter', decl: -20 }, { id: 'summer', name: 'Summer', decl: 20 }, { id: 'spring', name: 'Monsoon', decl: 14 }],
    opening: [
      { from: [[0, -391, 3.2], [0, -374, 3.4], [0, -354, 5.0]], at: [[0, 0, 26], [0, 0, 27], [0, 0, 28]], secs: 24 },
      { from: [[-96, -270, 30], [-60, -200, 44], [-70, -110, 52]], at: [[0, -60, 20], [0, 0, 28], [0, 0, 32]], secs: 24 },
      { from: [[-130, 236, -7], [-20, 230, -4], [90, 226, 4]], at: [[0, 0, 24], [0, 0, 25], [0, 0, 28]], secs: 26 }
    ],
    sights: [
      { id: 'gate', name: 'The Great Gate', by: 'Red sandstone and white marble', x: 0, y: -392, r: 44, z: [-3, 10], pin: [0, -388], go: [0, -437, 0, 9], fly: { from: [[-58, -470, 14], [-30, -446, 9], [0, -420, 5]], at: [[0, -388, 12], [0, -388, 13], [0, -388, 13]] },
        text: 'From out here all you get of the tomb is a glimpse through the arch, and that is on purpose. The writing round the arch is from the Quran. It is a chapter called “Daybreak”, and it ends by inviting good people into paradise. Along the top is a row of eleven little white domes, with eleven more on the far side.' },
      { id: 'first', name: 'The first look', by: 'From the dark hall of the gate', x: 0, y: -371, r: 14, small: true, z: [0, 6], pin: [0, -366], go: [0, -379.5, 0, 3, 0.9], fly: { from: [[0, -386, 2.9], [0, -376, 2.9], [0, -362, 3.0]], at: [[0, 0, 22], [0, 0, 24], [0, 0, 26]] },
        text: 'Walk forward slowly and watch the tomb. As you get closer to the arch, it seems to shrink. Walk backward and it seems to grow. The far doorway is your frame, and it changes size faster than something a quarter of a mile away does.' },
      { id: 'pool', name: 'The long pool', by: 'Four channels meet in the middle of the garden', x: 0, y: -330, r: 44, z: [-3, 9], pin: [0, -300], go: [0, -351.6, 0, 1.5], fly: { from: [[0, -347, 6], [0, -320, 3], [0, -280, 2]], at: [[0, 0, 24], [0, 0, 24], [0, 0, 26]] },
        text: 'When the air is still, the tomb hangs upside down in the water. The garden is a picture of paradise, which the Quran describes as having four rivers. The trees beside the water are cypresses. They stay green all year, which made them a sign of living forever.' },
      { id: 'bench', name: 'The marble bench', by: 'On the platform in the middle of the garden', x: 0, y: -205.5, r: 26, z: [0, 9], pin: [0, -205.5], go: [0, -222.4, 0, -2, 1.2], fly: { from: [[30, -262, 12], [14, -240, 9.5], [0, -221, 4]], at: [[0, -190, 3], [0, -120, 9], [0, 0, 26]] },
        text: 'Presidents, film stars and princesses have all sat on this bench to have their picture taken. The most famous picture is of Princess Diana in 1992, sitting here on her own. The pool on the platform is placed so that it holds a second, smaller reflection of the tomb.' },
      { id: 'garden', name: 'The garden', by: 'Sixteen lawns, about a thousand feet across', x: 60, y: -206, r: 50, z: [-3, 9], pin: [62, -240], go: [15.6, -209.6, 68, -1, 1.2], fly: { from: [[96, -330, 34], [60, -300, 40], [10, -290, 34]], at: [[0, -200, 0], [0, -190, 0], [0, -120, 4]] },
        text: 'The water cuts the garden into four, and paths cut each quarter into four again. It used to be much wilder, with fruit trees and roses right up to the paths. Around 1900 British officials had it replanted as plain lawns, like the ones at home.' },
      { id: 'drum', name: 'The drum house', by: 'One on each side of the garden', x: -140, y: CY, r: 24, small: true, z: [-3, 9], pin: [-144, CY], go: [-119, -211, 283, 7], fly: { from: [[-84, -240, 12], [-100, -226, 10], [-116, -214, 8]], at: [[-146, -206, 6], [-146, -206, 6], [-146, -206, 6]] },
        text: 'Musicians are said to have played drums here to mark the hours and to greet important guests. This one now holds a small museum. The one across the garden is its twin. Nearly everything here comes in matching pairs.' },
      { id: 'tomb', name: 'The tomb', short: 'The tomb', by: '1632 to 1648. For Mumtaz Mahal', x: 0, y: 0, r: 96, z: [-3, 12], pin: [0, -6], go: [0, -62.4, 0, 24, 0], fly: { from: [[-120, -130, 24], [-66, -108, 18], [-6, -96, 8]], at: [[0, 0, 30], [0, 0, 32], [0, 0, 34]] },
        text: 'Mumtaz Mahal was the wife the emperor Shah Jahan loved best. She died in 1631, having their fourteenth child. The next year he began this. About 20,000 people worked on it, and elephants hauled the marble from quarries more than 200 miles away. All four sides are exactly the same.' },
      { id: 'writing', name: 'Writing in stone', by: 'Designed by Amanat Khan', x: 0, y: -33, r: 13, small: true, z: [6, 10], pin: [0, -36], go: [0, -41.5, 0, 34, 7.2], fly: { from: [[13, -44, 9.5], [12, -42, 15], [8, -42, 24]], at: [[8, -28, 11], [8, -28, 18], [2, -28, 29]] },
        text: 'None of this is painted. Every letter is a piece of black stone, cut to shape and set flush into the marble. On the real building the letters get bigger as they go up, so that from down here they all look the same size. Amanat Khan was so good that he was allowed to sign his work.' },
      { id: 'dome', name: 'The dome', by: 'About 240 feet from the ground to the tip', x: 12, y: -108, r: 13, small: true, z: [-2, 3], pin: [14, -104], go: [12.3, -109, 353.6, 24], fly: { from: [[54, -70, 40], [58, -20, 52], [36, 40, 62]], at: [[0, 0, 50], [0, 0, 54], [0, 0, 58]] },
        text: 'What you see is a hat. The dome is hollow, and a second, lower ceiling hides inside it, or the room below would feel like the bottom of a well. The spike on top used to be real gold. In the early 1800s it was swapped for gilded bronze. It ends in a crescent moon.' },
      { id: 'minarets', name: 'The minarets', by: 'Four towers, each more than 130 feet tall', x: 40, y: 40, r: 20, small: true, z: [6, 10], pin: [47, 47], go: [38, 27, 28, 36, 7.2], fly: { from: [[78, 10, 20], [76, 30, 34], [66, 62, 46]], at: [[48, 48, 26], [48, 48, 34], [48, 48, 42]] },
        text: 'They look straight, but they lean outward a little. If an earthquake ever knocked one over, it would fall away from the tomb and not on it. The black lines are thin strips of stone let in between the marble blocks.' },
      { id: 'cenotaphs', name: 'Mumtaz and Shah Jahan', short: 'The two of them', by: 'In the middle of the tomb', x: -1, y: 0, r: 9, small: true, z: [6, 12], pin: [-1, 0], go: [2.9, -3.0, 304, -13, 7.2], fly: { from: [[0, -20, 9.2], [0, -11, 9.2], [0.4, -4.4, 9.6]], at: [[0, 0, 9], [0, 0, 8.6], [-0.8, 0, 8]] },
        text: 'Hers is the smaller one, in the exact center of everything. His was added when he died in 1666, and it is the only thing in the whole place that breaks the pattern. Both of these are empty. The real graves are in a plain room underneath.' },
      { id: 'screen', name: 'The marble screen', by: 'Eight sides of carved marble. 1643', x: 5, y: -5, r: 5, small: true, z: [6, 12], pin: [8, -8], go: [6.3, -1.4, 292, -12, 7.2], fly: { from: [[7.6, -3, 9.6], [6.8, -5.6, 8.9], [3.2, -7.4, 8.7]], at: [[3, -2, 8.4], [2, -2, 8.3], [0, -3, 8.2]] },
        text: 'This is stone, though it looks like lace. The flowers are made of thin slices of colored stone fitted together. A single flower on the real one can have dozens of pieces in it. Twenty-eight kinds were used in the building, with turquoise from Tibet and deep blue lapis from Afghanistan.' },
      { id: 'ceiling', name: 'Under the dome', by: 'A room that remembers sounds', x: -4, y: 6, r: 5, small: true, z: [6, 12], pin: [-8, 8], go: [-5.2, 6.0, 140, 52, 7.2], fly: { from: [[-6, -6, 9.4], [-7, 0, 9.6], [-5, 5, 10]], at: [[2, 0, 24], [1, 0, 30], [0, 0, 34]] },
        text: 'Say something here and it hangs in the air for almost half a minute. The room was built for people to recite the Quran in, day and night. The bronze lamp was a present in 1908 from Lord Curzon, who ran India for Britain and had the Taj repaired.' },
      { id: 'mosque', name: 'The mosque', by: 'On the west side, facing Mecca', x: -128, y: 0, r: 34, z: [0, 9], pin: [-134, 0], go: [-88, -7, 278, 8, 1.25], fly: { from: [[-66, -34, 12], [-76, -16, 9], [-90, 0, 6]], at: [[-134, 0, 9], [-134, 0, 10], [-134, 0, 10]] },
        text: 'People still pray here every Friday, and the Taj is closed to visitors that day. The white pictures are marble set into red sandstone. The little pool on the way is for washing before prayer.' },
      { id: 'mats', name: '569 prayer mats', by: 'On the floor of the mosque', x: -138, y: 0, r: 11, small: true, z: [0, 5], pin: [-142, 14], go: [-131.4, 3.6, 247, -16, 1.89], fly: { from: [[-122, 0, 4.4], [-130, 0, 4.6], [-137, 6, 5.4]], at: [[-140, 0, 2], [-144, 0, 2], [-146, -10, 2]] },
        text: 'Each black outline marks the space for one person, with a point at the end that faces Mecca. There are 569, and all of them are here if you want to count. The marble niche shows the direction too, and the steps beside it are for the person giving the sermon.' },
      { id: 'jawab', name: 'The answer', by: 'The building that isn’t a mosque', x: 128, y: 0, r: 34, z: [0, 9], pin: [134, 0], go: [88, -7, 82, 8, 1.25], fly: { from: [[60, 40, 16], [74, 22, 11], [90, 4, 7]], at: [[134, 0, 9], [134, 0, 10], [134, 0, 10]] },
        text: 'The mosque has to be on the west side. That would have left a gap on the east, so they built this just to match. Its name, jawab, means “answer”. It has no niche, no pulpit and no mats. On the real floor you can still find a drawing of the tomb’s spike, scratched into the stone by the builders.' },
      { id: 'river', name: 'The river side', by: 'The Yamuna, and Agra Fort in the distance', x: -62, y: 48, r: 26, small: true, z: [0, 9], pin: [-62, 48], go: [-60, 52.2, 288, 2, 1.25], fly: { from: [[40, 66, 12], [0, 64, 9], [-60, 62, 8]], at: [[-300, 130, 0], [-600, 220, 6], [-1800, 440, 18]] },
        text: 'Look upriver to the long red walls. That is Agra Fort. In 1658 Shah Jahan’s son Aurangzeb took the throne and locked him up there. He spent his last eight years in rooms that look this way, at the tomb he had built for his wife. When he died they brought him here by boat.' },
      { id: 'moon', name: 'The Moonlight Garden', by: 'Across the river, exactly in line', x: 0, y: 312, r: 100, z: [-14, 2], pin: [0, 330], go: [0, 249, 180, 5], fly: { from: [[70, 440, 20], [30, 380, 8], [0, 262, -6]], at: [[0, 0, 20], [0, 0, 22], [0, 0, 24]] },
        text: 'There is an old story that Shah Jahan meant to build himself a black Taj here. People found dark stones and thought that proved it, but they were white ones that had gone black. What was really here was a garden with a huge eight-sided pool, for looking at the tomb by moonlight.' },
      { id: 'court', name: 'The forecourt', by: 'Where visitors got down from their horses', x: 0, y: -478, r: 40, z: [-1, 9], pin: [0, -478], go: [-12, -486, 20, 4], fly: { from: [[-70, -540, 26], [-40, -520, 18], [-8, -496, 9]], at: [[0, -420, 4], [0, -400, 8], [0, -388, 10]] },
        text: 'Merchants had shops along the streets on either side, and the rent helped pay for looking after the tomb. A whole town of markets and inns once stood outside. You can still see its streets on the map, just south of the gate.' },
      { id: 'wives', name: 'The other wives', by: 'Tombs in the corners of the forecourt', x: -122, y: -482, r: 24, small: true, z: [-1, 9], pin: [-122, -482], go: [-101, -476, 262, 10], fly: { from: [[-80, -452, 16], [-92, -464, 11], [-97, -474, 7]], at: [[-122, -482, 9], [-122, -482, 9], [-122, -482, 9]] },
        text: 'Shah Jahan had other wives. Two of them are buried out here, one in each corner, under domes that look a lot like the big one. Not many visitors come this way, so it is usually quiet.' }
    ]
  };
})(window);
