(function (G) {
  'use strict';
  const EX = G.EX, F1 = 11.4, F3 = 34.3, PIT = -6.1;
  // the Via Sacra: from the temple past the Arch of Titus and down into the Forum
  const onVia = (x, y) => { let i = false; const q = VIA[0]; for (let a = 0, b = q.length - 1; a < q.length; b = a++) if (q[a][1] > y !== q[b][1] > y && x < (q[b][0] - q[a][0]) * (y - q[a][1]) / (q[b][1] - q[a][1]) + q[a][0]) i = !i; return i; };
  const VIA = [[[-137, -73], [-137, -52], [-200, -54.5], [-280, -52], [-309, -50], [-314, -36], [-333, -27], [-341, -18.5], [-354, -15], [-380, -1], [-406, 7], [-443, 12], [-480, 14], [-480, 6], [-443, 4], [-410, -0.5], [-386, -7], [-357, -20], [-346, -24], [-340, -30], [-326, -39], [-320, -50], [-319, -68], [-280, -69.5], [-200, -68.5]]];
  const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], oval = (a, b) => Array.from({ length: 96 }, (_, i) => [a * Math.cos(i / 48 * Math.PI), b * Math.sin(i / 48 * Math.PI)]);
  // how many metres in from the outer wall a spot is, near enough
  const deep = (x, y) => { const f = Math.hypot(x / 94, y / 78) || 1e-6; return (1 - f) * Math.hypot(x, y) / f; };
  // under a roof: the corridors on the ground, those on the first floor behind the tall north wall, and below the new wooden floor. Nobody flies in there
  const roofed = (x, y, h) => { if (Math.abs(x) > 96 || Math.abs(y) > 80) return false; const d = deep(x, y); return d > (y > 24 ? 0.5 : 14.5) && d < 32.6 && h > 0.3 && h < 10.2 || d < 13 && d > 0.8 && y > 26 && h > 11 && h < 21.5 || x > 21.8 && d > 52.6 && h < -0.4; };
  // what flyers have to go round (boxes): the church and its tower, the piers of the great vaults
  const hull = (x, y, a, b, g, top) => ({ x, y, a, b, g, h: 1e5, top });
  const HULLS = [hull(-293.3, 3.7, 3.6, 3.6, 8, 42), hull(-311, -1.9, 19.6, 10, 4, 20), hull(-413, 72, 4, 14, 2.6, 27), hull(-383.6, 72, 4, 12, 2.6, 27), hull(-352.8, 69, 4, 12, 2.6, 27), hull(-324, 67, 4, 12, 2.6, 27)];
  // nobody lands between the broken walls under the seats, or in the shell of a building: the nearest open floor beside it
  const outside = (x, y) => {
    const d = Math.abs(x) < 96 && Math.abs(y) < 80 ? deep(x, y) : -1; if (d > 32.8 && d < 50.4) { const f = Math.hypot(x / 42.7, y / 26.2); return [x / f, y / f]; }
    if (x > 152 && x < 263 && y > 38.5 && y < 82) return [x, 35]; if (Math.abs(x + 293.3) < 4 && Math.abs(y - 3.7) < 4) return [-288.6, 34]; return null;
  };
  EX.place = {
    id: 'colosseum', name: 'Colosseum', short: 'Colosseum', lat: 41.89, up: 19.71, noon: 0, hours: 15.6, dir: '/explore/colosseum/', sets: ['amphi.js', 'outer.js', 'inner.js', 'arches.js', 'temple.js', 'ruins.js', 'skyline.js'],
    // lights that come on at dusk: strong and warm inside the arches and round the arena, faint on the outer wall; then the arches, the temple and the vaults
    rooms: [
      { disc: [0, 0, 92.4], oval: 1.21, h: [-0.2, 36], flood: [0.60, 0.42], warm: 0.62, reach: 2.4 },
      { disc: [0, 0, 96.5], oval: 1.2, h: [-0.5, 49], flood: [0.15, 0.7], warm: 0.3, reach: 2 },
      { disc: [0, 0, 42], oval: 1.61, h: [-7, -0.2], flood: [0.34, 1], warm: 0.6, reach: 1 },
      { box: [-126, -96, -105, -89], h: [-1, 22], flood: [0.40, 0.55], reach: 4 },
      { box: [-317, -298, -70, -49], h: [6, 26], flood: [0.40, 0.55], reach: 4 },
      { box: [-292, -139, -66, 54], h: [-1, 26], flood: [0.26, 0.6], reach: 5 },
      { box: [-420, -316, 30, 92], h: [0, 32], flood: [0.38, 0.6], reach: 6 }
    ],
    haze: [0.3, 0.3], far: 14000, start: [-58.6, 100, 148, 9], map: [-70, 0, 640], level: true, kinds: ['umbrella', 'cypress', 'holm', 'small'], woods: true, ceiling: 300, bounce: [0.27, 0.252, 0.22], glow: 0.45, paving: [0.50, 0.49, 0.48],
    flags: 'sanpietrini', paths: 'romagravel', walk: 'basoli', grass: { autumn: [1.95, 0.76, 1.9], spring: [1.51, 0.71, 1.43], summer: [2.9, 0.92, 2.3] },
    surfaces: ['travertine', 'romanbrick', 'tufa', 'caement', 'travpave', 'sanpietrini', 'basoli', 'coppi', 'boards', 'oldmarble', 'romagravel', 'black'],
    without: ['lime', 'sand', 'schist', 'slate', 'tile', 'clap', 'shingle', 'brown', 'pathB', 'pathC', 'pave', 'panel', 'gold'],
    kind: (x, y, h, r) => { const k = r / h; return h < 5 ? 3 : k < 0.2 ? 1 : k > 0.375 ? 0 : 2; },
    // what the map says nothing about: setts between the houses, the great square of setts round the building, and earth wherever people have dug
    paint: g => {
      EX.place.areasOf.forEach(q => { if (q[0] === 'town') g.poly(g.a, q[1], '#f00'); });
      g.poly(g.a, [[[-139, -112], [-84, -116], [-60, -100], [-30, -108], [40, -112], [84, -96], [112, -70], [128, -30], [130, 20], [116, 60], [92, 84], [40, 106], [-30, 108], [-90, 92], [-118, 74], [-140, 64]], oval(43, 26.4)], '#f00');
      // the Via Sacra keeps its big stones all the way up to the Arch of Titus, whatever walk crosses it
      const via = VIA; g.a.save(); g.a.globalCompositeOperation = 'multiply'; g.poly(g.a, via, '#f0f'); g.a.restore(); g.poly(g.b, via, '#00f');
      [oval(43, 26.4), box(-404, -314, 6, 100), box(153, 261, 41, 81), box(-137, -104, -76, -44)].forEach(r => g.poly(g.a, [r], '#0f0'));
    },
    // the clipped hedges of the hills are rows of small bushes
    prepare: p => { p.via = VIA[0]; p.trees = p.trees.reduce((o, v, i, t) => { if (i % 4 === 0 && !onVia(v, t[i + 1]) && Math.hypot(v + 377.4, t[i + 1] + 12.6) > 1) o.push(v, t[i + 1], t[i + 2], t[i + 3]); return o; }, []); EX.place.areasOf = p.areas; EX.place.hypoOf = p.hypo; const s = p.shrubs = p.shrubs || []; (p.hedges || []).forEach((h, i) => { for (let n = 1; n < h.length; n++) { const [x0, y0] = h[n - 1], [x1, y1] = h[n], l = Math.hypot(x1 - x0, y1 - y0); for (let d = 0; d < l; d += 1.15) s.push(x0 + (x1 - x0) * d / l, y0 + (y1 - y0) * d / l, 0.95 + 0.1 * (i % 3), 0.72); } }); },
    // on the map: the rings of the building, the wooden floor, the arches, the temple and the vaults
    plan: poly => {
      const seg = (a0, a1, r0, r1, f) => { const q = [], n = 60; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; q.push([Math.cos(a) * (94 - r0), Math.sin(a) * (78 - r0)]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; q.push([Math.cos(a) * (94 - r1), Math.sin(a) * (78 - r1)]); } poly([q], f); }, T = Math.PI * 2;
      seg(0, T, 14, 33, '#A2917A'); seg(0.27, Math.PI - 0.3, 0, 14, '#C9BFA9'); seg(0, T, 24, 32.4, '#5A5349'); seg(0, T, 34, 50, '#87745F'); poly([oval(41.6, 25)], '#2B2722'); (EX.place.hypoOf || []).forEach(r => poly(r, '#6E5C4B')); poly([oval(41.6, 25).filter(p => p[0] > 21.3)], '#B49A74');
      const turn = (x, y, w, d, a) => [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]); poly([turn(-111.2, -96.9, 12.6, 3.6, 0.115)], '#D8CBAA'); poly([turn(-307.8, -59.7, 3.4, 7.2, 0.05)], '#D8CBAA'); poly([[[-289, -62], [-141.5, -62], [-141.5, 50], [-289, 50]]], 'rgba(150,130,104,.28)'); poly([turn(-229, -7, 8, 12, 0)], '#C0A98A'); for (const x of [-399, -368.5, -338]) poly([turn(x, 74.5 - (x + 412) * 0.077, 13, 10, -0.077)], '#B08C6C');
      for (const [y, x0, n] of [[39.3, -181.4, 17], [-49.2, -172.4, 13]]) for (let i = 0; i < n; i++) poly([turn(x0 - i * 4.75, y, 0.9, 0.9, 0)], '#D8CBAA');
    },
    hulls: HULLS, roofed, outside,
    // the lift behind the north wall, from the ground to the first floor and the terrace at the top
    lifts: [
      { at: [23.2, 62.7, 2.2, 0.38], to: [['The first floor', 23.2, 62.7, 194, 0, F1], ['The top terrace', 11.6, 62.7, 188, -20, F3]] },
      { at: [23.2, 62.7, 2.2, F1], to: [['The top terrace', 11.6, 62.7, 188, -20, F3], ['The ground', 23.2, 62.7, 194, 0, 0.38]] },
      { at: [23.2, 62.7, 2.4, F3], to: [['The first floor', 23.2, 62.7, 194, 0, F1], ['The ground', 23.2, 62.7, 194, 0, 0.38]] }
    ],
    seasons: [{ id: 'autumn', name: 'Autumn', decl: -10 }, { id: 'summer', name: 'Summer', decl: 20 }, { id: 'spring', name: 'Spring', decl: 8 }],
    opening: [
      { from: [[-150, 150, 46], [-90, 170, 56], [-20, 168, 62]], at: [[0, 0, 22], [0, 0, 20], [0, 0, 16]], secs: 26 },
      { from: [[-40, -60, 46], [0, -66, 40], [44, -52, 34]], at: [[0, 10, 4], [0, 14, 6], [-6, 16, 10]], secs: 26 },
      { from: [[-168, -76, 24], [-140, -92, 15], [-122, -128, 7]], at: [[-90, -60, 16], [-80, -50, 18], [-60, -20, 20]], secs: 26 }
    ],
    sights: [
      { id: 'colosseum', name: 'The Colosseum', by: 'Opened in the year 80', x: -40, y: 92, r: 46, z: [-2, 6], pin: [-30, 76], go: [-52, 98, 146, 12], fly: { from: [[-120, 130, 30], [-86, 126, 20], [-56, 112, 9]], at: [[-20, 50, 22], [-16, 52, 24], [-10, 56, 26]] },
        text: 'This side is the one that still stands to its full height, 159 feet. The emperor Vespasian began it in about 72, and his son Titus opened it eight years later with a hundred days of games. Around 50,000 people could watch. It is still the biggest building of its kind ever made.' },
      { id: 'numbers', name: 'Find your gate', by: 'Roman numerals over the arches', x: 0, y: 86, r: 13, small: true, z: [-2, 6], pin: [0, 83], go: [0.4, 91.5, 180, 19], fly: { from: [[-34, 92, 8], [-22, 94, 9], [-9, 95, 9]], at: [[-20, 70, 9], [-10, 76, 9.4], [-6, 78, 9.6]] },
        text: 'Look above the arches. The numbers are carved into the stone, and yours was probably marked on your ticket. With 80 ways in, a huge crowd could find its seats, and leave again, without a crush. Stadiums still copy this. The gate in the middle here has no number. It was for important people.' },
      { id: 'holes', name: 'Thousands of holes', by: 'Someone wanted the iron', x: 30, y: 82, r: 12, small: true, z: [-2, 6], pin: [33, 80], go: [28.2, 81.5, 172, 14], fly: { from: [[44, 92, 8], [38, 88, 6], [32, 84, 4]], at: [[24, 72, 7], [24, 73, 6], [25, 74, 5]] },
        text: 'These aren’t bullet holes. The blocks were held together with iron clamps instead of mortar, about 300 tons of them. In the Middle Ages iron was worth more than an old ruin, so people dug into the joints to pull the clamps out. The wall stayed up anyway.' },
      { id: 'brick', name: 'Caught as it fell', by: 'The east support. 1807', x: 108, y: 12, r: 20, z: [-2, 8], pin: [96, 12], go: [106, -2, 312, 15], fly: { from: [[134, -26, 26], [124, -8, 18], [112, 0, 9]], at: [[86, 18, 24], [84, 22, 26], [84, 22, 24]] },
        text: 'After an earthquake in 1806 this end was about to come down. The pope’s architect filled the arches with brick and leaned a huge brick wall against them. It was done in a hurry, so the stones were frozen just as they were slipping. Look at the last two arches.' },
      { id: 'south', name: 'The missing half', by: 'New white stone, laid in 2026', x: 0, y: -90, r: 34, z: [-2, 6], pin: [0, -88], go: [16, -100, 338, 10], fly: { from: [[70, -130, 24], [44, -122, 14], [20, -110, 7]], at: [[0, -60, 8], [-4, -60, 8], [-6, -60, 9]] },
        text: 'In 1349 an earthquake brought down the outer wall on this side. For centuries the heap was Rome’s quarry, and its stone went into palaces, bridges and churches. The low white blocks show where each lost pillar stood, and the numbers of the gates are set in the new pavement.' },
      { id: 'corridor', name: 'The way in', by: 'Two rings of corridors', x: -32, y: 65, r: 13, small: true, z: [-1, 6], pin: [-34, 65], go: [-26.6, 70.0, 254, 5, 0.38], fly: { from: [[-14, 73, 3.4], [-24, 71, 3.2], [-34, 67.6, 3]], at: [[-40, 65, 4], [-48, 60, 4], [-54, 55, 4]] },
        text: 'These ran all the way round, one inside the other, so that nobody had to push past anybody. Senators went straight on to the front. Everyone else climbed, and the poorer you were the higher you sat. Women were sent to the wooden benches at the very top.' },
      { id: 'balcony', name: 'The first floor', by: 'Where most visitors get their first look', x: 0, y: -46, r: 16, z: [10, 15], pin: [0, -46], go: [-4, -46.2, 8, -4, F1], fly: { from: [[-44, -40, 24], [-26, -48, 20], [-6, -50, 15]], at: [[10, 10, 6], [6, 14, 8], [2, 20, 10]] },
        text: 'What you see is mostly the skeleton. The seats of white marble lay on top of these slanting walls, and nearly all of them were carried away. The gray slopes on the far side are the concrete they rested on. Walk all the way round. It is about a quarter of a mile.' },
      { id: 'arena', name: 'The arena', by: 'Named after the sand', x: 27, y: 0, r: 13, z: [-1, 5], pin: [30, 0], go: [25.6, -3, 285, 5, 0.4], fly: { from: [[38, 0, 5], [33, -2, 4], [27, -3, 3]], at: [[-10, 6, 8], [-16, 8, 10], [-24, 10, 12]] },
        text: 'Arena is the Latin word for sand. They spread it over a wooden floor to soak up the blood. This piece of floor is modern. From here you see what a gladiator saw: 50,000 people. Most fights had rules and a referee, and trained fighters cost too much to waste.' },
      { id: 'tunnels', name: 'Under the arena', by: 'Go down the steel stair', x: -4, y: 2, r: 26, z: [-8, -3], pin: [-10, 0], go: [-9, 0.3, 90, 6, PIT], fly: { from: [[2, 27, 6], [6, 22.6, 1], [0, 21.6, -3]], at: [[-10, 4, -4], [-12, 6, -5], [-30, 12, -5]] },
        text: 'All of this was hidden below the sand, dark and lit by oil lamps. Lions, bears and men waited here. Dozens of wooden lifts, turned by hand, sent them up through trapdoors, so that they seemed to jump out of the ground. A working copy of one lift was built in 2015.' },
      { id: 'seats', name: 'The best seats', by: 'White marble, put back in the 1930s', x: 41, y: 9, r: 9, small: true, z: [-1, 5], pin: [46, 14], go: [23.4, -5.5, 72, 7, 0.4], fly: { from: [[20, -6, 9], [28, -2, 7], [36, 3, 4]], at: [[46, 14, 5], [47, 15, 5.4], [48, 15, 6]] },
        text: 'Senators sat this close, on their own cushions. Their names were cut into the marble. When a family died out, the name was chiseled off and a new one went in. This patch was put together from old pieces about ninety years ago. People now think some of it is wrong.' },
      { id: 'cross', name: 'The cross', by: 'By the north door', x: 0, y: 26.6, r: 7, small: true, z: [-1, 5], pin: [0, 29], go: [-7.2, 26.1, 80, 9, 0.4], fly: { from: [[-14, 14, 5], [-10, 20, 4], [-6, 25, 3.4]], at: [[0, 27, 3], [0, 27, 3], [0, 27, 3]] },
        text: 'In the 1700s a pope declared this a holy place, in memory of Christians killed here. Historians aren’t sure that any were. But it did save the building, because people stopped taking stone from it. On most Good Fridays the pope leads a torchlit procession here.' },
      { id: 'top', name: 'The top terrace', by: 'Take the lift behind the north wall', x: 0, y: 68, r: 30, z: [33, 37], pin: [18, 66], go: [-6, 63.9, 183, -18, F3], fly: { from: [[30, 40, 44], [20, 56, 42], [-2, 62, 38]], at: [[0, 0, 4], [0, -4, 4], [-2, -10, 4]] },
        text: 'These were the cheap seats, 113 feet up. From here a gladiator looked about as tall as your thumbnail does at arm’s length. In 1855 an English doctor listed every plant he could find growing in the ruin and counted 420 kinds. Some of them grew nowhere else in Europe.' },
      { id: 'sails', name: 'Room for a sail', by: 'The brackets near the top', x: -72, y: 80, r: 17, small: true, z: [-2, 6], pin: [-74, 74], go: [-60, 84, 150, 38], fly: { from: [[-90, 96, 40], [-76, 92, 42], [-60, 86, 44]], at: [[-44, 58, 42], [-40, 60, 43], [-36, 62, 44]] },
        text: 'See the row of stones sticking out near the top? There were 240, and each held up a wooden mast. The masts carried ropes, and the ropes carried a giant awning to keep the sun off the crowd. Sailors from the navy worked it. Nobody knows exactly how.' },
      { id: 'colossus', name: 'The Colossus', by: 'Only its footprint is left', x: -127, y: 28, r: 15, small: true, z: [-2, 5], pin: [-127, 28], go: [-137.4, 8, 44, 7], fly: { from: [[-128, -24, 13], [-134, -8, 9], [-138, 4, 4]], at: [[-120, 34, 2], [-112, 34, 4], [-108, 36, 6]] },
        text: 'A bronze statue of the emperor Nero once stood here, about 100 feet tall. After he died they gave it a crown of rays and called it the Sun. Moving it to this spot took 24 elephants. The building next to it probably got its nickname from the statue.' },
      { id: 'constantine', name: 'Arch of Constantine', by: '315. Most of it is secondhand', x: -111, y: -97, r: 28, z: [-3, 6], pin: [-111, -97], go: [-107, -124, 352, 14], fly: { from: [[-150, -140, 18], [-134, -138, 11], [-112, -130, 5]], at: [[-111, -97, 12], [-111, -97, 12], [-111, -97, 12]] },
        text: 'Constantine won Rome in a battle in 312, and this was his thank-you present. The best carvings were taken from monuments to earlier emperors, and the heads were recut to look like him. In the 1960 Olympics the marathon ended here at night. Abebe Bikila of Ethiopia won it barefoot.' },
      { id: 'fountain', name: 'The sweating post', by: 'A circle in the paving', x: -120, y: -59, r: 11, small: true, z: [-3, 5], pin: [-120, -59], go: [-113, -73, 334, -6], fly: { from: [[-96, -84, 16], [-104, -80, 10], [-112, -75, 4]], at: [[-120, -59, 0], [-120, -59, 0], [-120, -59, 0]] },
        text: 'A cone of brick and marble taller than a five-floor house stood here, with water running down its sides. Romans called it the Meta Sudans, the sweating post. Its stump lasted until 1936, when Mussolini had it cleared away to make room for a road.' },
      { id: 'ludus', name: 'The gladiator school', by: 'Found in 1937, under the street', x: 184, y: 66, r: 40, z: [-4, 8], pin: [205, 60], go: [160, 86, 140, -11], fly: { from: [[120, 104, 24], [136, 97, 18], [152, 90, 9]], at: [[200, 60, -2], [202, 58, -2], [204, 56, -2]] },
        text: 'Gladiators lived in the small rooms along the edge and trained in a little arena of their own. Half of it is still under the road. A tunnel led straight from here to the Colosseum. Many were slaves, but some signed up for the money and the fame.' },
      { id: 'venus', name: 'Temple of Venus and Roma', by: 'Designed by the emperor Hadrian', x: -196, y: -6, r: 34, z: [6, 12], pin: [-212, -8], go: [-198, -10.5, 274, 12, 8], fly: { from: [[-150, 30, 26], [-166, 14, 20], [-190, -4, 12]], at: [[-222, -7, 14], [-222, -7, 14], [-222, -7, 16]] },
        text: 'The biggest temple in Rome held two goddesses, back to back. This half was for Venus, the goddess of love. The story goes that a famous architect told Hadrian his statues were too tall: if they stood up, they would bump their heads. Hadrian didn’t laugh. In the story, he had the man killed.' },
      { id: 'terrace', name: 'The view from the temple', by: 'The best place for a picture', x: -146, y: -8, r: 24, small: true, z: [6, 12], pin: [-146, -20], go: [-143.6, -14, 84, 4, 8], fly: { from: [[-200, -30, 20], [-176, -24, 15], [-150, -16, 11]], at: [[-60, 0, 16], [-50, 0, 18], [-40, 0, 20]] },
        text: 'You can see both halves of the building at once from here, the whole side and the broken one. The rooms in the wall under your feet may have been used to store the scenery and machines for the shows. The brick end in the middle was added in the 1820s, to hold up the tall wall.' },
      { id: 'titus', name: 'Arch of Titus', by: 'About the year 81', x: -300, y: -60, r: 24, z: [3, 12], pin: [-307, -60], go: [-287.5, -60.6, 272, 11], fly: { from: [[-260, -76, 16], [-272, -70, 13], [-284, -62, 10]], at: [[-308, -60, 13], [-308, -60, 13], [-308, -60, 14]] },
        text: 'A model for nearly every triumphal arch since, the one in Paris too. In the Middle Ages a family built it into their fort. When it was freed in the 1820s the middle was about to collapse, so an architect rebuilt the sides in plainer stone. That way you can always tell old from new.' },
      { id: 'menorah', name: 'The stolen menorah', by: 'Inside the arch, on the south wall', x: -307.8, y: -60, r: 4.4, small: true, z: [3, 9], pin: [-309, -64], go: [-307.6, -58.2, 184, 28], fly: { from: [[-298, -58, 9.6], [-303, -58.6, 9.4], [-307.4, -58.6, 9.4]], at: [[-308, -62, 9.6], [-308, -62.4, 10], [-308, -62.4, 10]] },
        text: 'In the year 70 Titus’s army destroyed the Temple in Jerusalem. Here his soldiers carry its golden lamp through Rome. For centuries Rome’s Jews would not walk under this arch. When Israel was founded in 1948, the story goes, they came and walked through it the opposite way. This lamp is on Israel’s coat of arms.' },
      { id: 'forum', name: 'Down to the Forum', by: 'The Via Sacra, the oldest street in Rome', x: -352, y: -19, r: 15, small: true, z: [-4, 9], pin: [-356, -17], go: [-349, -19.5, 286, 0], fly: { from: [[-316, -56, 26], [-330, -36, 21], [-348, -20, 14]], at: [[-560, 0, -6], [-600, 6, -6], [-640, 10, -6]] },
        text: 'Generals who had won a war rode down this road to the temple on the hill at the far end, with their prisoners and their loot. The flat gray stones are lava from an old volcano outside the city. The Forum below was the center of Rome for more than a thousand years.' },
      { id: 'maxentius', name: 'The great vaults', by: 'Basilica of Maxentius. Finished about 312', x: -368, y: 44, r: 40, z: [0, 9], pin: [-368, 64], go: [-364, 24, 354, 17, 2.6], fly: { from: [[-352, -30, 24], [-358, -6, 17], [-364, 16, 10]], at: [[-368, 70, 14], [-368, 70, 15], [-368, 70, 16]] },
        text: 'This is a third of it. The middle hall was even higher, about 115 feet, and it was all poured concrete. A giant statue of Constantine sat at one end. His head alone is taller than most people. Wrestlers competed under these arches at the 1960 Olympics.' },
      { id: 'knees', name: 'The church of the knees', by: 'Santa Francesca Romana', x: -345, y: -4, r: 14, small: true, z: [0, 9], pin: [-326, -2], go: [-349, -7, 78, 12], fly: { from: [[-386, -24, 24], [-372, -12, 19], [-352, -3, 11]], at: [[-331, -1, 12], [-331, -1, 13], [-331, -1, 14]] },
        text: 'Inside are two stones with dents in them. They are said to be from Saint Peter’s knees, when he knelt to pray here. Saint Francesca looks after drivers, so every March some cars are brought here to be blessed.' }
    ]
  };
})(window);
