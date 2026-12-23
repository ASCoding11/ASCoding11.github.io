(function (G) {
  'use strict';
  const EX = G.EX, UP = 314.24, WL = -6.8;
  let pj = null; const genus = {};
  EX.place = {
    id: 'eiffel-tower', name: 'Eiffel Tower', short: 'Eiffel Tower', lat: 48.8583, up: UP, noon: 0.86, hours: 10.4, dir: '/explore/eiffel-tower/', statues: true, ceiling: 420, sets: ['floors.js', 'tower.js', 'trocadero.js', 'around.js'],
    surfaces: ['rivet', 'zinc', 'gravelled', 'pale', 'smooth', 'steel'], without: ['sand', 'clap', 'shingle', 'schist'], walk: 'gravelled', paving: [0.66, 0.63, 0.58], far: 14000,
    start: [0, 300, 180, 12], map: [-128, 128, 0], mirror: true, sea: true,
    prepare: p => { pj = p; Object.assign(genus, p.genus); },
    kind: (x, y) => genus[x.toFixed(1) + ' ' + y.toFixed(1)],
    paint: o => { pj.areas.forEach(q => { if (q[0] === 'gravelled') o.poly(o.b, q[1], '#00f'); else if (q[0] === 'town') o.poly(o.a, q[1], '#f00'); }); },
    seasons: [{ id: 'summer', name: 'Summer', decl: 18 }, { id: 'autumn', name: 'Autumn', decl: -9 }, { id: 'spring', name: 'Spring', decl: 5 }], sights: []
  };
})(window);
