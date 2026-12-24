/*
 * Explore: the Eiffel Tower, the river below it, the Champ de Mars and the Trocadéro, with Paris all round (see explore/ in README.md).
 *
 * The map here is turned: up is the way from the military school through the tower and over the bridge, which is north-west
 * (up: 314.24 degrees). So x is metres to the north-east and y metres to the north-west of the middle of the tower, and
 * directions are degrees round from the top of the map: 0 looks at the Trocadéro, 180 at the military school.
 * For each sight: x, y, r: how close you have to come for its card; z: [from, to], the heights of your eyes that count;
 * small: it wins over bigger ones round it; pin: where the map marks it, if not at x, y; go: where the map puts you
 * [x, y, direction, tilt, height]; fly: the tour's flight past it, as points [x, y, height] to fly through and to
 * look at (level: heights here are above the foot of the tower, not above the ground below them). lifts: doors that take you up or down: at [x, y, how near, height of the floor], to: [[name, ...go], ...].
 *
 * Every fact here was checked against a published page in December 2026 (listed in README.md); the words are our own.
 */
(function (G) {
  'use strict';
  const EX = G.EX, UP = 314.24, WL = -6.8, E1 = 57.63, E2 = 115.73, E3 = 276.13, OPEN = 279.95, VIEW = 22.3;
  let pj = null; const genus = {};
  const one = ['1st floor', 15.2, 14.6, 225, -7, E1], two = ['2nd floor', 8.2, 18.8, 12, -9, E2], top = ['Top', 1.5, 6.9, 8, -8, E3], down = ['Ground', 33.4, 33.4, 225, 24, 0];

  /* ---------- the lifts that go up and down by themselves, and the boats ---------- */
  // how far the middle of a leg is from the middle of the tower, both ways, at each height (see C in floors.js)
  const LEG = [[3, 49.45], [10, 45.94], [30, 35.89], [48.5, 26.59], [57.63, 23.06], [62, 21.77], [70, 19.57], [78, 17.58], [86, 15.78], [94, 14.19], [102, 12.77], [110, 11.48], [115.73, 10.67]];
  const legAt = h => { let i = 1; while (i < LEG.length - 1 && LEG[i][0] < h) i++; const [a, u] = LEG[i - 1], [b, v] = LEG[i]; return u + (v - u) * Math.max(0, Math.min(1, (h - a) / (b - a))); };
  // where a cabin is, t seconds into its round: [seconds, height] stops, easing in and out between them
  const along = (t, stops) => { const T = stops[stops.length - 1][0]; t = ((t % T) + T) % T; let i = 1; while (i < stops.length - 1 && stops[i][0] < t) i++; const [a, u] = stops[i - 1], [b, v] = stops[i], s = (t - a) / (b - a); return u + (v - u) * s * s * (3 - 2 * s); };
  const ROUND = [[0, 2.2], [14, 2.2], [48, E1], [60, E1], [98, E2], [114, E2], [152, E1], [162, E1], [196, 2.2]], SHAFT = [[0, E2], [16, E2], [96, E3 - 2.7], [112, E3 - 2.7], [192, E2]];
  // the boats keep to the right, down one side of the river and back up the other, through two arches of the bridge
  const RIVER = [[-660, 184], [-500, 184], [-336, 212], [-60, 245.6], [0, 247.7], [60, 250], [336, 247], [500, 192], [740, 44], [960, -168], [990, -176], [984, -146], [766, 72], [520, 222], [340, 278], [60, 281.6], [0, 279.5], [-60, 277.4], [-336, 244], [-500, 216], [-660, 217], [-684, 200]];
  function live(W, T) {
    const S = EX.surf, V3 = T.Vector3, c = new T.CatmullRomCurve3(RIVER.map(q => new V3(q[0], 0, -q[1])), true, 'centripetal'); c.arcLengthDivisions = 900; const len = c.getLength(), p = new V3(), d = new V3(), one = new V3(1, 1, 1), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ');
    const put = (id, x, y, z, a, r) => { e.set(r || 0, a, 0); q.setFromEuler(e); p.set(x, y, z); (W.movers[id] || []).forEach(m => { m.matrix.compose(p, q, one); m.matrixWorldNeedsUpdate = true; }); };
    return t => {
      [['lift0', 1, 1, 0], ['lift1', -1, 1, 71], ['lift3', 1, -1, 132]].forEach(([id, sx, sy, o]) => { const h = along(t + 30 + o, ROUND), k = legAt(h) - 0.9; put(id, sx * k, h, -sy * k, 0); });
      const a = along(t + 40, SHAFT); put('top0', -1.12, a, 0, 0); put('top1', 1.12, E2 + E3 - 2.7 - a, 0, 0);
      [0.115, 0.71].forEach((f, i) => { const v = 3.1, u = (f + t * v / len) % 1; c.getPointAt(u, p); c.getTangentAt(u, d); const x = p.x, z = p.z; if (S.uWake.value) S.uWake.value[i].set(x, z, d.x * 1.9, d.z * 1.9); put('boat' + i, x, WL + 0.03 * Math.sin(t * 0.7 + i), z, Math.atan2(-d.z, d.x), 0.006 * Math.sin(t * 0.53 + i * 2)); });
    };
  }
  const leg = (x, y) => [[x, y], [-y, x], [y, -x]];      // the same spot in the legs that have lifts: the north, the west and the east

  EX.place = {
    id: 'eiffel-tower', name: 'Eiffel Tower', short: 'Eiffel Tower', lat: 48.8583, level: true, up: UP, noon: 1.9, hours: 17.4, dir: '/explore/eiffel-tower/', statues: true, ceiling: 420, sets: ['floors.js', 'tower.js', 'around.js', 'trocadero.js', 'skyline.js'],
    surfaces: ['rivet', 'zinc', 'gravelled', 'setts', 'pale', 'smooth', 'steel', 'ashlar'], without: ['sand', 'clap', 'shingle', 'schist', 'pathB'], walk: 'gravelled', flags: 'setts', paving: [0.66, 0.63, 0.58], haze: [0.14, 0.1], far: 14000, woods: true,
    start: [0, 262, 180, 14], map: [0, 190, 620], mirror: true, sea: true, live,
    close: [[-38, -38, 26, 0, E2 + 3], [0, 0, 11, E3 - 1, OPEN + 4]],      // the stairs and the top: the camera may come nearer to things here
    // Gustave Eiffel's room; then the lamps that come on at dusk. They are laid out our own way: a band of light at each floor, not the tower's real show
    rooms: [
      { box: [-3.6, 3.6, -3.62, -0.6], h: [OPEN - 0.1, OPEN + 2.75], dark: 0.55, way: [0, -5], reach: 5, lamp: [0.2, -2.6, OPEN + 2.5, 1.7, 3.4] },
      { disc: [0, 0, 40], h: [50, 65], flood: [0.26, 0.8], reach: 3 },
      { disc: [0, 0, 24], h: [108, 121], flood: [0.26, 0.8], reach: 2 },
      { disc: [0, 0, 12], h: [264, 290], flood: [0.30, 0.9], reach: 1 },
      { disc: [0, 530, 62], h: [2, 22.2], flood: [0.30, 0.10], reach: 10 },
      { box: [-216, 216, 586, 690], h: [15, 46], flood: [0.34, 0.10], reach: 3 },
      { box: [-19.5, 19.5, 171, 325], h: [-7, 0.2], flood: [0.42, 0.16], reach: 0.6 }
    ],
    prepare: p => {
      pj = p; Object.assign(genus, p.genus); p.steps = p.steps.filter(q => !q[1].some(v => Math.abs(v[0]) < 67 && v[1] > 398 && v[1] < 636 || Math.abs(v[0]) < 62 && v[1] > 150 && v[1] < 345));   // those stairs are built by hand
      // the long pool below the Trocadéro has two levels: the pool, and the ledge its water cannons stand on
      const i = p.areas.findIndex(q => q[0] === 'water' && q[2] === 2.6), two = r => [...r.map(q => [-q[0], q[1]]).reverse(), ...r];
      if (i >= 0) p.areas.splice(i, 1, ['water', [two([[2.3, 402.4], [5, 403.2], [7.8, 404.9], [10.1, 407.2], [11.6, 410.2], [12.4, 415.8], [12.4, 504], [29.9, 504], [29.9, 508.8], [11.3, 508.6], [10.4, 512.4], [9.1, 514.7], [6.2, 517.7], [3.4, 519]])], 2.6], ...[1, -1].map(s => ['water', [[[29.9, 508.9], [29.9, 513], [15.3, 513], [15.3, 519.7], [11.2, 519.7], [11.2, 523.8], [3.6, 523.8], [3.6, 519.1], [6.3, 517.9], [9.3, 514.9], [10.6, 512.5], [11.5, 508.9]].map(q => [s * q[0], q[1]])], 4.3]));
    },
    kind: (x, y) => genus[x.toFixed(1) + ' ' + y.toFixed(1)],
    paint: o => { pj.areas.forEach(q => { if (q[0] === 'gravelled') o.poly(o.b, q[1], '#00f'); else if (q[0] === 'town') o.poly(o.a, q[1], '#f00'); }); },
    seasons: [{ id: 'summer', name: 'Summer', decl: 18 }, { id: 'autumn', name: 'Autumn', decl: -9, noon: 1.62 }, { id: 'spring', name: 'Spring', decl: 5 }],
    opening: [
      { from: [[-210, 262, 6], [-120, 256, 9], [-30, 262, 16]], at: [[0, 0, 120], [0, 0, 130], [0, 0, 140]], secs: 26 },
      { from: [[92, 470, 46], [40, 520, 48], [-26, 566, 40]], at: [[0, 0, 110], [0, 0, 118], [0, 0, 124]], secs: 26 },
      { from: [[-150, -230, 60], [-60, -260, 88], [50, -230, 116]], at: [[0, 0, 110], [0, 0, 130], [0, 20, 150]], secs: 26 }
    ],
    lifts: [
      ...[...leg(49, 34.6), ...leg(34.6, 49)].map(q => ({ at: [...q, 2.8, 0], to: [one, two, top] })),
      ...leg(23.06, 18.2).map(q => ({ at: [...q, 2.2, E1], to: [two, top, down] })),
      ...leg(10.67, 15).map(q => ({ at: [...q, 1.7, E2], to: [one, down, top] })),
      ...[-1, 1].map(s => ({ at: [s * 5.7, 0, 2.0, E2], to: [top, one, down] })),
      ...[-1, 1].map(s => ({ at: [s * 4.9, 0, 1.5, E3], to: [two, one, down] }))
    ],
    sights: [
      { id: 'tower', name: 'The Eiffel Tower', short: 'Eiffel Tower', by: '1889. Gustave Eiffel’s company', x: 0, y: 0, r: 62, tall: 330, z: [-3, 40], go: [0, -205, 0, 25], fly: { from: [[-96, -190, 10], [-20, -170, 40], [70, -128, 96]], at: [[0, 0, 80], [0, 0, 110], [0, 0, 170]], secs: 15 },
        text: 'It took two years, two months and five days to build, for a world’s fair, and it was only meant to stay up for twenty years. It is 1,083 feet tall. There are 18,038 pieces of iron in it and two and a half million rivets, and every few years all of it gets a new coat of paint: about 60 tons each time, put on by hand.' },
      { id: 'names', name: 'Seventy-two names', short: 'Names', by: 'In gold letters two feet high', x: 0, y: 82, r: 15, small: true, z: [-3, 12], pin: [0, 74], go: [9, 80, 186, 33], fly: { from: [[-30, 74, 34], [-6, 66, 46], [16, 60, 52]], at: [[-10, 34, 53], [2, 34, 54], [14, 34, 54]] },
        text: 'Look under the first floor. Eighteen names run along each side: French scientists, engineers and mathematicians whose work made a tower like this one possible. All seventy-two are men. In January 2026 a list of seventy-two women was put forward to join them.' },
      { id: 'stairs', name: 'The stairs', by: 'Up the south leg', x: -49, y: -34, r: 10, small: true, z: [-3, 14], pin: [-49, -44], go: [-49, -29.5, 180, 8], fly: { from: [[-26, -12, 6], [-36, -22, 12], [-30, -24, 30]], at: [[-49, -44, 5], [-46, -46, 18], [-36, -36, 38]] },
        text: 'Go through the gap in the stone and you can walk all the way to the second floor. There are more than 300 steps to each floor. The other three legs have lifts that climb at a slant. In a year they travel about 64,000 miles, which is more than twice round the Earth.' },
      { id: 'eiffel', name: 'Gustave Eiffel', by: '1929. After Antoine Bourdelle', x: 34.2, y: 66.5, r: 7, small: true, go: [33.4, 71.5, 172, 5], fly: { from: [[42, 78, 4], [37, 74, 3], [33, 72, 2.6]], at: [[34, 66, 2.6], [34, 66, 2.7], [34, 66, 3]] },
        text: 'His name is on it, but the first sketch came from two engineers in his company, Maurice Koechlin and Émile Nouguier. The architect Stephen Sauvestre added the arches, which are mostly there for looks. Eiffel also worked out the iron skeleton inside the Statue of Liberty.' },
      { id: 'first', name: 'First floor', by: '187 feet up', x: 0, y: 0, r: 38, z: [E1, E1 + 4], pin: [-22, 8], go: one.slice(1), fly: { from: [[-60, 60, 66], [-40, 48, 66], [-18, 44, 68]], at: [[0, 10, 60], [0, 10, 59], [4, 6, 58]] },
        text: 'The strip of floor round the big opening is made of glass, so you can look down between your shoes. The bit of winding stair on the open side used to go on up to the top. It was taken down in 1983 and cut into pieces, and people from all over the world bought them.' },
      { id: 'second', name: 'Second floor', by: '377 feet up', x: 0, y: 0, r: 24, z: [E2, E2 + 7.5], pin: [22, -4], go: two.slice(1), fly: { from: [[58, 40, 124], [36, 40, 124], [16, 42, 126]], at: [[0, 0, 118], [0, 0, 118], [0, 0, 119]] },
        text: 'Lots of people like this view best: high enough to see everything, and low enough to still make out the café tables. The lift to the top leaves from the hall in the middle. A restaurant from the summit was once shipped to New Orleans, bolt by bolt, because it was too heavy to keep up there.' },
      { id: 'top', name: 'The top', short: 'Top', by: '906 feet up', x: 0, y: 0, r: 10, z: [E3, OPEN + 4], pin: [0, 20], go: top.slice(1), fly: { from: [[46, 30, 286], [24, 34, 286], [-6, 36, 288]], at: [[0, 0, 278], [0, 0, 280], [-1, 0, 281]] },
        text: 'Stairs inside the glass lead to an open deck. Look for the Arc de Triomphe, the gold dome where Napoleon is buried, and the white church on its hill. In a strong wind the tower sways up to three and a half inches. The sun moves it more: the warm side stretches, and the tip leans up to seven inches away.' },
      { id: 'room', name: 'Eiffel’s room at the top', short: 'Eiffel’s room', by: 'Open deck, south-east side', x: 0, y: -5.2, r: 3, small: true, z: [OPEN, OPEN + 4], pin: [0, -20], go: [0.2, -5.4, 0, -4, OPEN], fly: { from: [[10, -15, 283], [4, -11, 282.4], [0.5, -8.4, 281.8]], at: [[0, -2, 281.4], [0, -2, 281.3], [0, -2, 281.2]] },
        text: 'Eiffel kept this little room for himself, and plenty of rich people offered him money for a night in it. He always said no. Thomas Edison did get an invitation, in September 1889. In the real room, wax figures of the two of them and of Eiffel’s daughter Claire still sit here talking.' },
      { id: 'bridge', name: 'Pont d’Iéna', by: '1814. Widened for the fair of 1937', x: 0, y: 248, r: 74, z: [-3, 14], go: [8, 318, 184, 13], fly: { from: [[92, 300, 4], [66, 270, 6], [40, 232, 12]], at: [[0, 250, 0], [0, 240, 1], [0, 200, 8]] },
        text: 'Napoleon had this bridge built and named it for a battle he had won against the Prussians. When he lost his throne, they wanted to blow it up. The four stone warriors with their horses are a Gaul, a Roman, a Greek and an Arab. Since 2024 only walkers and bikes can cross.' },
      { id: 'river', name: 'The Seine', by: 'Port de la Bourdonnais', x: 104, y: 196, r: 40, z: [-7, 0.5], go: [60, 195, 50, 0], fly: { from: [[36, 236, 3], [76, 240, 4], [120, 244, 7]], at: [[104, 216, -4], [146, 216, -4], [210, 214, -3]] },
        text: 'The long boats with glass roofs take people past Notre-Dame and back. In July 2024 the Olympic Games opened on this river: instead of marching into a stadium, the teams came by boat, in the pouring rain, and the last of them got off right by this bridge.' },
      { id: 'fountain', name: 'Warsaw Fountain', short: 'Fountain', by: '1937. Roger-Henri Expert', x: 0, y: 470, r: 74, z: [-3, 14], go: [-24, 497, 60, 4], fly: { from: [[-40, 392, 8], [-34, 450, 14], [-4, 540, 20]], at: [[0, 480, 6], [0, 510, 6], [0, 0, 100]], secs: 14 },
        text: 'The twenty bronze cannons really do fire water, 164 feet down the pool towards the tower. They were made for the world’s fair of 1937, the last one Paris has held. Hitler’s Germany and Stalin’s Soviet Union put up their pavilions at the bottom of this garden, one on each side, facing each other.' },
      { id: 'view', name: 'The view from the Trocadéro', short: 'Trocadéro view', by: 'Where everyone takes the picture', x: 0, y: 604, r: 44, z: [VIEW, VIEW + 7], pin: [0, 596], go: [0, 588.4, 180, 6, VIEW], fly: { from: [[-13, 654, 29], [-7, 618, 27], [0, 584, 26]], at: [[0, 0, 90], [0, 0, 100], [0, 0, 110]] },
        text: 'You are standing on the roof of a theater. The two curved wings on either side of you are the Palais de Chaillot, full of museums. In December 1948 the United Nations met here and adopted the Universal Declaration of Human Rights, and the square behind you is named for it.' },
      { id: 'gilt', name: 'The golden statues', by: '1937. By eight different sculptors', x: 0, y: 655, r: 28, z: [VIEW, VIEW + 9], go: [15.5, 641, 44, 5, 24.5], fly: { from: [[8, 634, 28], [12, 648, 27.4], [12, 664, 27.4]], at: [[23, 650, 27], [23, 660, 27], [23, 671, 27]] },
        text: 'There are eight of these, four to a side. Each was made by a different sculptor and has a name of its own, such as Morning, Spring, Youth and Birds. In the late afternoon they catch the sun and you can see them shining from the first floor of the tower.' },
      { id: 'mars', name: 'Champ de Mars', by: 'The Field of Mars', x: 0, y: -400, r: 200, z: [-3, 14], go: [0, -468, 0, 12], fly: { from: [[22, -580, 14], [10, -480, 8], [0, -372, 9]], at: [[0, 0, 100], [0, 0, 110], [0, 0, 120]] },
        text: 'Mars was the Roman god of war, and this was a drill ground for soldiers. In August 1783 the first balloon filled with hydrogen took off here, with nobody in it. It came down in a village thirteen miles away, where the frightened farmers attacked it with pitchforks.' },
      { id: 'school', name: 'École Militaire', by: '1751. Ange-Jacques Gabriel', x: 0, y: -850, r: 60, z: [-3, 14], pin: [0, -900], go: [8, -834, 185, 11], fly: { from: [[-70, -800, 14], [-30, -812, 16], [20, -806, 22]], at: [[0, -900, 14], [0, -900, 15], [0, -900, 16]] },
        text: 'King Louis XV founded this school to train officers from poor noble families. Its most famous student was fifteen when he arrived in 1784, with a strong Corsican accent. Napoleon Bonaparte finished the two-year course in one year, and it is still a military school today.' }
    ]
  };
})(window);
