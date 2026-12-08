/*
 * Forkful: checks the shipped puzzles.js. Run from anywhere: node e63334287a3deaa3/forkful/check.js
 * Every puzzle must pass verify.js (legal position, legal line, the line works) and the lists must be the right shape:
 * seven daily lists of 175 in their weekday's rating band, no puzzle twice anywhere, the pool sorted by rating.
 * It also replays the rules engine on the standard perft positions, so a change to chess.js that breaks a rule fails here.
 * Exits 1 on any problem.
 */
'use strict';
var fs = require('fs'), vm = require('vm'), path = require('path');
var C = require('./chess.js'), V = require('./verify.js');
var errs = [];
var PERFT = [[C.START, 4, 197281], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238], ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379]];
PERFT.forEach(function (t) { var n = C.perft(C.parseFen(t[0]), t[1]); if (n !== t[2]) errs.push('perft ' + t[0] + ' depth ' + t[1] + ': ' + n + ', expected ' + t[2]); });

var ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'puzzles.js'), 'utf8'), ctx);
var F = ctx.window.FORKFUL, seen = {}, n = 0, goals = {};
var BANDS = [[900, 1100], [1100, 1300], [1300, 1450], [1450, 1600], [1600, 1750], [1750, 1900], [1900, 2100]];
function each(rows, where, band) {
  rows.split('\n').forEach(function (row, i) {
    var c = row.split('|'), id = c[0], goal = c[4].split('.')[0], tac = c[4].split('.')[1];
    n++;
    if (c.length !== 5) { errs.push(where + ' row ' + i + ': needs 5 fields'); return; }
    if (seen[id]) errs.push(id + ' appears twice'); seen[id] = 1;
    if (tac != null && !F.tactics[+tac]) errs.push(id + ': unknown tactic ' + tac);
    if (band && (+c[3] < band[0] || +c[3] >= band[1])) errs.push(id + ' rating ' + c[3] + ' is outside ' + where);
    var why = V.verify(c[1], c[2], goal); if (why) errs.push(id + ' (' + where + '): ' + why);
    goals[goal] = (goals[goal] || 0) + 1;
  });
}
if (F.daily.length !== 7) errs.push('need 7 daily lists');
F.daily.forEach(function (l, d) { if (l.split('\n').length !== 175) errs.push('daily list ' + d + ' has ' + l.split('\n').length); each(l, 'daily ' + d, BANDS[d]); });
each(F.pool, 'pool');
var r = F.pool.split('\n').map(function (x) { return +x.split('|')[3]; });
for (var i = 1; i < r.length; i++) if (r[i] < r[i - 1]) { errs.push('pool is not sorted by rating at ' + i); break; }
console.log(n + ' puzzles checked; goals ' + JSON.stringify(goals) + '; pool ratings ' + r[0] + '-' + r[r.length - 1]);
if (errs.length) { console.log(errs.slice(0, 50).join('\n')); console.log(errs.length + ' problems'); process.exit(1); }
console.log('all good');
