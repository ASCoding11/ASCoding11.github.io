/*
 * Forkful: the checks every puzzle must pass, shared by make.js (which picks puzzles) and check.js (which re-checks the
 * shipped file). Node only. verify(fen, moves, goal) returns '' when the puzzle is sound, or the reason it isn't:
 *   - the FEN parses and the position could happen in a real game (chess.js problems(): one king each, no pawns on the
 *     back ranks, the side not to move isn't in check, castling rights and the en passant square make sense, and so on);
 *   - every move of the line (the opponent's first move, then the solution with the replies) is legal in turn;
 *   - the line works: for 'mN' (mate in N) the line is exactly N moves for the solver and ends in checkmate; for 'w'
 *     (win material) the solver ends at least 2 points of material up on where they started (pawn 1, knight and bishop 3,
 *     rook 5, queen 9), after the best captures that follow are played out (a small capture-only search), or mates.
 */
'use strict';
var C = require('./chess.js');

function evalSide(s, c) { return C.material(s, c) - C.material(s, C.other(c)); }
// Capture-only search: the score for the side to move, assuming both sides take whatever is good for them.
function qsearch(s, alpha, beta, depth) {
  var moves = C.legal(s);
  if (!moves.length) return C.inCheck(s) ? -1000 : 0;
  var stand = evalSide(s, s.turn);
  if (depth <= 0) return stand;
  if (stand >= beta) return stand;
  if (stand > alpha) alpha = stand;
  var caps = moves.filter(function (m) { return m.cap || m.promo; });
  caps.sort(function (a, b) { return (C.VALUE[(b.cap || 'p').toLowerCase()] - C.VALUE[(a.cap || 'p').toLowerCase()]); });
  for (var i = 0; i < caps.length; i++) {
    var v = -qsearch(C.make(s, caps[i]), -beta, -alpha, depth - 1);
    if (v >= beta) return v;
    if (v > alpha) alpha = v;
  }
  return alpha;
}

function verify(fen, moves, goal) {
  var s;
  try { s = C.parseFen(fen); } catch (e) { return 'bad FEN: ' + e.message; }
  var p = C.problems(s); if (p.length) return 'illegal position: ' + p.join(', ');
  var list = String(moves).trim().split(/\s+/);
  if (list.length < 2 || list.length % 2) return 'the line must be the opponent\'s move then solver/reply pairs ending on the solver';
  var positions = [s];
  for (var i = 0; i < list.length; i++) {
    var m = C.findUci(s, list[i]);
    if (!m) return 'move ' + (i + 1) + ' (' + list[i] + ') is not legal';
    s = C.make(s, m); positions.push(s);
    if (i < list.length - 1 && C.status(s) === 'mate') return 'mate before the end of the line';
    if (i < list.length - 1 && !C.legal(s).length) return 'stalemate inside the line';
  }
  var start = positions[1], solver = start.turn, n = list.length / 2;
  var mate = C.status(s) === 'mate';
  var mm = /^m([1-5])$/.exec(goal);
  if (mm) {
    if (+mm[1] !== n) return 'mate in ' + mm[1] + ' but the line has ' + n + ' solver moves';
    if (!mate) return 'the line does not end in checkmate';
    return '';
  }
  if (goal !== 'w') return 'unknown goal ' + goal;
  if (mate) return '';
  var before = evalSide(start, solver);
  var after = -qsearch(s, -10000, 10000, 8); // s has the opponent to move
  if (after - before < 2) return 'wins only ' + (after - before) + ' points of material';
  return '';
}
module.exports = { verify: verify, qsearch: qsearch };
