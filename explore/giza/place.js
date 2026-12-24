(function (G) {
  'use strict';
  const EX = G.EX;
  // inside the Great Pyramid: the tunnel, then everything on the line of the passages
  const inside = (x, y, h) => h > 6 && h < 53 && x > -3 && x < 9.4 && (y > 68 ? y < 107.6 && h < 9.4 : y > -14.4);
  // how high your eyes can be where the roof is low
  const stoop = (x, y, h) => { if (!inside(x, y, h) || y > 69.2 || x < 6.5 && y < 60) return 0; if (y > 41.33) return 0.98; if (h < 23 && y > 2.6 && y < 36.1) return y < 8.2 ? 1.5 : 0.94; if (h > 42 && (y < -1.45 && y > -3.0 || y < -5.75 && y > -8.5)) return 0.9; return 0; };
  // the pyramids, for people in the air and people coming down: the middle, half the sides, the level of the foot, where the sides would meet, the top
  const HULLS = [[0, 0, 115.2, 115.2, 0, 146.6, 138.5], [-335.1, -354, 107.6, 107.6, 10.1, 143.5, 136.4], [-573.8, -741.4, 51.1, 52.3, 13.2, 65.5, 62], [193.4, -33.7, 24.8, 24.8, -1, 30.2, 21], [193.4, -92.3, 24.5, 24.5, -1.2, 30, 20], [192.4, -143.8, 23.1, 23.1, -1.6, 29.4, 20], [-570, -840.5, 22, 22, 11.6, 28.4, 28.4], [-617.5, -839.5, 15.6, 15.6, 12.2, 21, 18], [-663, -841, 15.8, 15.8, 12.8, 21, 18]].map(q => ({ x: q[0], y: q[1], a: q[2], b: q[3], g: q[4], h: q[5], top: q[6] }));
  // nobody lands inside one, or inside the Sphinx or Khentkaus's tomb: the nearest open ground beside it
  const outside = (x, y) => { for (const q of [...HULLS, { x: 327, y: -432.5, a: 41, b: 12 }, { x: 121, y: -644, a: 24, b: 26 }]) { const a = q.a + 3, b = q.b + 3, dx = x - q.x, dy = y - q.y; if (Math.abs(dx) < a && Math.abs(dy) < b) return a - Math.abs(dx) < b - Math.abs(dy) ? [q.x + (dx < 0 ? -a : a), y] : [x, q.y + (dy < 0 ? -b : b)]; } return null; };
  // deep inside the pyramid nothing of the outside is drawn: two million triangles, all behind a wall
  function live(W) { let list = null, was = false; return () => { const p = W.camera.position, on = inside(p.x, -p.z, p.y) && -p.z < 65; if (on === was) return; was = on; if (on) list = W.scene.children.filter(m => (m.isMesh || m.isGroup) && m.visible && !m.name.startsWith('in:')); list.forEach(m => { m.visible = !on; }); }; }

  EX.place = {
    id: 'giza', name: 'Pyramids of Giza', short: 'Giza', lat: 29.98, noon: 0, hours: 9.5, dir: '/explore/giza/', sets: ['pyramids.js', 'stones.js', 'inside.js', 'valley.js', 'tombs.js', 'town.js'], statues: true,
    haze: [0.2, 0.12], far: 16000, start: [62, -272, 346, 12], map: [-250, -470, 1330], level: true, kinds: ['palm'], woods: true, ceiling: 300,
    earth: { base: 'desert', turf: 'bedrock', bed: 'debris', tint: [0.76, 0.755, 0.765] }, flags: 'flagstone', walk: 'track', lamplit: true,
    surfaces: ['desert', 'bedrock', 'debris', 'track', 'core', 'casing', 'redgranite', 'strata', 'mason', 'cairo', 'flagstone', 'plank'],
    without: ['lime', 'sand', 'schist', 'slate', 'tile', 'lead', 'clap', 'shingle', 'brown', 'lawn', 'pathB', 'mulch', 'turf', 'pave', 'gold', 'bronze'],
    close: [[3.5, 54, 62, 6, 60]],
    rooms: [
      { box: [-2.2, 9.5, 68.4, 103.8], h: [6, 9.55], dark: 0, way: [0, 109], reach: 4.5, lamp: [3, 85, 9, 1.5, 1000] },
      { box: [-3.2, 9.6, -14.6, 69.0], h: [7, 52.6], dark: 0, way: [0, 400], reach: 5, lamp: [7.3, 20, 45, 1.5, 1000] },
      // the floodlights that come on at dusk
      { box: [-126, 126, -126, 126], h: [-1, 139], flood: [0.30, 0.34], reach: 9 },
      { box: [-453, -217, -472, -236], h: [8, 147], flood: [0.26, 0.40], reach: 9 },
      { box: [-632, -516, -801, -682], h: [11, 78], flood: [0.24, 0.45], reach: 8 },
      { box: [281, 371, -462, -406], h: [-41, -18], flood: [0.42, 0.75], reach: 5 },
      { box: [366, 422, -521, -403], h: [-43, -28], flood: [0.26, 0.4], reach: 4 }
    ],
    hulls: HULLS, outside, live,
    stoop, roofed: (x, y, h) => inside(x, y, h),
    kind: () => 0,
    seasons: [{ id: 'autumn', name: 'Winter', decl: -20 }, { id: 'spring', name: 'Spring', decl: 5 }, { id: 'summer', name: 'Summer', decl: 23 }],
    opening: [
      { from: [[470, -470, -34], [452, -448, -31], [428, -430, -27]], at: [[330, -432, -26], [250, -400, -12], [0, -200, 30]], secs: 26 },
      { from: [[-1010, -900, 62], [-900, -1010, 70], [-760, -1080, 66]], at: [[-335, -420, 60], [-335, -420, 62], [-320, -440, 66]], secs: 26 },
      { from: [[250, -290, 60], [170, -250, 88], [40, -230, 120]], at: [[0, 0, 60], [0, 0, 70], [-335, -354, 80]], secs: 26 }
    ],
    sights: [
      { id: 'great', name: 'The Great Pyramid', by: 'About 2560 BC. For King Khufu', x: 0, y: 0, r: 190, z: [-9, 5], pin: [0, 0], go: [62, -272, 346, 12], fly: { from: [[260, -330, 24], [170, -300, 40], [40, -290, 66]], at: [[0, 0, 40], [0, 0, 52], [0, 0, 66]] },
        text: 'For more than 3,800 years nobody on Earth built anything taller. It took about 2.3 million blocks, and people still argue about how they were lifted. It used to have a smooth, pale skin, so it would have shone in the sun. Most of that was taken away long ago to build Cairo.' },
      { id: 'door', name: 'The way in', by: 'North side. A tunnel dug by hand', x: 0, y: 122, r: 26, small: true, z: [-3, 9], pin: [0, 132], go: [-3, 141, 166, 16], fly: { from: [[46, 168, 4], [24, 158, 10], [6, 140, 14]], at: [[4, 108, 12], [4, 106, 12], [4, 104, 12]] },
        text: 'The big stone chevrons higher up mark the real entrance. Visitors use the hole below it, which is said to have been dug around the year 832 by the men of Caliph al-Ma’mun, who were after treasure. Go up the steps and in. Mind your head: some of the way is only four feet high.' },
      { id: 'gallery', name: 'The Grand Gallery', by: 'Inside the Great Pyramid', x: 7.3, y: 20, r: 20, small: true, z: [21, 43], pin: [-52, 40], go: [7.3, 34.7, 180, 23, 24.9], fly: { from: [[7.3, 37.6, 26.4], [7.3, 29, 31], [7.3, 17, 36.6]], at: [[7.3, 20, 36], [7.3, 8, 42.6], [7.3, -2, 46]] },
        text: 'After the low passage you can suddenly stand up. The roof is 28 feet above you, and the walls close in row by row, each a hand’s width further out than the one below. Nobody knows what the slots along the ramps were for. One idea is that they held back the blocks that sealed the tomb.' },
      { id: 'king', name: 'The King’s Chamber', by: 'All of it red granite from Aswan', x: 3, y: -11, r: 9, small: true, z: [42, 47], pin: [-52, -2], go: [6.4, -9.6, 248, -6, 43], fly: { from: [[7.2, -8.9, 45], [6.6, -9.6, 45.2], [5.2, -10.0, 45]], at: [[0, -12, 43.8], [-0.4, -12, 43.6], [-1, -11.4, 43.5]] },
        text: 'Nine slabs make the ceiling, and together they weigh about 400 tons. The stone box is where Khufu was meant to lie. It is slightly too wide for the passage you came through, so it must have been put here before the walls went up. There is no body, no lid and no treasure.' },
      { id: 'queen', name: 'The Queen’s Chamber', by: 'No queen was ever in it', x: 5, y: 0, r: 8, small: true, z: [19, 24], pin: [-52, -44], go: [3.2, 1.6, 104, 4, 20.67], fly: { from: [[2.7, 1.8, 22.3], [3.1, 1.2, 23], [4.2, 0.6, 23]], at: [[9, -0.4, 22.4], [9, -0.4, 23], [9, -0.4, 23.2]] },
        text: 'The name was a guess by early Arab explorers. A statue may have stood in the tall niche. Two shafts, each no wider than a small dog, slope up from the walls. In 2002 a robot climbed 210 feet up one and drilled through a stone door. Behind it was another stone.' },
      { id: 'boats', name: 'The boat pits', by: 'For ships the king would need when he was dead', x: 141, y: -60, r: 34, small: true, z: [-9, 3], pin: [141, 40], go: [146.6, -97, 352, -10], fly: { from: [[152, -108, 8], [147, -94, 7], [141, -74, 5]], at: [[141, -60, -5], [141, -50, -5], [141, -34, -5]] },
        text: 'These ship-shaped holes were empty. But in 1954 workers clearing sand on the south side of the pyramid found one with its lid on. Inside was a whole ship made of cedar, taken apart into 1,224 pieces. It has been put back together, all 142 feet of it, and is now in the new museum down the hill.' },
      { id: 'queens', name: 'The queens’ pyramids', by: 'For Khufu’s mother and his wives', x: 193, y: -90, r: 80, z: [-5, 3], go: [225, -178, 334, 13], fly: { from: [[262, -190, 16], [240, -120, 20], [226, -40, 18]], at: [[193, -100, 8], [193, -70, 8], [160, -20, 14]] },
        text: 'In February 1925 a photographer was setting up near here when a leg of his tripod slid into a crack. It was the top of a shaft 90 feet deep. At the bottom were the golden bed and chairs of Queen Hetepheres, the mother of Khufu. Her stone coffin was shut, and it was empty.' },
      { id: 'west', name: 'The western cemetery', by: 'Streets of tombs', x: -400, y: 60, r: 130, z: [-20, 30], pin: [-400, 60], go: [-390, -24, 84, 5], fly: { from: [[-240, -60, 44], [-300, -20, 34], [-360, 30, 30]], at: [[-420, 60, 2], [-450, 80, 2], [-520, 110, 4]] },
        text: 'The king’s relatives and officials were buried in straight rows, like houses on a street. One of the biggest tombs here belongs to Hemiunu, the man usually given credit for running the work on the Great Pyramid. A statue found in it shows him sitting down, heavy and calm, and he looks like the boss.' },
      { id: 'khafre', name: 'The second pyramid', by: 'About 2530 BC. For King Khafre', x: -335, y: -354, r: 170, z: [0, 22], go: [-150, -246, 240, 16], fly: { from: [[-90, -250, 40], [-150, -200, 70], [-240, -190, 96]], at: [[-335, -354, 70], [-335, -354, 84], [-335, -354, 100]] },
        text: 'It looks taller than the Great Pyramid, but that is a trick: it stands on ground 33 feet higher. Khafre was Khufu’s son. The cap at the top is what is left of the smooth outside that all three pyramids had. The rest was pulled off for other buildings.' },
      { id: 'causeway', name: 'Khafre’s upper temple', by: 'Where priests brought food for the dead king', x: -160, y: -354, r: 58, z: [2, 16], go: [-96, -363, 278, 7], fly: { from: [[40, -392, 14], [-30, -376, 20], [-90, -352, 26]], at: [[-140, -360, 10], [-200, -356, 20], [-300, -354, 40]] },
        text: 'One of the stones in these walls is thought to weigh about 400 tons, more than a loaded jumbo jet. From here a road runs 540 yards downhill to another temple beside the Sphinx. The king’s funeral would have come up it from the river.' },
      { id: 'sphinx', name: 'The Great Sphinx', by: 'About 2500 BC. Cut from one ridge of rock', x: 330, y: -432, r: 62, z: [-45, -24], pin: [322, -432], go: [376, -400, 232, 8], fly: { from: [[398, -462, -30], [392, -436, -29], [380, -414, -26]], at: [[340, -432, -28], [342, -432, -26], [342, -433, -24]] },
        text: 'It is 240 feet long and wasn’t built at all: people carved away the rock around it. The face is probably Khafre’s. Napoleon gets the blame for the nose, but it was gone long before him, and there are chisel marks where somebody prised it off.' },
      { id: 'stele', name: 'The dream stone', by: 'About 1400 BC. Between the paws', x: 353, y: -432.5, r: 9, small: true, z: [-42, -34], pin: [372, -418], go: [362.4, -432.4, 270, 4], fly: { from: [[372, -428, -35], [366, -431, -36.4], [360, -432.2, -37.4]], at: [[353, -432.5, -37], [353, -432.5, -37.4], [353, -432.5, -37.8]] },
        text: 'A prince took a nap in the Sphinx’s shadow when sand had buried it up to the neck. In a dream it promised to make him king if he dug it out. He did, and he became Thutmose IV. At least, that is the story he had carved on this slab.' },
      { id: 'valley', name: 'Khafre’s valley temple', by: 'Granite walls and an alabaster floor', x: 393, y: -494, r: 22, small: true, z: [-44, -36], pin: [393, -500], go: [403, -494.5, 270, 6], fly: { from: [[434, -470, -30], [424, -484, -22], [404, -494, -26]], at: [[404, -494, -38], [396, -494, -38], [382, -494, -39]] },
        text: 'Twenty-three statues of the king once sat along these walls, lit by thin slits up near the roof. One was found buried under the floor, almost perfect, with a falcon wrapping its wings round his head. The granite came more than 500 miles down the Nile by boat.' },
      { id: 'khent', name: 'The tomb of Khentkaus', by: 'Sometimes called the fourth pyramid', x: 121, y: -644, r: 48, z: [-40, -20], go: [62, -676, 58, 7], fly: { from: [[40, -720, -6], [30, -670, -4], [60, -600, -2]], at: [[121, -644, -20], [121, -644, -20], [121, -644, -18]] },
        text: 'The bottom half is the hill itself, cut square. Khentkaus was a queen, but her title can be read two ways: either “mother of two kings” or “king, and mother of a king”. So she may have ruled Egypt herself. Nobody is sure.' },
      { id: 'menkaure', name: 'The third pyramid', by: 'About 2500 BC. For King Menkaure', x: -574, y: -741, r: 100, z: [5, 24], go: [-566, -642, 184, 14], fly: { from: [[-480, -620, 30], [-540, -620, 34], [-600, -640, 30]], at: [[-574, -741, 30], [-574, -741, 32], [-574, -741, 32]] },
        text: 'Khufu’s grandson built much smaller, but with red granite round the bottom. In 1196 a sultan decided to take the pyramids down and started with this one. His men worked for eight months. The gash in this side is as far as they got.' },
      { id: 'camels', name: 'The camels', by: 'Waiting for riders', x: -995, y: -540, r: 24, small: true, z: [0, 60], go: [-1006, -552, 58, 2], fly: { from: [[-1028, -566, 44], [-1014, -559, 42.4], [-1003, -556, 41.9]], at: [[-994, -538, 39.5], [-990, -534, 40], [-940, -508, 42]] },
        text: 'The people who built the pyramids didn’t have these. Camels only became the usual way to cross the desert here about two thousand years later. The builders had donkeys, oxen, boats and a lot of rope.' },
      { id: 'view', name: 'The view from the desert', short: 'Desert view', by: 'All the big pyramids at once', x: -740, y: -1112, r: 40, z: [0, 70], go: [-746, -1124, 25, 4], fly: { from: [[-880, -1140, 60], [-800, -1150, 54], [-740, -1140, 48]], at: [[-420, -500, 50], [-420, -500, 52], [-420, -500, 54]], secs: 14 },
        text: 'Grandfather, father and son: Khufu’s pyramid is the furthest away, Khafre’s is in the middle, and Menkaure’s is the nearest, with three little ones for queens in front of it. Turn right and you can see where the desert stops and a city of more than twenty million people starts.' }
    ]
  };
})(window);
