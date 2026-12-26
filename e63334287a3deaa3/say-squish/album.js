/*
 * Say Squish!: the album (window.SQAlbum). show(M, me) fills the last page: the podium, the prizes and every photo with its words. poster(M) paints it all on
 * one tall picture to save or send. Everybody can put a heart on one photo: M.favs is who (uid, or 'me' alone) likes which ("round.shot"), and the one with the
 * most is the Photo of the Night, big on that picture.
 */
(function (G) {
  'use strict';
  var D = G.SQDraw, Sh = G.SQShow, C = D.C, $ = function (id) { return document.getElementById(id); }, live = null, figs = {};
  function el(t, cls, txt) { var e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function head(look, mood) { var c = document.createElement('canvas'); c.width = 132; c.height = 114; D.portrait(c.getContext('2d'), look, 66, 158, 104, mood || { smile: 0.8 }); return c; }
  function board(M, me, now) { return Sh.ranks(M).map(function (r, n) { var s = M.seats[r.i], li = el('li', r.i === me ? 'me' : ''); li.append(el('b', '', r.rank), head(s.look, r.rank === 1 ? { smile: 1 } : r.rank === M.seats.length ? { smile: 0, ouch: 0.4 } : { smile: 0.4 }), el('span', '', s.name), el('b', '', r.sum)); if (now) li.style.animationDelay = (M.seats.length - n) * 0.12 + 's'; return li; }); }
  function winners(M) { return Sh.ranks(M).map(function (r) { return { i: r.i, look: M.seats[r.i].look }; }); }
  function looks(M) { return M.seats.map(function (s) { return s.look; }); }
  function key(p) { return p.r + '.' + p.s; }
  // the photo with the most hearts (the funnier one if two have as many): { p, n } or null
  function night(M) { var n = {}, b = null, u; for (u in M.favs || {}) n[M.favs[u]] = (n[M.favs[u]] || 0) + 1; SQShow.photos(M).forEach(function (p) { var c = n[key(p)]; if (c && (!b || c > b.n || c === b.n && (p.fun || 0) > (b.p.fun || 0))) b = { p: p, n: c }; }); return b; }
  // hearts as they are now: whose they are, and which photo is winning. mine: my name in M.favs; alone: nobody else can vote
  function hearts(M, mine, alone) {
    var b = night(M), k, big = b ? key(b.p) : ''; if (M.big !== big) { M.big = big; M.file = null; }   // the big one changed: the picture made for saving is out of date
   
    for (k in figs) { var f = figs[k], l = Object.keys(M.favs || {}).filter(function (u) { return M.favs[u] === k; }), sig = l.join(); f.b.setAttribute('aria-pressed', (M.favs || {})[mine] === k); if (f.sig !== sig) { f.sig = sig; f.b.querySelectorAll('canvas').forEach(function (c) { c.remove(); }); l.filter(function (u) { return u !== mine; }).forEach(function (u) { var q = M.seats.filter(function (o) { return o.uid === u; })[0]; if (q) f.b.append(head(q.look, { smile: 1 })); }); f.b.setAttribute('aria-label', 'Like this photo' + (l.length ? ', ' + l.length + (l.length === 1 ? ' heart' : ' hearts') : '')); } f.f.classList.toggle('night', !!b && key(b.p) === k); f.f.dataset.r = alone ? 'Your favourite' : 'Photo of the Night'; }
    var t = b ? (alone ? 'Your favourite: ' : 'Photo of the Night: ') + b.p.text : 'Tap the heart on your favourite.'; if ($('night').textContent !== t) $('night').textContent = t; $('night').classList.toggle('on', !!b); $('night').onclick = function () { var n = b && figs[key(b.p)]; if (n) n.f.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  }
  function show(M, me, liked) {
    $('endL').replaceChildren.apply($('endL'), board(M, me)); $('prizes').replaceChildren.apply($('prizes'), (M.aw || []).map(function (a) { var e = el('div'); e.append(el('b', '', Sh.AW[a[0]]), document.createTextNode(M.seats[a[1]].name)); return e; }));
    // the photos are painted one by one, so the page is there at once
    var box = $('album'), l = SQShow.photos(M), id = {}; box.textContent = ''; live = id; figs = {}; (function next() { if (live !== id || !l.length) return; var p = l.shift(), f = el('figure'), b = el('button', 'heart'); b.type = 'button'; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.5 2.5 12 2.5 8.4 2.5 5.6 4.7 3.5 7.3 3.5c1.9 0 3.6 1 4.7 2.8 1.1-1.8 2.8-2.8 4.7-2.8 2.6 0 4.8 2.1 4.8 4.9 0 3.6-2.5 7.1-9.5 12.1z"/></svg>'; b.onclick = function () { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); liked(key(p)); }; f.append(p.canvas || (p.canvas = D.photo(p, looks(M), 600)), el('figcaption', '', p.text || ''), b); figs[key(p)] = { f: f, b: b }; box.append(f); liked(''); setTimeout(next, 30); })();
  }
  function draw(M, t, still) { var c = $('podium'), w = Math.round((c.clientWidth || 360) * Math.min(2, devicePixelRatio || 1)), h = Math.round(w / 1.24); if (c.width !== w) { c.width = w; c.height = h; } D.podium(c.getContext('2d'), w, h, winners(M), t, still); }
  function wrap(c, t, w) { var o = [''], i; t.split(' ').forEach(function (s) { i = o.length - 1; if (o[i] && c.measureText(o[i] + ' ' + s).width > w) o.push(s); else o[i] = o[i] ? o[i] + ' ' + s : s; }); return o; }
  // the four photos with the most going on, in the order they were taken
  function best(M) { return SQShow.photos(M).sort(function (a, b) { return (b.fun || 0) - (a.fun || 0); }).slice(0, 4).sort(function (a, b) { return a.r - b.r || a.s - b.s; }); }
  // who won, in words
  function headline(M) { var l = Sh.ranks(M).filter(function (q) { return q.rank === 1; }).map(function (q) { return M.seats[q.i].name; }), z = l.pop(); return l.length ? l.join(', ') + ' and ' + z + ' win!' : z + ' wins!'; }
  function poster(M) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), W = 1080, H = 1920, r = Sh.ranks(M), y; c.width = W; c.height = H; g.fillStyle = C.star; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.22)'; for (y = -H; y < W; y += 96) { g.beginPath(); g.moveTo(y, 0); g.lineTo(y + 40, 0); g.lineTo(y + 40 + H * 0.5, H); g.lineTo(y + H * 0.5, H); g.fill(); }
    g.textAlign = 'center'; g.lineJoin = 'round'; g.font = '400 118px "Titan One",sans-serif'; g.strokeStyle = C.ink; g.lineWidth = 26; g.strokeText('Say Squish!', W / 2, 138); g.fillStyle = C.paper; g.fillText('Say Squish!', W / 2, 138);
    function card(x, y, w, h, a, f) { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(a); g.shadowColor = 'rgba(43,33,64,.4)'; g.shadowBlur = 22; g.shadowOffsetY = 9; g.fillStyle = '#fffdf7'; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent'; f(w, h); g.restore(); }
    var pod = document.createElement('canvas'); pod.width = 940; pod.height = 700; D.podium(pod.getContext('2d'), 940, 700, winners(M), 0.4, true);
    var fav = night(M), alone = !M.seats.some(function (q) { return q.uid; }), l = best(M);
    function photo(p, w, h, th, size) { var q = D.photo(p, looks(M), w), k = Math.max(w / q.width, th / q.height), sw = w / k, sh = th / k; g.drawImage(q, (q.width - sw) / 2, Math.min((q.height - sh) * 0.35, q.height - sh), sw, sh, -w / 2, -h / 2 + 14, w, th); g.fillStyle = C.ink; g.font = '400 ' + size + 'px "Patrick Hand",sans-serif'; wrap(g, p.text || '', w - 4).slice(0, 2).forEach(function (t, n, a) { g.fillText(t, 0, -h / 2 + th + 14 + size * (a.length === 1 ? 1.66 : 1.12) + n * size * 1.02); }); }
    function stand(w, h, big) { var k = (w - 40) / 940; g.drawImage(pod, -w / 2 + 20, -h / 2 + (big ? 20 : 14), 940 * k, 700 * k); g.fillStyle = C.ink; g.font = '400 ' + (big ? 58 : 36) + 'px "Titan One",sans-serif'; g.fillText(headline(M), 0, h / 2 - (big ? 68 : 26), w - 40); if (big) { g.font = '400 34px "Patrick Hand",sans-serif'; g.fillText(r.slice(0, 4).map(function (q) { return M.seats[q.i].name + ' ' + q.sum; }).join('     '), 0, h / 2 - 22, w - 50); } }
    if (!fav) card(50, 186, 980, 850, -0.012, function (w, h) { stand(w, h, true); });
    else { l = [null].concat(l.filter(function (p) { return p !== fav.p; }).slice(0, 3)); card(50, 186, 980, 850, -0.012, function (w, h) { photo(fav.p, 940, h, 700, 62); }); g.save(); g.translate(290, 226); g.rotate(-0.05); g.fillStyle = C.star; g.strokeStyle = C.ink; g.lineWidth = 8; g.beginPath(); g.rect(-262, -40, 524, 80); g.fill(); g.stroke(); g.fillStyle = C.ink; g.font = '400 46px "Titan One",sans-serif'; g.fillText(alone ? 'My favourite' : 'Photo of the Night', 0, 16, 490); g.restore(); }
    l.forEach(function (p, i) { card(40 + (i % 2) * 512, 1066 + Math.floor(i / 2) * 428, 488, 410, (i % 2 ? 1 : -1) * 0.018, function (w, h) { if (p) photo(p, 460, h, 282, 41); else stand(w, h); }); });
    return c;
  }
  function file(M) { var was = M.big; return new Promise(function (ok, no) { poster(M).toBlob(function (b) { if (!b) return no(); try { ok(was !== M.big ? new File([b], 'say-squish.jpg', { type: 'image/jpeg' }) : M.file = new File([b], 'say-squish.jpg', { type: 'image/jpeg' })); } catch (e) { no(e); } }, 'image/jpeg', 0.9); }); }
  function download(f) { var a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 9000); }
  // phones get the share sheet, which only opens straight after a tap: if making the picture took too long, it is ready for the next tap
  function save(M, done) {
    var had = !!M.file; (had ? Promise.resolve(M.file) : new Promise(function (ok) { setTimeout(ok, 30); }).then(function () { return file(M); })).then(share, function () { done('That did not work.'); });
    function share(f) { if (!(matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] }))) { download(f); return done('Saved'); } navigator.share({ files: [f] }).then(function () { done(''); }, function (e) { if (e && e.name === 'AbortError') return done(''); if (e && e.name === 'NotAllowedError' && !had) return done('Ready. Tap again'); download(f); done('Saved'); }); }
  }
  G.SQAlbum = { show: show, hearts: hearts, night: night, draw: draw, board: board, poster: poster, save: save, head: head, headline: headline, stop: function () { live = null; } };
})(window);
