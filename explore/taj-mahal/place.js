(function (G) {
  'use strict';
  const EX = G.EX;
  EX.place = {
    id: 'taj-mahal', name: 'Taj Mahal', short: 'Taj Mahal', lat: 27.175, up: 359.72, noon: 0, hours: 9, dir: '/explore/taj-mahal/', sets: ['marble.js', 'tomb.js', 'inside.js', 'terrace.js', 'gate.js', 'garden.js'],
    haze: [0.35, 0.2], far: 14000, start: [0, -330, 0, 4], map: [0, -200, 760], level: true, mirror: true, kinds: ['neem', 'cypress', 'palm', 'elm'], woods: true, ceiling: 300,
    flags: 'flagred', walk: 'walkpave', bed: 'redfield', lamplit: true, grass: { autumn: [0.98, 0.90, 0.74], spring: [0.80, 1.0, 0.72], summer: [1.0, 0.94, 0.74] },
    surfaces: ['makrana', 'minar', 'agra', 'starpave', 'walkpave', 'flagred', 'plinthpave', 'hallfloor', 'chevron', 'jali', 'vault', 'redfield', 'stucco2'].filter(n => n !== 'stucco2'),
    without: ['lime', 'sand', 'schist', 'slate', 'tile', 'clap', 'shingle', 'brown', 'pathB', 'mulch', 'pave', 'turf'],
    kind: (x, y, h, r) => r < 1 ? 1 : 0,
    seasons: [{ id: 'autumn', name: 'Winter', decl: -20 }, { id: 'summer', name: 'Summer', decl: 22 }, { id: 'spring', name: 'Monsoon', decl: 17 }],
    rooms: [
      // the tomb: its light is worked out in inside.js
      { box: [-22.9, 22.9, -22.9, 22.9], h: [7.0, 26.5], dark: 0.03, way: [0, -26], reach: 3.2, lamp: [0, 0, 20, 1.5, 1000] },
      { disc: [0, 0, 11.6], h: [26.5, 37], dark: 0.0, way: [0, 400], reach: 5, lamp: [0, 0, 20, 1.5, 1000] },
      { box: [-150.2, -127.1, -24.5, 24.5], h: [1.6, 18], dark: 0.5, way: [-127, 0], reach: 22, lamp: [-129, 0, 1.6, 1.5, 24] },
      { box: [127.1, 150.2, -24.5, 24.5], h: [1.6, 18], dark: 0.5, way: [127, 0], reach: 22, lamp: [129, 0, 1.6, 1.5, 24] },
      { box: [-11, 11, -385, -357], h: [0, 21], dark: 0.4, way: [0, -354], reach: 18, lamp: [0, -371, 1.0, 1.5, 16] }
    ],
    opening: [], sights: []
  };
})(window);
