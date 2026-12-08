/*
 * Forkful's chess rules, written for this site (no libraries). Sets window.ForkChess in the browser and module.exports in
 * Node, so the page and check.js use exactly the same rules. Squares are numbers 0..63: a1 = 0, b1 = 1 ... h8 = 63
 * (file = sq & 7, rank = sq >> 3). A position is { b: [64 piece letters or ''], turn: 'w'|'b', castle: 'KQkq' subset,
 * ep: en passant target square or -1, half, full }. White pieces are upper case (PNBRQK), black lower case.
 * A move is { from, to, piece, cap (captured letter or ''), promo (letter or ''), flag: '' | 'ep' | 'K' | 'Q' | 'dbl' }.
 * Covered: every legal move, check, checkmate and stalemate, castling (not out of, through or into check, rights lost when
 * the king or that rook moves or the rook is taken), en passant (only when it doesn't leave the king in check), and
 * promotion to any of the four pieces. perft() is there so the move generator can be checked against known counts.
 */
(function (root) {
  'use strict';
  var FILES = 'abcdefgh';
  var N_OFF = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  var K_OFF = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  var ROOK_D = [[1, 0], [-1, 0], [0, 1], [0, -1]], BISHOP_D = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  var VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

  function sqName(s) { return FILES[s & 7] + ((s >> 3) + 1); }
  function sqOf(n) { if (!/^[a-h][1-8]$/.test(n)) return -1; return (n.charCodeAt(1) - 49) * 8 + (n.charCodeAt(0) - 97); }
  function colorOf(p) { return !p ? '' : p === p.toUpperCase() ? 'w' : 'b'; }
  function other(c) { return c === 'w' ? 'b' : 'w'; }
  function at(f, r) { return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : r * 8 + f; }

  function parseFen(fen) {
    var parts = String(fen).trim().split(/\s+/);
    if (parts.length < 4) throw new Error('FEN needs at least 4 fields');
    var rows = parts[0].split('/');
    if (rows.length !== 8) throw new Error('FEN needs 8 ranks');
    var b = new Array(64).fill('');
    for (var i = 0; i < 8; i++) {
      var r = 7 - i, f = 0;
      for (var j = 0; j < rows[i].length; j++) {
        var ch = rows[i][j];
        if (/[1-8]/.test(ch)) f += +ch;
        else if (/[pnbrqkPNBRQK]/.test(ch)) { if (f > 7) throw new Error('rank too long'); b[r * 8 + f] = ch; f++; }
        else throw new Error('bad FEN character ' + ch);
      }
      if (f !== 8) throw new Error('rank ' + (r + 1) + ' has ' + f + ' squares');
    }
    if (parts[1] !== 'w' && parts[1] !== 'b') throw new Error('bad side to move');
    if (!/^(-|K?Q?k?q?)$/.test(parts[2]) || parts[2] === '') throw new Error('bad castling field');
    var ep = parts[3] === '-' ? -1 : sqOf(parts[3]);
    if (parts[3] !== '-' && ep < 0) throw new Error('bad en passant field');
    return { b: b, turn: parts[1], castle: parts[2] === '-' ? '' : parts[2], ep: ep, half: +(parts[4] || 0) || 0, full: +(parts[5] || 1) || 1 };
  }
  function toFen(s) {
    var rows = [];
    for (var r = 7; r >= 0; r--) {
      var row = '', e = 0;
      for (var f = 0; f < 8; f++) { var p = s.b[r * 8 + f]; if (!p) e++; else { if (e) row += e; e = 0; row += p; } }
      if (e) row += e; rows.push(row);
    }
    return rows.join('/') + ' ' + s.turn + ' ' + (s.castle || '-') + ' ' + (s.ep < 0 ? '-' : sqName(s.ep)) + ' ' + s.half + ' ' + s.full;
  }
  function clone(s) { return { b: s.b.slice(), turn: s.turn, castle: s.castle, ep: s.ep, half: s.half, full: s.full }; }
  function kingSq(s, c) { var k = c === 'w' ? 'K' : 'k'; for (var i = 0; i < 64; i++) if (s.b[i] === k) return i; return -1; }

  // Is square sq attacked by any piece of colour by?
  function attacked(s, sq, by) {
    var b = s.b, f = sq & 7, r = sq >> 3, i, t, p;
    var up = by === 'w' ? -1 : 1; // a white pawn attacking sq stands one rank below it
    var pawn = by === 'w' ? 'P' : 'p';
    t = at(f - 1, r + up); if (t >= 0 && b[t] === pawn) return true;
    t = at(f + 1, r + up); if (t >= 0 && b[t] === pawn) return true;
    var kn = by === 'w' ? 'N' : 'n', kg = by === 'w' ? 'K' : 'k';
    for (i = 0; i < 8; i++) { t = at(f + N_OFF[i][0], r + N_OFF[i][1]); if (t >= 0 && b[t] === kn) return true; }
    for (i = 0; i < 8; i++) { t = at(f + K_OFF[i][0], r + K_OFF[i][1]); if (t >= 0 && b[t] === kg) return true; }
    var rq = by === 'w' ? 'RQ' : 'rq', bq = by === 'w' ? 'BQ' : 'bq';
    function ray(dirs, set) {
      for (var d = 0; d < 4; d++) {
        var ff = f + dirs[d][0], rr = r + dirs[d][1];
        while (ff >= 0 && ff < 8 && rr >= 0 && rr < 8) {
          p = b[rr * 8 + ff];
          if (p) { if (set.indexOf(p) >= 0) return true; break; }
          ff += dirs[d][0]; rr += dirs[d][1];
        }
      }
      return false;
    }
    return ray(ROOK_D, rq) || ray(BISHOP_D, bq);
  }
  function inCheck(s, c) { var k = kingSq(s, c || s.turn); return k >= 0 && attacked(s, k, other(c || s.turn)); }

  function pseudo(s) {
    var out = [], b = s.b, me = s.turn, i, t, d;
    function add(from, to, piece, cap, flag) {
      if (piece.toLowerCase() === 'p' && ((to >> 3) === 7 || (to >> 3) === 0)) {
        ['q', 'r', 'b', 'n'].forEach(function (x) { out.push({ from: from, to: to, piece: piece, cap: cap, promo: me === 'w' ? x.toUpperCase() : x, flag: flag || '' }); });
      } else out.push({ from: from, to: to, piece: piece, cap: cap, promo: '', flag: flag || '' });
    }
    for (var sq = 0; sq < 64; sq++) {
      var p = b[sq]; if (!p || colorOf(p) !== me) continue;
      var f = sq & 7, r = sq >> 3, kind = p.toLowerCase();
      if (kind === 'p') {
        var dir = me === 'w' ? 1 : -1, start = me === 'w' ? 1 : 6;
        t = at(f, r + dir);
        if (t >= 0 && !b[t]) {
          add(sq, t, p, '');
          var t2 = at(f, r + 2 * dir);
          if (r === start && !b[t2]) add(sq, t2, p, '', 'dbl');
        }
        for (d = -1; d <= 1; d += 2) {
          t = at(f + d, r + dir); if (t < 0) continue;
          if (b[t] && colorOf(b[t]) !== me) add(sq, t, p, b[t]);
          else if (t === s.ep && !b[t]) add(sq, t, p, me === 'w' ? 'p' : 'P', 'ep');
        }
      } else if (kind === 'n' || kind === 'k') {
        var offs = kind === 'n' ? N_OFF : K_OFF;
        for (i = 0; i < 8; i++) {
          t = at(f + offs[i][0], r + offs[i][1]); if (t < 0) continue;
          if (!b[t]) add(sq, t, p, ''); else if (colorOf(b[t]) !== me) add(sq, t, p, b[t]);
        }
        if (kind === 'k') {
          var home = me === 'w' ? 4 : 60, them = other(me), rk = me === 'w' ? 'R' : 'r';
          if (sq === home && !attacked(s, home, them)) {
            if (s.castle.indexOf(me === 'w' ? 'K' : 'k') >= 0 && b[home + 3] === rk && !b[home + 1] && !b[home + 2] &&
                !attacked(s, home + 1, them) && !attacked(s, home + 2, them)) add(sq, home + 2, p, '', 'K');
            if (s.castle.indexOf(me === 'w' ? 'Q' : 'q') >= 0 && b[home - 4] === rk && !b[home - 1] && !b[home - 2] && !b[home - 3] &&
                !attacked(s, home - 1, them) && !attacked(s, home - 2, them)) add(sq, home - 2, p, '', 'Q');
          }
        }
      } else {
        var dirs = kind === 'r' ? ROOK_D : kind === 'b' ? BISHOP_D : ROOK_D.concat(BISHOP_D);
        for (d = 0; d < dirs.length; d++) {
          var ff = f + dirs[d][0], rr = r + dirs[d][1];
          while (ff >= 0 && ff < 8 && rr >= 0 && rr < 8) {
            t = rr * 8 + ff;
            if (!b[t]) add(sq, t, p, '');
            else { if (colorOf(b[t]) !== me) add(sq, t, p, b[t]); break; }
            ff += dirs[d][0]; rr += dirs[d][1];
          }
        }
      }
    }
    return out;
  }

  function make(s, m) {
    var n = clone(s), b = n.b, me = s.turn;
    b[m.to] = m.promo || m.piece; b[m.from] = '';
    if (m.flag === 'ep') b[m.to + (me === 'w' ? -8 : 8)] = '';
    if (m.flag === 'K') { b[m.from + 1] = b[m.from + 3]; b[m.from + 3] = ''; }
    if (m.flag === 'Q') { b[m.from - 1] = b[m.from - 4]; b[m.from - 4] = ''; }
    var c = n.castle;
    function drop(x) { c = c.replace(x, ''); }
    if (m.piece === 'K') { drop('K'); drop('Q'); }
    if (m.piece === 'k') { drop('k'); drop('q'); }
    [m.from, m.to].forEach(function (q) { if (q === 0) drop('Q'); if (q === 7) drop('K'); if (q === 56) drop('q'); if (q === 63) drop('k'); });
    n.castle = c;
    n.ep = m.flag === 'dbl' ? (m.from + m.to) >> 1 : -1;
    n.half = (m.piece.toLowerCase() === 'p' || m.cap) ? 0 : s.half + 1;
    if (me === 'b') n.full = s.full + 1;
    n.turn = other(me);
    return n;
  }
  function legal(s) {
    var me = s.turn;
    return pseudo(s).filter(function (m) { return !inCheck(make(s, m), me); });
  }
  function status(s) {
    if (legal(s).length) return inCheck(s) ? 'check' : '';
    return inCheck(s) ? 'mate' : 'stalemate';
  }
  function uci(m) { return sqName(m.from) + sqName(m.to) + (m.promo ? m.promo.toLowerCase() : ''); }
  function findUci(s, u) {
    var ms = legal(s);
    for (var i = 0; i < ms.length; i++) if (uci(ms[i]) === u) return ms[i];
    return null;
  }
  function san(s, m) {
    var out;
    if (m.flag === 'K') out = 'O-O';
    else if (m.flag === 'Q') out = 'O-O-O';
    else {
      var kind = m.piece.toUpperCase();
      if (kind === 'P') {
        out = (m.cap ? FILES[m.from & 7] + 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
      } else {
        var same = legal(s).filter(function (o) { return o.piece === m.piece && o.to === m.to && o.from !== m.from; });
        var dis = '';
        if (same.length) {
          var sf = same.some(function (o) { return (o.from & 7) === (m.from & 7); });
          var sr = same.some(function (o) { return (o.from >> 3) === (m.from >> 3); });
          dis = !sf ? FILES[m.from & 7] : !sr ? String((m.from >> 3) + 1) : sqName(m.from);
        }
        out = kind + dis + (m.cap ? 'x' : '') + sqName(m.to);
      }
    }
    var st = status(make(s, m));
    return out + (st === 'mate' ? '#' : st === 'check' ? '+' : '');
  }
  function material(s, c) {
    var t = 0; for (var i = 0; i < 64; i++) { var p = s.b[i]; if (p && colorOf(p) === c) t += VALUE[p.toLowerCase()]; } return t;
  }
  function perft(s, depth) {
    if (depth === 0) return 1;
    var ms = legal(s); if (depth === 1) return ms.length;
    var n = 0; for (var i = 0; i < ms.length; i++) n += perft(make(s, ms[i]), depth - 1); return n;
  }
  // Problems that make a position impossible in a real game (an empty list means it is fine).
  function problems(s) {
    var out = [], cnt = {};
    s.b.forEach(function (p) { if (p) cnt[p] = (cnt[p] || 0) + 1; });
    if (cnt.K !== 1 || cnt.k !== 1) out.push('needs exactly one king each');
    if ((cnt.P || 0) > 8 || (cnt.p || 0) > 8) out.push('more than 8 pawns');
    ['w', 'b'].forEach(function (c) {
      var up = c === 'w', pcs = 0, extra = 0;
      'PNBRQK'.split('').forEach(function (k) { var x = up ? k : k.toLowerCase(); pcs += cnt[x] || 0; });
      if (pcs > 16) out.push(c + ' has more than 16 pieces');
      // promoted pieces must be paid for by missing pawns
      extra += Math.max(0, (cnt[up ? 'Q' : 'q'] || 0) - 1) + Math.max(0, (cnt[up ? 'R' : 'r'] || 0) - 2) +
        Math.max(0, (cnt[up ? 'B' : 'b'] || 0) - 2) + Math.max(0, (cnt[up ? 'N' : 'n'] || 0) - 2);
      if (extra > 8 - (cnt[up ? 'P' : 'p'] || 0)) out.push(c + ' has more promoted pieces than missing pawns');
    });
    for (var f = 0; f < 8; f++) { if (/p/i.test(s.b[f]) || /p/i.test(s.b[56 + f])) out.push('pawn on the first or last rank'); }
    var ks = kingSq(s, 'w'), kb = kingSq(s, 'b');
    if (ks >= 0 && kb >= 0) {
      if (Math.abs((ks & 7) - (kb & 7)) <= 1 && Math.abs((ks >> 3) - (kb >> 3)) <= 1) out.push('kings touching');
      if (inCheck(s, other(s.turn))) out.push('the side not to move is in check');
    }
    var need = { K: [4, 'K', 7, 'R'], Q: [4, 'K', 0, 'R'], k: [60, 'k', 63, 'r'], q: [60, 'k', 56, 'r'] };
    s.castle.split('').forEach(function (c) { var n = need[c]; if (s.b[n[0]] !== n[1] || s.b[n[2]] !== n[3]) out.push('castling right ' + c + ' without king and rook at home'); });
    if (s.ep >= 0) {
      var r = s.ep >> 3, okRank = s.turn === 'w' ? 5 : 2, pawnSq = s.turn === 'w' ? s.ep - 8 : s.ep + 8;
      if (r !== okRank || s.b[s.ep] || s.b[pawnSq] !== (s.turn === 'w' ? 'p' : 'P') || s.b[s.turn === 'w' ? s.ep + 8 : s.ep - 8]) out.push('impossible en passant square');
    }
    return out;
  }

  var API = { parseFen: parseFen, toFen: toFen, clone: clone, legal: legal, make: make, attacked: attacked, inCheck: inCheck,
    status: status, uci: uci, findUci: findUci, san: san, material: material, perft: perft, problems: problems, kingSq: kingSq,
    sqName: sqName, sqOf: sqOf, colorOf: colorOf, other: other, VALUE: VALUE,
    START: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.ForkChess = API;
})(this);
