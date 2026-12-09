/*
 * Forkful: builds puzzles.js from the Lichess puzzle database (CC0, https://database.lichess.org/#puzzles).
 *   node make.js lichess_db_puzzle.csv          (the unpacked CSV, or any first part of it; it reads line by line)
 * Picks well-tested puzzles (rating deviation at most 80, popularity at least 85, at least 500 plays, never one Lichess
 * used as its own daily puzzle), 1 to 4 solver moves, and keeps only those that pass verify.js. Then:
 *   DAILY  7 lists of 175, one per weekday, from easiest on Monday to hardest on Sunday (BANDS below), so day n of a
 *          weekday takes the next puzzle of that weekday's list: 175 weeks (over three years) before any repeats.
 *   POOL   the practice puzzles, 120 per 100 rating points from 600 to 2600.
 * Everything is chosen by a fixed hash of the puzzle id, so running it again on the same file gives the same puzzles.
 * Running it on a newer database can change the lists, and with them every future daily puzzle: don't rerun casually.
 */
'use strict';
var fs = require('fs'), readline = require('readline'), path = require('path');
var V = require('./verify.js');

var BANDS = [[900, 1100], [1100, 1300], [1300, 1450], [1450, 1600], [1600, 1750], [1750, 1900], [1900, 2100]]; // Mon..Sun
var PER_DAY_LIST = 175, POOL_LO = 600, POOL_HI = 2600, POOL_STEP = 100, POOL_PER = 120;
// One tactic name shown after a puzzle (the first one of these Lichess tagged it with), as a short code.
var TACTICS = ['smotheredMate', 'backRankMate', 'doubleCheck', 'enPassant', 'castling', 'underPromotion', 'promotion', 'fork', 'pin', 'skewer',
  'discoveredAttack', 'xRayAttack', 'deflection', 'attraction', 'clearance', 'interference', 'intermezzo', 'capturingDefender',
  'trappedPiece', 'zugzwang', 'quietMove', 'sacrifice', 'hangingPiece', 'exposedKing', 'advancedPawn'];

function hash(s) { var x = 2166136261 >>> 0; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }

async function main() {
  var file = process.argv[2];
  if (!file) { console.error('usage: node make.js lichess_db_puzzle.csv'); process.exit(1); }
  var rl = readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity });
  var cand = [], seen = 0, bad = {};
  for await (var line of rl) {
    if (!seen++) continue; // header
    var c = line.split(',');
    if (c.length < 10) continue;
    var id = c[0], fen = c[1], moves = c[2], rating = +c[3], dev = +c[4], pop = +c[5], plays = +c[6], themes = c[7].split(' ');
    if (c[10]) continue;                                  // Lichess's own daily puzzle
    if (dev > 80 || pop < 85 || plays < 500) continue;
    if (rating < POOL_LO - 50 || rating > POOL_HI + 50) continue;
    var plies = moves.split(' ').length;
    if (plies < 2 || plies > 8) continue;
    if (themes.indexOf('equality') >= 0) continue;
    var goal = '';
    for (var k = 1; k <= 4; k++) if (themes.indexOf('mateIn' + k) >= 0) goal = 'm' + k;
    if (!goal) goal = 'w';
    var tac = -1;
    for (var t = 0; t < TACTICS.length; t++) if (themes.indexOf(TACTICS[t]) >= 0) { tac = t; break; }
    cand.push({ id: id, fen: fen.split(' ').slice(0, 4).join(' ') + ' 0 ' + (fen.split(' ')[5] || 1), moves: moves, r: rating, goal: goal, tac: tac, h: hash('forkful:' + id) });
  }
  cand.sort(function (a, b) { return a.h - b.h; });
  var used = {};
  function take(lo, hi, n, filter) {
    var out = [];
    for (var i = 0; i < cand.length && out.length < n; i++) {
      var p = cand[i];
      if (used[p.id] || p.r < lo || p.r >= hi || (filter && !filter(p))) continue;
      var why = V.verify(p.fen, p.moves, p.goal);
      if (why) { bad[why.split(':')[0]] = (bad[why.split(':')[0]] || 0) + 1; used[p.id] = 1; continue; }
      used[p.id] = 1; out.push(p);
    }
    if (out.length < n) console.warn('only ' + out.length + ' of ' + n + ' in ' + lo + '-' + hi);
    return out;
  }
  // The daily lists: a mix of goals, but every weekday list keeps at most half "win material", so mates turn up often.
  var daily = BANDS.map(function (b) {
    var mates = take(b[0], b[1], Math.ceil(PER_DAY_LIST / 2), function (p) { return p.goal !== 'w'; });
    var rest = take(b[0], b[1], PER_DAY_LIST - mates.length);
    var all = mates.concat(rest); all.sort(function (a, b2) { return a.h - b2.h; }); return all;
  });
  // Puzzles whose answer needs castling, en passant or an underpromotion are rare, so up to 15 of each go into the practice
  // pool first (checked the same way), then the pool is filled band by band.
  var pool = [];
  ['castling', 'enPassant', 'underPromotion'].forEach(function (name) {
    var ti = TACTICS.indexOf(name);
    pool = pool.concat(take(POOL_LO, POOL_HI, 15, function (p) { return p.tac === ti; }));
  });
  for (var lo = POOL_LO; lo < POOL_HI; lo += POOL_STEP) pool = pool.concat(take(lo, lo + POOL_STEP, POOL_PER));
  pool.sort(function (a, b) { return a.r - b.r || a.h - b.h; });
  function row(p) { return [p.id, p.fen, p.moves, p.r, p.goal + (p.tac >= 0 ? '.' + p.tac : '')].join('|'); }
  var out = '/* Forkful puzzles: made by make.js from the Lichess puzzle database (CC0 public domain, database.lichess.org), each one\n' +
    '   checked by verify.js. Do not edit by hand; see make.js. A row is id|FEN|moves (UCI; the first is the opponent\'s)|rating|goal[.tactic]\n' +
    '   (goal m1..m4 = mate in N, w = win material; tactic = an index into FORKFUL.tactics). */\n' +
    'window.FORKFUL={tactics:' + JSON.stringify(TACTICS) + ',\n' +
    'daily:[\n' + daily.map(function (l) { return JSON.stringify(l.map(row).join('\n')); }).join(',\n') + '],\n' +
    'pool:' + JSON.stringify(pool.map(row).join('\n')) + '};\n';
  fs.writeFileSync(path.join(__dirname, 'puzzles.js'), out);
  console.log('read', seen - 1, 'candidates', cand.length, 'daily', daily.map(function (l) { return l.length; }).join('/'), 'pool', pool.length, 'bytes', out.length);
  console.log('rejected', bad);
}
main();
