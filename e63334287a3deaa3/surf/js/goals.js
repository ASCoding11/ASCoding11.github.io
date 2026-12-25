/*
 * Greenroom: things to try, and what they earn. Three goals are open at a time; every three done is a level and unlocks a surfer, a suit
 * or a board. Add goals only at the end of the list, and never change an id: ids are what a save keeps.
 * at(S, e, r): true when it's done. S is the run, e an event of this step (or {}), r what this run has added up so far (game.js, tally):
 * r.n moves by name, r.perfect, r.row clean ones in a row, r.grabs. e.j is the air just landed { sp half turns, fl flips, front, gs grabs }.
 */
(function () {
  'use strict';
  const SF = window.SF, move = (n) => (S, e) => e.t === 'move' && e.n === n, land = (f) => (S, e) => e.t === 'land' && !!e.j && f(e.j, e, S), reach = (n) => (S) => S.n >= n;
  SF.GOALS = [
    // standing up, going along, going up and down
    ['pop1', 'Stand up on a wave', {}, (S, e) => e.t === 'pop'],
    ['far150', 'Surf {n} m in one run', { n: 150 }, (S) => S.dist >= 150],
    ['bottom', 'Do a bottom turn', {}, move('Bottom turn')],
    ['snap1', 'Go up and do a snap at the top', {}, (S, e) => e.t === 'move' && (e.n === 'Snap' || e.n === 'Off the lip')],
    ['wave1', 'Ride a wave to its very end', {}, (S) => S.waves >= 1],
    ['carve1', 'Do a carve', {}, move('Carve')],
    ['tube1', 'Get inside a barrel', {}, (S, e) => e.t === 'in'],
    ['cut1', 'Do a cutback on a slow part', {}, move('Cutback')],
    ['air1', 'Land an air', {}, (S, e) => e.t === 'land' && !!e.n],
    ['pts2k', 'Score {n} in one run', { n: 2500 }, (S) => S.score >= 2500],
    // the places and the harder moves
    ['tube2', 'Stay in one barrel for {n} seconds', { n: 2 }, (S) => S.tubeNow >= 2],
    ['pop2', 'Stand up with perfect timing', {}, (S, e) => e.t === 'pop' && e.q === 2],
    ['cove', 'Reach Slate Cove', {}, reach(2)],
    ['float1', 'Ride a floater along the top', {}, move('Floater')],
    ['mult4', 'Reach a ×{n} multiplier', { n: 4 }, (S) => S.mult >= 4],
    ['spin360', 'Land a 360', {}, land((j) => j.sp >= 2)],
    ['grab1', 'Grab the board in the air and land it', {}, land((j) => j.gs.length > 0)],
    ['far1000', 'Surf {n} m in one run', { n: 1000 }, (S) => S.dist >= 1000],
    ['climb1', 'Climb up off the foam and keep going', {}, move('Foam climb')],
    ['pts10k', 'Score {n} in one run', { n: 10000 }, (S) => S.score >= 10000],
    ['perfect10', 'Do {n} Perfect moves in one run', { n: 10 }, (S, e, r) => r.perfect >= 10],
    ['dusk', 'Reach Ember Bay', {}, reach(3)],
    ['round1', 'Do a roundhouse: out, back to the foam, and round again', {}, move('Roundhouse')],
    ['spit1', 'Get blown out of a barrel', {}, (S, e) => e.t === 'spit'],
    ['back1', 'Land a backflip', {}, land((j) => j.fl >= 1 && !j.front)],
    ['mult8', 'Reach a ×{n} multiplier', { n: 8 }, (S) => S.mult >= 8],
    ['tube4', 'Stay in one barrel for {n} seconds', { n: 4 }, (S) => S.tubeNow >= 4],
    ['night', 'Reach Moonrise', {}, reach(4)],
    ['front1', 'Land a frontflip', {}, land((j) => j.fl >= 1 && j.front)],
    ['pts30k', 'Score {n} in one run', { n: 30000 }, (S) => S.score >= 30000],
    ['grabs3', 'Land {n} different grabs in one run', { n: 3 }, (S, e, r) => Object.keys(r.grabs).length >= 3],
    ['spin540', 'Land a 540', {}, land((j) => j.sp >= 3)],
    ['tubes15', 'Spend {n} seconds in barrels in one run', { n: 15 }, (S) => S.tubeT >= 15],
    ['row30', 'Do {n} moves in a row with none of them Sketchy', { n: 30 }, (S, e, r) => r.row >= 30],
    ['mix1', 'Land a flip or a 360 with a grab in it', {}, land((j) => j.gs.length > 0 && (j.sp >= 2 || j.fl >= 1))],
    ['pts75k', 'Score {n} in one run', { n: 75000 }, (S) => S.score >= 75000],
    ['lap', 'Surf all five places and see the sun come up again', {}, reach(5)],
    ['one25k', 'Score {n} with one move', { n: 25000 }, (S) => S.best.p >= 25000],
    ['pts150k', 'Score {n} in one run', { n: 150000 }, (S) => S.score >= 150000]
  ].map(([id, text, v, at]) => ({ id, text, v, at }));
  // what each level opens: [r]ider, [o]utfit, [b]oard, and which one
  SF.LEVELS = [['b', 1], ['o', 1], ['r', 1], ['b', 2], ['o', 2], ['o', 3], ['r', 2], ['b', 3], ['o', 4], ['b', 4], ['r', 3], ['b', 5], ['o', 5]];
  SF.level = (done) => Math.min(SF.LEVELS.length, Math.floor(SF.GOALS.filter((g) => done[g.id]).length / 3));
  SF.openGoals = (done) => SF.GOALS.filter((g) => !done[g.id]).slice(0, 3);
  SF.has = (done, k, i) => i === 0 || SF.LEVELS.slice(0, SF.level(done)).some((l) => l[0] === k && l[1] === i);
})();
