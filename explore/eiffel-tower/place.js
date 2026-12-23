(function (G) {
  'use strict';
  const EX = G.EX, UP = 314.24, WL = -6.8;
  let pj = null; const genus = {};
  EX.place = {
    id: 'eiffel-tower', name: 'Eiffel Tower', short: 'Eiffel Tower', lat: 48.8583, up: UP, noon: 0.86, hours: 10.4, dir: '/explore/eiffel-tower/', statues: true, ceiling: 420, sets: ['floors.js', 'tower.js', 'around.js', 'trocadero.js', 'skyline.js'],
    surfaces: ['rivet', 'zinc', 'gravelled', 'setts', 'pale', 'smooth', 'steel'], without: ['sand', 'clap', 'shingle', 'schist', 'pathB'], walk: 'gravelled', flags: 'setts', paving: [0.66, 0.63, 0.58], far: 14000,
    start: [0, 300, 180, 12], map: [-128, 128, 0], mirror: true, sea: true,
    prepare: p => {
      pj = p; Object.assign(genus, p.genus); p.steps = p.steps.filter(q => !q[1].some(v => Math.abs(v[0]) < 67 && v[1] > 398 && v[1] < 636 || Math.abs(v[0]) < 62 && v[1] > 150 && v[1] < 345));   // those stairs are built by hand
      // the long pool below the Trocadéro has two levels: the pool, and the ledge its water cannons stand on
      const i = p.areas.findIndex(q => q[0] === 'water' && q[2] === 2.6), two = r => [...r.map(q => [-q[0], q[1]]).reverse(), ...r];
      if (i >= 0) p.areas.splice(i, 1, ['water', [two([[2.3, 402.4], [5, 403.2], [7.8, 404.9], [10.1, 407.2], [11.6, 410.2], [12.4, 415.8], [12.4, 504], [29.9, 504], [29.9, 508.8], [11.3, 508.6], [10.4, 512.4], [9.1, 514.7], [6.2, 517.7], [3.4, 519]])], 2.6], ...[1, -1].map(s => ['water', [[[29.9, 508.9], [29.9, 513], [15.3, 513], [15.3, 519.7], [11.2, 519.7], [11.2, 523.8], [3.6, 523.8], [3.6, 519.1], [6.3, 517.9], [9.3, 514.9], [10.6, 512.5], [11.5, 508.9]].map(q => [s * q[0], q[1]])], 4.3]));
    },
    kind: (x, y) => genus[x.toFixed(1) + ' ' + y.toFixed(1)],
    paint: o => { pj.areas.forEach(q => { if (q[0] === 'gravelled') o.poly(o.b, q[1], '#00f'); else if (q[0] === 'town') o.poly(o.a, q[1], '#f00'); }); },
    seasons: [{ id: 'summer', name: 'Summer', decl: 18 }, { id: 'autumn', name: 'Autumn', decl: -9 }, { id: 'spring', name: 'Spring', decl: 5 }], sights: []
  };
})(window);
