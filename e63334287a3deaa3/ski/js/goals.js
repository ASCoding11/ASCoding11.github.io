/*
 * Powder Flip: things to try, and what they earn. Three goals are open at a time; every three done is a level and unlocks a skier, an
 * outfit or a pair of skis. Add goals only at the end of the list, and never change an id: ids are what a save keeps.
 * at(S, e, r): true when it's done. S is the run, e an event of this step (or {}), r what this run has added up so far.
 */
(function () {
  'use strict';
  const PF = window.PF, land = (f) => (S, e) => e.t === 'land' && e.j && f(e.j, e, S), P = (i) => (S) => (S.seen || 0) > i;
  PF.GOALS = [
    ['spin360', 'Land a 360', {}, land((j) => j.sp >= 2)],
    ['back1', 'Land a backflip', {}, land((j) => j.fl >= 1 && !j.front)],
    ['far600', 'Ski {n} m in one run', { n: 600 }, (S) => S.dist >= 600],
    ['grab1', 'Hold a grab for a full second', {}, land((j) => j.gt >= 1)],
    ['pts3k', 'Score {n} in one run', { n: 3000 }, (S) => S.score >= 3000],
    ['pines', 'Reach Whisper Pines', {}, P(2)],
    ['slide1', 'Slide a log or a rail', {}, (S, e) => e.t === 'grind'],
    ['front1', 'Land a frontflip', {}, land((j) => j.fl >= 1 && j.front)],
    ['mult4', 'Reach a ×{n} multiplier', { n: 4 }, (S) => S.mult >= 4],
    ['spin540', 'Land a 540', {}, land((j) => j.sp >= 3)],
    ['far1500', 'Ski {n} m in one run', { n: 1500 }, (S) => S.dist >= 1500],
    ['bell1', 'Ring a bell', {}, (S, e) => e.t === 'bell'],
    ['cork360', 'Land a cork: a flip and a 360 together', {}, land((j) => j.fl >= 1 && j.sp >= 2)],
    ['pts12k', 'Score {n} in one run', { n: 12000 }, (S) => S.score >= 12000],
    ['lip3', 'Let go right at the lip {n} times in one run', { n: 3 }, (S, e, r) => r.lip >= 3],
    ['lake', 'Reach Glass Lake', {}, P(3)],
    ['grabs3', 'Land {n} different grabs in one run', { n: 3 }, (S, e, r) => Object.keys(r.grabs).length >= 3],
    ['close5', 'Pass {n} trees or rocks close by in one run', { n: 5 }, (S, e, r) => r.close >= 5],
    ['back2', 'Land a double backflip', {}, land((j) => j.fl >= 2 && !j.front)],
    ['switch', 'Take off backwards and land a trick', {}, land((j) => j.sw && (j.sp || j.fl))],
    ['cave', 'Reach the Blue Cave', {}, P(4)],
    ['spin720', 'Land a 720', {}, land((j) => j.sp >= 4)],
    ['stomp5', 'Stomp {n} landings in one run', { n: 5 }, (S, e, r) => r.stomp >= 5],
    ['pts30k', 'Score {n} in one run', { n: 30000 }, (S) => S.score >= 30000],
    ['gap', 'Jump a crevasse', {}, (S, e) => e.t === 'gapped'],
    ['village', 'Reach Lantern Village', {}, P(5)],
    ['roof', 'Land a trick off a rooftop', {}, (S, e, r) => r.roof > 0],
    ['air3', 'Stay in the air for {n} seconds', { n: 3 }, (S, e) => e.t === 'land' && e.air >= 3],
    ['mult8', 'Reach a ×{n} multiplier', { n: 8 }, (S) => S.mult >= 8],
    ['bells3', 'Ring {n} bells in one run', { n: 3 }, (S) => S.bells >= 3],
    ['cork720', 'Land a double cork, or a cork 720', {}, land((j) => j.fl >= 1 && j.sp >= 2 && (j.fl >= 2 || j.sp >= 4))],
    ['night', 'Reach the Northern Lights', {}, P(6)],
    ['pts75k', 'Score {n} in one run', { n: 75000 }, (S) => S.score >= 75000],
    ['clean12', 'Land {n} tricks in a row without a wobble', { n: 12 }, (S, e, r) => r.row >= 12],
    ['flip3', 'Land a triple flip', {}, land((j) => j.fl >= 3)],
    ['lap', 'See the sun come up again', {}, P(7)],
    ['one5k', 'Score {n} with one trick', { n: 15000 }, (S) => S.best.p >= 15000],
    ['spin1080', 'Land a 1080', {}, land((j) => j.sp >= 6)],
    ['pts200k', 'Score {n} in one run', { n: 200000 }, (S) => S.score >= 200000]
  ].map(([id, text, v, at]) => ({ id, text, v, at }));
  // what each level opens: [r]ider, [o]utfit, [s]kis, and which one
  PF.LEVELS = [['s', 1], ['o', 1], ['r', 1], ['s', 2], ['o', 2], ['o', 3], ['r', 2], ['s', 3], ['o', 4], ['s', 4], ['r', 3], ['s', 5], ['o', 5]];
  PF.level = (done) => Math.min(PF.LEVELS.length, Math.floor(PF.GOALS.filter((g) => done[g.id]).length / 3));
  PF.openGoals = (done) => PF.GOALS.filter((g) => !done[g.id]).slice(0, 3);
  PF.has = (done, k, i) => i === 0 || PF.LEVELS.slice(0, PF.level(done)).some((l) => l[0] === k && l[1] === i);
})();
