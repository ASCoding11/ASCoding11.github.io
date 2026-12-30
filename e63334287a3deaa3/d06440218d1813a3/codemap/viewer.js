/*
 * The Code map's viewer: draws the map the admin page hands over (see index.html here and _docs/site/code-map.md).
 * Written for this site, with no library. The map is a graph that flows downward (Arrange: Graph): each group is a
 * box, a file sits above the files it needs, the lines inside a group are always drawn, and one counted arrow stands
 * for all the lines between two groups. It can be dragged and zoomed. Arrange: Columns is the plain board instead.
 * Choosing a card draws its own lines: what it needs and what needs it. There is a search, a panel of notes and a tour.
 *
 * The map itself comes from .claude/scripts/gen_code_map.mjs. This file never fetches anything.
 * The first part (CodeMap) is plain arithmetic and is tested by _tests/code-map.test.js; the second part is the page.
 */
(function () {
  'use strict';

  // ================= The parts with no page in them =================
  var CARD_W = 190, CARD_H = 28, GAP = 6, PAD = 12, HEAD = 36, COL_GAP = 8, BLOCK_GAP = 14, ROWS = 10, EDGE = 56;   // EDGE: room at the right for a line between two cards in one column, which loops out that way

  // Where everything goes on a board this wide. Groups are blocks that fill rows; a big group takes several columns.
  function layout(map, width) {
    var out = { w: 0, h: 0, blocks: [], cards: {} }, x = 0, y = 0, rowH = 0;
    var room = Math.max(CARD_W + 2 * PAD, (Math.floor(width) || 0) - EDGE), maxCols = Math.max(1, Math.floor((room - 2 * PAD + COL_GAP) / (CARD_W + COL_GAP)));
    map.groups.forEach(function (g) {
      var files = map.files.filter(function (f) { return f.group === g.id; }); if (!files.length) return;
      var cols = Math.min(maxCols, Math.ceil(files.length / ROWS)), rows = Math.ceil(files.length / cols);
      var w = cols * CARD_W + (cols - 1) * COL_GAP + 2 * PAD, h = HEAD + rows * (CARD_H + GAP) - GAP + PAD;
      if (x > 0 && x + w > room) { x = 0; y += rowH + BLOCK_GAP; rowH = 0; }
      out.blocks.push({ id: g.id, name: g.name, n: files.length, x: x, y: y, w: w, h: h });
      files.forEach(function (f, i) {
        var c = Math.floor(i / rows), r = i % rows;
        out.cards[f.id] = { x: x + PAD + c * (CARD_W + COL_GAP), y: y + HEAD + r * (CARD_H + GAP), w: CARD_W, h: CARD_H };
      });
      out.w = Math.max(out.w, x + w); rowH = Math.max(rowH, h); out.h = y + rowH; x += w + BLOCK_GAP;
    });
    out.w += EDGE;
    return out;
  }

  // ---- the graph arrangement ----
  var HG = 16, VG = 44, CPAD = 18, CHEAD = 60, CGX = 90, CGY = 110, MAXC = 5;

  // How far down each thing sits: 0 for one nothing points at, and below whatever points at it. Loops are cut where a
  // walk from the top first comes back on itself, so two files that need each other still get an order.
  function ranksOf(ids, edges) {
    var out = {}, into = {}, state = {}, dag = {}, deg = {}, rank = {}, queue = [];
    ids.forEach(function (i) { out[i] = []; dag[i] = []; into[i] = 0; deg[i] = 0; rank[i] = 0; });
    edges.forEach(function (e) { if (e[0] !== e[1] && out[e[0]] && out[e[1]] && out[e[0]].indexOf(e[1]) < 0) { out[e[0]].push(e[1]); into[e[1]]++; } });
    function visit(u) { state[u] = 1; out[u].forEach(function (v) { if (state[v] === 1) return; dag[u].push(v); deg[v]++; if (!state[v]) visit(v); }); state[u] = 2; }
    ids.map(function (i, n) { return [i, n]; }).sort(function (a, b) { return into[a[0]] - into[b[0]] || a[1] - b[1]; }).forEach(function (p) { if (!state[p[0]]) visit(p[0]); });
    ids.forEach(function (i) { if (!deg[i]) queue.push(i); });
    while (queue.length) { var u = queue.shift(); dag[u].forEach(function (v) { rank[v] = Math.max(rank[v], rank[u] + 1); if (!--deg[v]) queue.push(v); }); }
    return rank;
  }

  // Where everything goes in the graph: the groups in reading order, a group before the groups it mostly needs, in
  // rows that suit a board of the given shape (wide over tall: 1.6 for a computer, 0.7 for a phone held upright);
  // inside a group, a file above the files it needs, at most MAXC to a row, and the files with no line inside the
  // group at the bottom.
  function flow(map, shape) {
    var out = { kind: 'flow', w: 0, h: 0, blocks: [], cards: {}, edges: [], bundles: [] }, groupOf = {}, G = [], pair = {};
    map.files.forEach(function (f) { groupOf[f.id] = f.group; });
    map.groups.forEach(function (g) {
      var files = map.files.filter(function (f) { return f.group === g.id; }); if (!files.length) return;
      var ids = files.map(function (f) { return f.id; }), label = {}, linked = {}, byRank = {}, pos = {}, rows = [], k;
      files.forEach(function (f) { label[f.id] = f.label.toLowerCase(); });
      var inner = map.links.filter(function (l) { return groupOf[l.from] === g.id && groupOf[l.to] === g.id; });
      inner.forEach(function (l) { linked[l.from] = linked[l.to] = 1; out.edges.push({ from: l.from, to: l.to }); });
      var rk = ranksOf(ids.filter(function (i) { return linked[i]; }), inner.map(function (l) { return [l.from, l.to]; }));
      ids.forEach(function (i) { if (linked[i]) (byRank[rk[i]] = byRank[rk[i]] || []).push(i); });
      Object.keys(byRank).map(Number).sort(function (a, b) { return a - b; }).forEach(function (r) {
        var row = byRank[r], mid = {};                                              // under the middle of whatever points at it, to cross fewer lines
        row.forEach(function (i) { var sum = 0, n = 0; inner.forEach(function (l) { if (l.to === i && pos[l.from] != null) { sum += pos[l.from]; n++; } }); mid[i] = n ? sum / n : 1e9; });
        row.sort(function (a, b) { return mid[a] - mid[b] || (label[a] < label[b] ? -1 : label[a] > label[b] ? 1 : 0); });
        for (k = 0; k < row.length; k += MAXC) { var part = row.slice(k, k + MAXC); part.forEach(function (i, n) { pos[i] = n + (MAXC - part.length) / 2; }); rows.push(part); }
      });
      var loose = ids.filter(function (i) { return !linked[i]; });
      for (k = 0; k < loose.length; k += MAXC) rows.push(loose.slice(k, k + MAXC));
      var cols = Math.max.apply(null, rows.map(function (r) { return r.length; }));
      G.push({ id: g.id, name: g.name, n: files.length, rows: rows, w: cols * CARD_W + (cols - 1) * HG + 2 * CPAD, h: CHEAD + rows.length * CARD_H + (rows.length - 1) * VG + CPAD });
    });
    // the groups themselves: one arrow for all the lines from one group to another, and a group above the ones it mostly needs
    map.links.forEach(function (l) { var a = groupOf[l.from], b = groupOf[l.to]; if (a !== b) pair[a + '\n' + b] = (pair[a + '\n' + b] || 0) + 1; });
    var mostly = [], y = 0;
    Object.keys(pair).forEach(function (k) { var p = k.split('\n'); out.bundles.push({ from: p[0], to: p[1], n: pair[k] }); if (pair[k] > (pair[p[1] + '\n' + p[0]] || 0)) mostly.push(p); });
    var gr = ranksOf(G.map(function (g) { return g.id; }), mostly), area = 0, rowsOf = [[]], at = 0;
    G.forEach(function (g, n) { g.at = n; area += (g.w + CGX) * (g.h + CGY); });
    G.sort(function (a, b) { return gr[a.id] - gr[b.id] || a.at - b.at; });
    var width = function (row) { return row.reduce(function (n, g) { return n + g.w; }, 0) + (row.length - 1) * CGX; }, most = Math.sqrt(area * (shape || 1.6) * 1.15);
    G.forEach(function (g) { var row = rowsOf[at]; if (row.length && width(row) + CGX + g.w > most) row = rowsOf[++at] = []; row.push(g); });
    out.w = Math.max.apply(null, rowsOf.map(width));
    rowsOf.forEach(function (row) {
      var x = (out.w - width(row)) / 2, tall = Math.max.apply(null, row.map(function (g) { return g.h; }));
      row.forEach(function (g) {
        out.blocks.push({ id: g.id, name: g.name, n: g.n, x: x, y: y, w: g.w, h: g.h });
        g.rows.forEach(function (ids, r2) {
          var rw = ids.length * CARD_W + (ids.length - 1) * HG, x0 = x + (g.w - rw) / 2;
          ids.forEach(function (id, c) { out.cards[id] = { x: x0 + c * (CARD_W + HG), y: y + CHEAD + r2 * (CARD_H + VG), w: CARD_W, h: CARD_H }; });
        });
        x += g.w + CGX;
      });
      y += tall + CGY;
    });
    out.h = y - CGY;
    return out;
  }

  // The line from one box to another in the graph: down out of the bottom into the top, up the other way, or round the side.
  function link(a, b) {
    var ax = a.x + a.w / 2, bx = b.x + b.w / 2, m;
    if (b.y >= a.y + a.h) { m = Math.max(14, (b.y - a.y - a.h) / 2); return 'M' + ax + ' ' + (a.y + a.h) + ' C' + ax + ' ' + (a.y + a.h + m) + ' ' + bx + ' ' + (b.y - m) + ' ' + bx + ' ' + b.y; }
    if (b.y + b.h <= a.y) { m = Math.max(14, (a.y - b.y - b.h) / 2); return 'M' + ax + ' ' + a.y + ' C' + ax + ' ' + (a.y - m) + ' ' + bx + ' ' + (b.y + b.h + m) + ' ' + bx + ' ' + (b.y + b.h); }
    return wire(a, b);
  }
  // The arrow between two groups: from the edge of one box to the edge of the other on the line between their middles,
  // bowed to one side so the arrow back bows the other way and the two never lie on each other; and where its count goes.
  function bundle(a, b) {
    var ax = a.x + a.w / 2, ay = a.y + a.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2, dx = bx - ax, dy = by - ay, len = Math.sqrt(dx * dx + dy * dy) || 1;
    var ta = Math.min(dx ? a.w / 2 / Math.abs(dx) : 1e9, dy ? a.h / 2 / Math.abs(dy) : 1e9), tb = Math.min(dx ? b.w / 2 / Math.abs(dx) : 1e9, dy ? b.h / 2 / Math.abs(dy) : 1e9);
    var nx = -dy / len, ny = dx / len, bow = 40, r = function (n) { return Math.round(n * 10) / 10; };
    var x1 = ax + dx * ta + nx * 12, y1 = ay + dy * ta + ny * 12, x2 = bx - dx * tb + nx * 12, y2 = by - dy * tb + ny * 12, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    return { d: 'M' + r(x1) + ' ' + r(y1) + ' Q' + r(mx + nx * bow * 2) + ' ' + r(my + ny * bow * 2) + ' ' + r(x2) + ' ' + r(y2), x: r(mx + nx * bow), y: r(my + ny * bow) };
  }

  // The line between two cards, as an SVG path: out of the nearer sides, curving.
  function wire(a, b) {
    var ay = a.y + a.h / 2, by = b.y + b.h / 2, ax, bx, bend;
    if (b.x >= a.x + a.w) { ax = a.x + a.w; bx = b.x; }
    else if (b.x + b.w <= a.x) { ax = a.x; bx = b.x + b.w; }
    else {                                                                        // one above the other: loop out to the right
      ax = a.x + a.w; bx = b.x + b.w; bend = 26 + Math.min(40, Math.abs(by - ay) / 6);
      return 'M' + ax + ' ' + ay + ' C' + (ax + bend) + ' ' + ay + ' ' + (bx + bend) + ' ' + by + ' ' + bx + ' ' + by;
    }
    bend = Math.max(30, Math.abs(bx - ax) / 2);
    return 'M' + ax + ' ' + ay + ' C' + (ax + (bx > ax ? bend : -bend)) + ' ' + ay + ' ' + (bx + (bx > ax ? -bend : bend)) + ' ' + by + ' ' + bx + ' ' + by;
  }

  // What a file needs, and what needs it.
  function around(map, id) {
    var out = { needs: [], neededBy: [] };
    map.links.forEach(function (l) { if (l.from === id) out.needs.push(l); else if (l.to === id) out.neededBy.push(l); });
    return out;
  }

  // Search: files and places whose name, path or notes hold every word typed. Best matches first.
  function find(map, typed) {
    var words = String(typed || '').toLowerCase().split(/\s+/).filter(Boolean), out = { files: [], places: [] };
    if (!words.length) return out;
    function score(name, rest) {
      var s = 0, n = name.toLowerCase(), r = rest.toLowerCase();
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        if (n === w || n === w + '.js') s += 8; else if (n.indexOf(w) === 0) s += 5; else if (n.indexOf(w) >= 0) s += 3; else if (r.indexOf(w) >= 0) s += 1; else return 0;
      }
      return s;
    }
    map.files.forEach(function (f) { var s = score(f.label, [f.id, f.note, f.own, (f.gives || []).join(' ')].join(' ')); if (s) out.files.push({ id: f.id, s: s }); });
    (map.places || []).forEach(function (p) { var s = score(p.name, [p.at, p.kind].join(' ')); if (s) out.places.push({ id: p.id, s: s + (/game/.test(p.kind) ? 2 : 0) }); });
    function best(a, b) { return b.s - a.s || (a.id < b.id ? -1 : 1); }
    out.files = out.files.sort(best).map(function (x) { return x.id; }); out.places = out.places.sort(best).map(function (x) { return x.id; });
    return out;
  }

  function fit(label, badge) { var room = Math.floor((CARD_W - 20 - (badge ? 8 + 7 * String(badge).length : 0)) / 7.3); return label.length > room ? label.slice(0, room - 1) + '…' : label; }

  // A small made-up map, to try the viewer without the admin codes (index.html?sample).
  function sample() {
    var f = function (id, label, group, note, gives) { return { id: id, label: label, group: group, kind: /html$/.test(id) ? 'page' : /^server/.test(id) ? 'server' : 'script', note: note, docs: '', own: 'A made-up file, for trying the viewer.', lines: 120, gives: gives || [], outside: [] }; };
    return {
      format: 'ascoding-code-map/1', made: '2026-01-01', commit: 'sample', repo: '',
      groups: [{ id: 'pages', name: 'Pages', about: 'Made-up pages.' }, { id: 'kit', name: 'Shared scripts', about: 'Made-up scripts that pages and games load.' }, { id: 'server', name: 'The server', about: 'Made-up server functions.' }],
      files: [f('home.html', 'Home page', 'pages', 'The front page'), f('lobby.html', 'Lobby page', 'pages', 'Lists the games'),
        f('kit/signin.js', 'signin.js', 'kit', 'Signing in', ['Who']), f('kit/scores.js', 'scores.js', 'kit', 'Scores and bests'),
        f('kit/shop.js', 'shop.js', 'kit', 'The shop button'), f('kit/words.js', 'words.js', 'kit', 'The filter for rude names'),
        f('kit/hats.js', 'hats.js', 'kit', 'What a player wears'), f('kit/sound.js', 'sound.js', 'kit', 'Sounds that come back'),
        f('server/wallet.js', 'api/wallet.js', 'server', 'Keeps what each player owns'), f('server/lib.js', '_lib.js', 'server', 'Shared by the functions')],
      links: [{ from: 'home.html', to: 'kit/signin.js', how: 'loads' }, { from: 'home.html', to: 'lobby.html', how: 'links to' }, { from: 'lobby.html', to: 'kit/signin.js', how: 'loads' }, { from: 'lobby.html', to: 'kit/scores.js', how: 'loads' },
        { from: 'kit/scores.js', to: 'kit/signin.js', how: 'uses', what: ['window.Who'] }, { from: 'kit/scores.js', to: 'kit/words.js', how: 'loads when needed' }, { from: 'kit/shop.js', to: 'server/wallet.js', how: 'calls', what: ['/api/wallet'] }, { from: 'kit/shop.js', to: 'kit/hats.js', how: 'loads when needed' }, { from: 'kit/hats.js', to: 'kit/signin.js', how: 'uses', what: ['window.Who'] }, { from: 'kit/scores.js', to: 'server/wallet.js', how: 'calls', what: ['/api/wallet'] }, { from: 'server/wallet.js', to: 'server/lib.js', how: 'imports' }],
      places: [{ id: 'games/pong/index.html', at: 'games/pong/', name: 'Pong (made up)', kind: 'game', notes: '', loads: ['kit/scores.js', 'kit/signin.js'] }, { id: 'games/maze/index.html', at: 'games/maze/', name: 'Maze (made up)', kind: 'game', notes: '', loads: ['kit/shop.js', 'kit/signin.js'] }],
      code: { lines: 12345, files: 10 },
      tour: [{ file: 'home.html', title: 'A first step', text: 'A tour step chooses a file and says something about it.' }, { file: 'kit/scores.js', title: 'A second step', text: 'Next and Back move through the steps.' }], gaps: []
    };
  }

  var CodeMap = { layout: layout, flow: flow, ranksOf: ranksOf, link: link, bundle: bundle, wire: wire, around: around, find: find, fit: fit, sample: sample, CARD_W: CARD_W, CARD_H: CARD_H, EDGE: EDGE };
  if (typeof module === 'object' && module.exports) { module.exports = CodeMap; return; }
  window.CodeMap = CodeMap;

  // ================= The page =================
  var NS = 'http://www.w3.org/2000/svg', sampleMap = false, arrange = 'flow', view = { x: 0, y: 0, k: 1 }, flowed = null, flowShape = 0, dragged = false, moved = false, map = null, at = null, shown = null, tourAt = -1, byId = {}, placeById = {}, groupName = {}, cardEl = {};
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function svg(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); }
  function day(s) { var d = new Date(s + 'T12:00:00'); return isNaN(d) ? s : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); }

  function start(m, note) {
    map = m; byId = {}; placeById = {}; groupName = {};
    map.files.forEach(function (f) { byId[f.id] = f; f.places = []; }); map.groups.forEach(function (g) { groupName[g.id] = g.name; });
    (map.places || []).forEach(function (p) { placeById[p.id] = p; p.loads.forEach(function (id) { if (byId[id]) byId[id].places.push(p.id); }); });   // the map lists what each game loads; turned round, that is who loads each file
    $('wait').hidden = true; $('app').hidden = false;
    $('sum').textContent = plural(map.files.length, 'file') + ' · ' + plural(map.links.length, 'link') + ' · as of ' + day(map.made);
    if (note) { $('flag').textContent = note; $('flag').hidden = false; }
    if (map.code && map.code.lines) { $('loc').textContent = map.code.lines.toLocaleString('en-US') + ' lines of code written so far'; $('loc').hidden = false; }
    // The mark beside the title: complete when the script found nothing to tidy (no tour step or named file gone missing).
    var gaps = (map.gaps || []).length, done = $('done'); sampleMap = !!note;
    done.textContent = gaps ? plural(gaps, 'thing') + ' to tidy' : '\u2713 Complete';   // (the sample shows the mark as the real map does; its amber bar says it is made up)
    done.className = 'done' + (gaps ? ' warn' : ''); done.hidden = false;
    $('tour').hidden = !(map.tour && map.tour.length);
    draw(); show(null);
    var t, again = function () { clearTimeout(t); t = setTimeout(draw, 80); };
    if (window.ResizeObserver) new ResizeObserver(again).observe($('board')); else addEventListener('resize', again);
  }

  // ---------- the board ----------
  var lastW = -1;
  function draw(again) {
    var board = $('board'), graph = arrange === 'flow', w = board.clientWidth - 24, L, s, root; if (!map) return;
    var shape = board.clientHeight > board.clientWidth * 1.1 ? 0.7 : 1.6;                                      // an upright phone gets a narrower graph
    if (graph && shape !== flowShape) { flowed = null; flowShape = shape; again = true; }
    if (graph && board._layout && board._layout.kind === 'flow' && !again) { size(); if (!moved) fitView(); return; }   // only the frame changed size: the graph stays where they put it, or fits again if they haven't moved it
    if (!graph && w === lastW && !again) return;
    lastW = w;
    var had = document.activeElement && document.activeElement.getAttribute ? document.activeElement.getAttribute('data-id') : null;   // a card with the keyboard on it keeps it
    L = graph ? (flowed = flowed || flow(map, shape)) : layout(map, w);
    s = svg('svg', graph ? { 'class': 'flow', role: 'group', 'aria-label': 'The map: ' + map.files.length + ' files in groups. Drag to move it, scroll or pinch to zoom.' }
      : { width: L.w, height: L.h, viewBox: '0 0 ' + L.w + ' ' + L.h, role: 'group', 'aria-label': 'The map: ' + map.files.length + ' files in groups' });
    root = svg('g', { id: 'view' }); s.appendChild(root);
    if (graph) {
      var defs = svg('defs', {});
      [['ah', 'a-e'], ['ah-o', 'a-o'], ['ah-i', 'a-i'], ['ah-b', 'a-b']].forEach(function (m) {
        var mk = svg('marker', { id: m[0], viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }); mk.appendChild(svg('path', { d: 'M0 1 L10 5 L0 9 z', 'class': m[1] })); defs.appendChild(mk);
      });
      s.insertBefore(defs, root);
    }
    L.blocks.forEach(function (b) {
      var g = svg('g', { 'class': 'block g-' + b.id });
      g.appendChild(svg('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 10 }));
      var t = svg('text', { x: b.x + (graph ? CPAD : PAD), y: b.y + 23, 'class': 'bt' }); t.textContent = b.name; g.appendChild(t);
      var n = svg('text', { x: b.x + b.w - (graph ? CPAD : PAD), y: b.y + 23, 'class': 'bn', 'text-anchor': 'end' }); n.textContent = b.n; g.appendChild(n);
      root.appendChild(g);
    });
    if (graph) {
      var lines = svg('g', { id: 'lines', 'aria-hidden': 'true' }), blockAt = {};
      L.blocks.forEach(function (b) { blockAt[b.id] = b; });
      L.bundles.forEach(function (u) {
        var p = bundle(blockAt[u.from], blockAt[u.to]), g = svg('g', { 'class': 'bd' }), mark = svg('g', { 'class': 'bm', 'data-x': p.x, 'data-y': p.y }), t = svg('text', { y: 4, 'text-anchor': 'middle', 'class': 'bl' }), tip = svg('title', {});
        tip.textContent = plural(u.n, 'line') + ' from ' + groupName[u.from] + ' to ' + groupName[u.to];
        g.appendChild(tip); g.appendChild(svg('path', { d: p.d, 'class': 'bp', 'marker-end': 'url(#ah-b)' })); mark.appendChild(svg('circle', { r: 12, 'class': 'bc' })); t.textContent = u.n; mark.appendChild(t); g.appendChild(mark);
        lines.appendChild(g);
      });
      L.edges.forEach(function (e) { lines.appendChild(svg('path', { d: link(L.cards[e.from], L.cards[e.to]), 'class': 'e', 'marker-end': 'url(#ah)' })); });
      root.appendChild(lines);
    }
    var wires = svg('g', { id: 'wires', 'aria-hidden': 'true' }); root.appendChild(wires);
    cardEl = {};
    map.files.forEach(function (f) {
      var c = L.cards[f.id], n = (f.places || []).length, g = svg('g', { 'class': 'card g-' + f.group, tabindex: 0, role: 'button', 'data-id': f.id, 'aria-label': f.label + ', in ' + groupName[f.group] + (f.note ? ': ' + f.note : '') });
      g.appendChild(svg('rect', { x: c.x, y: c.y, width: c.w, height: c.h, rx: 6, 'class': 'cb' }));
      g.appendChild(svg('rect', { x: c.x, y: c.y + 5, width: 3, height: c.h - 10, rx: 1.5, 'class': 'cs' }));
      var t = svg('text', { x: c.x + 11, y: c.y + 18, 'class': 'ct' }); t.textContent = fit(f.label, n); g.appendChild(t);
      if (n) { var k = svg('text', { x: c.x + c.w - 8, y: c.y + 18, 'class': 'cn', 'text-anchor': 'end' }); k.textContent = n; g.appendChild(k); }
      var tip = svg('title', {}); tip.textContent = f.id + (n ? ' · ' + plural(n, 'game or page loads it', 'games and pages load it') : ''); g.appendChild(tip);
      root.appendChild(g); cardEl[f.id] = g;
    });
    board.textContent = ''; board.appendChild(s); board._layout = L;
    board.className = graph ? 'graph' : ''; $('zin').hidden = $('zout').hidden = $('zfit').hidden = !graph; $('arr').textContent = graph ? 'As columns' : 'As a graph';
    if (graph) { size(); fitView(); }
    paint();
    if (had && cardEl[had]) cardEl[had].focus({ preventScroll: true });
  }

  // ---------- moving around the graph ----------
  function size() { var b = $('board'), s = b.firstChild; if (s && arrange === 'flow') { s.setAttribute('width', Math.max(1, b.clientWidth)); s.setAttribute('height', Math.max(1, b.clientHeight)); } }
  // Puts the graph where the view says, and keeps the names of the groups and the counts on the arrows big enough to
  // read when the whole map is on screen and the file names are too small to.
  function place() {
    var v = document.getElementById('view'), size = Math.max(16, Math.min(52, 13 / view.k)), big = Math.max(1, Math.min(2.6, 0.9 / view.k)), i, list, L = $('board')._layout; if (!v || arrange !== 'flow' || !L) return;
    v.setAttribute('transform', 'translate(' + view.x + ' ' + view.y + ') scale(' + view.k + ')');
    for (list = v.querySelectorAll('.block'), i = 0; i < list.length; i++) {
      var b = L.blocks[i], t = list[i].querySelector('.bt'), n = list[i].querySelector('.bn');
      t.style.fontSize = size + 'px'; t.setAttribute('y', b.y + 14 + size * 0.6); n.style.fontSize = Math.round(size * 0.75) + 'px'; n.setAttribute('y', b.y + 14 + size * 0.6);   // through .style, which the page's policy allows where a style attribute is refused
    }
    for (list = v.querySelectorAll('.bm'), i = 0; i < list.length; i++) list[i].setAttribute('transform', 'translate(' + list[i].getAttribute('data-x') + ' ' + list[i].getAttribute('data-y') + ') scale(' + big + ')');
  }
  function fitView() {
    var b = $('board'), L = b._layout, w = b.clientWidth, h = b.clientHeight; if (!L || L.kind !== 'flow') return;
    view.k = Math.max(0.05, Math.min(1.1, (w - 32) / L.w, (h - 32) / L.h)); view.x = (w - L.w * view.k) / 2; view.y = Math.max(16, (h - L.h * view.k) / 2); moved = false; place();
  }
  function zoomBy(f, cx, cy) {
    var b = $('board'), k = Math.max(0.05, Math.min(2.5, view.k * f)); if (cx == null) { cx = b.clientWidth / 2; cy = b.clientHeight / 2; }
    view.x = cx - (cx - view.x) * k / view.k; view.y = cy - (cy - view.y) * k / view.k; view.k = k; moved = true; place();
  }
  // Brings a card to the middle, close enough to read, when it was chosen from a list or by the tour.
  function centreOn(id) {
    var b = $('board'), L = b._layout, c = L && L.cards[id]; if (!c) return;
    view.k = Math.max(view.k, 0.85); view.x = b.clientWidth / 2 - (c.x + c.w / 2) * view.k; view.y = b.clientHeight / 2 - (c.y + c.h / 2) * view.k; moved = true; place();
  }
  function moving() {
    var board = $('board'), touch = {}, last = null, gap = 0;
    function pts() { return Object.keys(touch).map(function (k) { return touch[k]; }); }
    function local(e) { var r = board.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    board.addEventListener('pointerdown', function (e) { if (arrange !== 'flow' || (e.button && e.pointerType === 'mouse')) return; touch[e.pointerId] = local(e); dragged = false; var p = pts(); last = p[0]; gap = p.length === 2 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0; });
    addEventListener('pointermove', function (e) {
      if (!touch[e.pointerId]) return; var was = touch[e.pointerId], now = local(e), p; touch[e.pointerId] = now; p = pts();
      if (p.length === 1) { if (Math.abs(now.x - last.x) + Math.abs(now.y - last.y) > 4 || dragged) { dragged = moved = true; view.x += now.x - was.x; view.y += now.y - was.y; place(); board.classList.add('drag'); } }
      else if (p.length === 2) { var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); dragged = true; if (gap) zoomBy(d / gap, (p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2); gap = d; }
    });
    function up(e) { delete touch[e.pointerId]; gap = 0; board.classList.remove('drag'); }
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    board.addEventListener('wheel', function (e) { if (arrange !== 'flow') return; e.preventDefault(); var p = local(e); zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), p.x, p.y); }, { passive: false });
    // A card reached with the Tab key may be off the screen: bring it to the middle. (A card that was clicked is already in view.)
    board.addEventListener('focusin', function (e) {
      var c = e.target.closest ? e.target.closest('.card') : null, L = board._layout, p = c && L && L.kind === 'flow' && L.cards[c.getAttribute('data-id')]; if (!p) return;
      var x = view.x + p.x * view.k, y = view.y + p.y * view.k;
      if (x < 0 || y < 0 || x + p.w * view.k > board.clientWidth || y + p.h * view.k > board.clientHeight) centreOn(c.getAttribute('data-id'));
    });
    $('zin').addEventListener('click', function () { zoomBy(1.3); }); $('zout').addEventListener('click', function () { zoomBy(1 / 1.3); }); $('zfit').addEventListener('click', fitView);
    $('arr').addEventListener('click', function () { arrange = arrange === 'flow' ? 'columns' : 'flow'; draw(true); });
  }
  // Colours the cards and draws the lines for whatever is chosen.
  function paint() {
    var L = $('board')._layout, wires = document.getElementById('wires'); if (!L || !wires) return;
    wires.textContent = '';
    var lit = {}, has = false, k, graph = L.kind === 'flow', path = graph ? link : wire, head = function (c) { return graph ? { 'marker-end': 'url(#ah-' + c + ')' } : {}; };
    function line(l, cls, c) { var at = head(c); at.d = path(L.cards[l.from], L.cards[l.to]); at['class'] = cls; wires.appendChild(svg('path', at)); }
    if (shown && shown.file) {
      var a = around(map, shown.file); has = true; lit[shown.file] = 'on';
      a.needs.forEach(function (l) { lit[l.to] = lit[l.to] === 'in' ? 'both' : 'out'; line(l, 'w out', 'o'); });
      a.neededBy.forEach(function (l) { lit[l.from] = lit[l.from] === 'out' ? 'both' : lit[l.from] || 'in'; line(l, 'w in', 'i'); });
    } else if (shown && shown.place) { has = true; placeById[shown.place].loads.forEach(function (id) { lit[id] = 'out'; }); }
    else if (shown && shown.found) { has = true; shown.found.forEach(function (id) { lit[id] = 'hit'; }); }
    for (k in cardEl) cardEl[k].setAttribute('class', 'card g-' + byId[k].group + (lit[k] ? ' ' + lit[k] : has ? ' dim' : ''));
    var v = document.getElementById('view'); if (v) v.setAttribute('class', has ? 'has' : '');                 // the standing lines step back while something is chosen
  }
  // After choosing from a list, the button that was pressed is gone: put the keyboard on what is now shown.
  // (Its heading is the h2 inside a div; the tour's own heading is in a section.)
  function toPanel() { var h = $('panel').querySelector('div h2') || $('panel').querySelector('h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
  function intoView(id) { var c = cardEl[id]; if (arrange === 'flow') centreOn(id); else if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }

  // ---------- the panel ----------
  function fileButton(id, extra) {
    var f = byId[id], b = el('button', 'row g-' + f.group); b.type = 'button';
    b.appendChild(el('span', 'rl', f.label)); if (extra) b.appendChild(el('span', 'rx', extra));
    b.addEventListener('click', function () { show({ file: id }); intoView(id); toPanel(); });
    return b;
  }
  function list(title, items, make) {
    var box = el('section', 'sec'); box.appendChild(el('h3', '', title));
    var ul = el('ul', 'rows'); items.forEach(function (it) { var li = el('li'); li.appendChild(make(it)); ul.appendChild(li); }); box.appendChild(ul);
    return box;
  }
  function how(l) { return l.how + (l.what ? ' ' + l.what.join(', ') : ''); }
  function outLink(href, text) { var a = el('a', 'ext', text); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }

  function show(what) {
    shown = what; var p = $('panel'); p.textContent = ''; p.scrollTop = 0;
    if (tourAt >= 0) p.appendChild(tourBox());
    if (!what) { p.appendChild(intro()); paint(); return; }
    if (what.file) p.appendChild(filePanel(byId[what.file]));
    else if (what.place) p.appendChild(placePanel(placeById[what.place]));
    else if (what.found) p.appendChild(el('p', 'lead', plural(what.found.length, 'file matches', 'files match') + ' "' + what.words + '". They are lit on the map.'));
    paint();
  }
  function intro() {
    var d = el('div'), games = (map.places || []).filter(function (x) { return /game/.test(x.kind); }).length;
    d.appendChild(el('h2', '', 'How the shared files fit together'));
    if (!sampleMap && !(map.gaps && map.gaps.length)) d.appendChild(el('p', 'ok', 'Complete. This is your own map, made from the code on ' + day(map.made) + ': ' + plural(map.files.length, 'file') + ', nothing left to tidy.'));
    d.appendChild(el('p', 'lead', 'Each card is a file that pages or games share. Choose one to see its lines: what it needs, and what needs it. The number on a card is how many games and pages load it.'));
    d.appendChild(el('p', 'lead', 'The map reads downward: a file sits above the files it needs. A thin line is a link inside a group, and a numbered arrow counts the links from one group to another. Drag to move the map, and scroll or pinch to zoom.'));
    d.appendChild(el('p', 'lead', 'The games themselves aren\'t drawn, but the map knows which shared files each of the ' + games + ' loads: search for a game by name.'));
    var key = el('ul', 'key');
    map.groups.forEach(function (g) {
      var n = map.files.filter(function (f) { return f.group === g.id; }).length; if (!n) return;
      var li = el('li', 'g-' + g.id); li.appendChild(el('b', '', g.name + ' (' + n + ')')); li.appendChild(el('span', '', g.about)); key.appendChild(li);
    });
    d.appendChild(key);
    if (map.gaps && map.gaps.length) { var w = el('section', 'sec'); w.appendChild(el('h3', '', 'To tidy')); map.gaps.forEach(function (g) { w.appendChild(el('p', 'small', g)); }); d.appendChild(w); }
    return d;
  }
  function filePanel(f) {
    var d = el('div'), a = around(map, f.id), n = (f.places || []).length;
    var chip = el('p', 'chip g-' + f.group, groupName[f.group]); d.appendChild(chip);
    d.appendChild(el('h2', '', f.label)); d.appendChild(el('p', 'path', f.id + ' · ' + plural(f.lines, 'line')));
    if (f.note) d.appendChild(el('p', 'lead', f.note + (/[.!?]$/.test(f.note) ? '' : '.')));
    if (f.own && f.own.toLowerCase() !== (f.note || '').toLowerCase()) { var q = el('section', 'sec'); q.appendChild(el('h3', '', f.kind === 'page' ? 'Its title' : 'In its own words')); q.appendChild(el('p', 'own', f.own)); d.appendChild(q); }
    if (f.gives && f.gives.length) { var g = el('section', 'sec'); g.appendChild(el('h3', '', 'Hands the page')); g.appendChild(el('p', 'path', f.gives.map(function (x) { return 'window.' + x; }).join(', '))); d.appendChild(g); }
    var legend = el('p', 'legend'); legend.appendChild(el('span', 'lo', 'what it needs')); legend.appendChild(el('span', 'li', 'what needs it')); d.appendChild(legend);
    if (a.needs.length) d.appendChild(list('It needs (' + a.needs.length + ')', a.needs, function (l) { return fileButton(l.to, how(l)); }));
    if (a.neededBy.length) d.appendChild(list('Needed by (' + a.neededBy.length + ')', a.neededBy, function (l) { return fileButton(l.from, how(l)); }));
    if (!a.needs.length && !a.neededBy.length) d.appendChild(el('p', 'small', 'No lines to other files on the map.'));
    if (n) {
      var box = el('details', 'sec'), s = el('summary', '', plural(n, 'game or page loads it', 'games and pages load it')); box.appendChild(s);
      var ul = el('ul', 'tags'); f.places.forEach(function (id) { var li = el('li'), b = el('button', 'tag', placeById[id] ? placeById[id].name : id); b.type = 'button'; b.addEventListener('click', function () { show({ place: id }); toPanel(); }); li.appendChild(b); ul.appendChild(li); });
      box.appendChild(ul); d.appendChild(box);
    }
    if (f.outside && f.outside.length) { var o = el('section', 'sec'); o.appendChild(el('h3', '', 'Reaches other sites')); o.appendChild(el('p', 'path', f.outside.join(', '))); d.appendChild(o); }
    if (map.repo) {
      var more = el('p', 'more'); more.appendChild(outLink(map.repo + '/blob/main/' + f.id.split('/').map(encodeURIComponent).join('/'), 'The file on GitHub'));
      if (f.docs) more.appendChild(outLink(map.repo + '/blob/main/' + f.docs, 'Its notes')); d.appendChild(more);
    }
    return d;
  }
  function placePanel(pl) {
    var d = el('div'); d.appendChild(el('p', 'chip', pl.kind.replace(/^\w/, function (c) { return c.toUpperCase(); })));
    d.appendChild(el('h2', '', pl.name)); d.appendChild(el('p', 'path', pl.at));
    d.appendChild(el('p', 'lead', pl.loads.length ? 'It isn\'t drawn, but the ' + plural(pl.loads.length, 'shared file') + ' it loads ' + (pl.loads.length === 1 ? 'is' : 'are') + ' lit on the map.' : 'It loads no file on the map.'));
    if (pl.loads.length) d.appendChild(list('It loads (' + pl.loads.length + ')', pl.loads, function (id) { return fileButton(id); }));
    if (map.repo && pl.notes) { var more = el('p', 'more'); more.appendChild(outLink(map.repo + '/blob/main/' + pl.notes, 'Its notes')); d.appendChild(more); }
    return d;
  }

  // ---------- the tour ----------
  function tourBox() {
    var t = map.tour[tourAt], d = el('section', 'tourbox'); d.setAttribute('aria-live', 'polite');
    d.appendChild(el('p', 'step', 'Tour · step ' + (tourAt + 1) + ' of ' + map.tour.length)); d.appendChild(el('h2', '', t.title)); d.appendChild(el('p', 'lead', t.text));
    var bar = el('p', 'tb'), back = el('button', 'sm', 'Back'), next = el('button', 'sm go', tourAt === map.tour.length - 1 ? 'Finish' : 'Next'), end = el('button', 'sm', 'End the tour');
    back.type = next.type = end.type = 'button'; back.disabled = tourAt === 0;
    back.addEventListener('click', function () { step(tourAt - 1); }); next.addEventListener('click', function () { step(tourAt + 1); }); end.addEventListener('click', function () { step(-1); });
    bar.appendChild(back); bar.appendChild(next); if (tourAt < map.tour.length - 1) bar.appendChild(end); d.appendChild(bar);
    return d;
  }
  function step(i) {
    if (i < 0 || i >= map.tour.length) { tourAt = -1; $('tour').textContent = 'Take the tour'; show(null); $('tour').focus(); return; }
    tourAt = i; $('tour').textContent = 'End the tour'; show({ file: map.tour[i].file }); intoView(map.tour[i].file);
    var n = $('panel').querySelector('.tourbox .go'); if (n) n.focus();
  }

  // ---------- search ----------
  function search() {
    var q = $('q').value.trim(), box = $('hits'); box.textContent = '';
    if (!q) { box.hidden = true; if (shown && shown.found) show(null); return; }
    var r = find(map, q), n = 0;
    r.files.slice(0, 8).forEach(function (id) { var li = el('li'); li.appendChild(fileButton(id, groupName[byId[id].group])); box.appendChild(li); n++; });
    r.places.slice(0, 6).forEach(function (id) {
      var p = placeById[id], li = el('li'), b = el('button', 'row'); b.type = 'button'; b.appendChild(el('span', 'rl', p.name)); b.appendChild(el('span', 'rx', p.kind + ', not drawn'));
      b.addEventListener('click', function () { show({ place: id }); toPanel(); }); li.appendChild(b); box.appendChild(li); n++;
    });
    if (!n) box.appendChild(el('li', 'none', 'Nothing on the map matches.'));
    box.hidden = false;
    if (tourAt < 0) show(r.files.length ? { found: r.files, words: q } : null);
  }

  function wire_up() {
    $('board').addEventListener('click', function (e) { if (dragged) { dragged = false; return; } var c = e.target.closest ? e.target.closest('.card') : null; if (c) show({ file: c.getAttribute('data-id') }); else if (shown && tourAt < 0) show(null); });
    moving();
    $('board').addEventListener('keydown', function (e) { var c = e.target.closest ? e.target.closest('.card') : null; if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); show({ file: c.getAttribute('data-id') }); } });
    $('q').addEventListener('input', search);
    $('q').addEventListener('keydown', function (e) { if (e.key === 'Enter') { var b = $('hits').querySelector('button'); if (b) { b.click(); $('hits').hidden = true; } } });
    $('hits').addEventListener('click', function () { $('hits').hidden = true; });
    $('tour').addEventListener('click', function () { step(tourAt < 0 ? 0 : -1); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if (!$('hits').hidden) $('hits').hidden = true; else if ($('q').value) { $('q').value = ''; search(); } else if (tourAt < 0) show(null); }
      else if (e.key === '/' && document.activeElement !== $('q')) { e.preventDefault(); $('q').focus(); }
    });
    document.addEventListener('click', function (e) { if (!$('find').contains(e.target)) $('hits').hidden = true; });
  }

  // ---------- getting the map ----------
  // The map is sealed to the admin key (map.txt), so this page can't open it: the admin page does, once both codes are in,
  // and hands it over here with postMessage. Opened by its own address this page only says where the map is.
  var wait = $('wait'), started = false;
  wire_up();
  if (window.parent === window) {
    if (/[?&]sample\b/.test(location.search)) start(sample(), 'A made-up sample, for trying the viewer. The real map opens on the admin page, in the Code map tab.');
    else wait.textContent = 'This map opens on the admin page, in the Code map tab.';
    return;
  }
  addEventListener('message', function (e) {
    if (started || e.source !== window.parent || e.origin !== location.origin || !e.data || !e.data.codemap || typeof e.data.codemap !== 'object') return;
    var m = e.data.codemap;
    if (m.format !== 'ascoding-code-map/1' || !Array.isArray(m.files) || !Array.isArray(m.links) || !Array.isArray(m.groups)) { wait.textContent = 'The saved map isn\'t one this viewer can read. Make it again with gen_code_map.mjs.'; return; }
    started = true; start(m);
  });
  window.parent.postMessage({ codemap: 'ready' }, location.origin);
})();
