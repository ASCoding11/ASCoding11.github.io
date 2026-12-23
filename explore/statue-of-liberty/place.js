(function () {
  'use strict';
  EX.place = {
    id: 'statue-of-liberty', name: 'Statue of Liberty', short: 'Statue of Liberty', lat: 40.6892, noon: 0.96, hours: 15.5, dir: '/explore/statue-of-liberty/', sets: ['landmarks.js', 'around.js'],
    far: 12000, haze: 0.35, paving: [0.74, 0.80, 0.86], mirror: true, sea: true, statues: true, start: [40, -48, 320, 12], map: [-60, 60, 420],
    surfaces: ['patina', 'ashlar', 'pale', 'smooth', 'steel', 'rubble'], without: ['sand', 'clap', 'shingle', 'schist', 'brown'],
    seasons: [{ id: 'spring', name: 'Spring', decl: 5 }, { id: 'summer', name: 'Summer', decl: 21 }, { id: 'autumn', name: 'Autumn', decl: -10, noon: 0.93 }],
    opening: [{ from: [[120, -120, 10], [60, -150, 20]], at: [[-4, 5, 40], [-4, 5, 50]], secs: 20 }],
    sights: [{ id: 'lady', name: 'Statue of Liberty', by: '', x: -4, y: 5, r: 80, go: [40, -48, 320, 20], text: '' }]
  };
})();
