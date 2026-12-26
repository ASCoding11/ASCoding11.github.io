// Which parts of the screen lie on each other, or leave it, while somebody plays. Put into the page (addScriptTag); then window.CLASH: 'a × b' → { n: samples, ex: what they said and where }.
(function () {
  var C = window.CLASH = {}, n = 0, ONE = ['#objective b', '#objective span', '#objective small', '#clock', '#meters>div', '#way', '#here b', '#here span', '#place b', '#place span', '#card small', '#card b', '#card span', '#clues', '#patrol svg', '#patrol small', '#alert span', '#alert .pips', '#purse b', '#purse small', '#minimap', '#speed', '#feed>*', '#wIcon', '#wAmmo', '#wThrow', '#count', '#callout', '#prompt>*', '#choice>*', '#subs>*', '#hint', '#objMark span', '#objMark i', '#radioBtn', '#radioTag', '#ping', '#stealthTag', '#touch button', '#tel'];
  var SOLID = /^#(way|hint|subs|choice|prompt|minimap|speed|touch|tel|radioBtn|radioTag|ping|wIcon|clues|patrol svg|alert \.pips|objMark i)/, KIN = [['#minimap', '#tMap'], ['#wAmmo', '#tWheel'], ['#wIcon', '#tWheel'], ['#wThrow', '#tWheel'], ['#wAmmo', '#wThrow'], ['#aware', '#cross'], ['#prompt', '#tUse']];
  function seen(e) { var o = 1; for (var q = e; q && q.nodeType === 1; q = q.parentElement) { var s = getComputedStyle(q); if (s.display === 'none' || s.visibility === 'hidden') return 0; o *= +s.opacity; } return o; }
  function box(e, solid) {
    var L; if (solid) L = [e.getBoundingClientRect()]; else { if (!e.textContent.trim()) return null; var r = document.createRange(); r.selectNodeContents(e); L = r.getClientRects(); }
    var b = [1e9, 1e9, -1e9, -1e9]; Array.prototype.forEach.call(L, function (q) { if (q.width < 1 || q.height < 1) return; b = [Math.min(b[0], q.left), Math.min(b[1], q.top), Math.max(b[2], q.right), Math.max(b[3], q.bottom)]; }); if (b[2] < b[0]) return null;
    var st = getComputedStyle(e); if (solid && parseFloat(st.borderRadius) > 20 || e.id === 'minimap') { var d = (b[2] - b[0]) * 0.1; b = [b[0] + d, b[1] + d, b[2] - d, b[3] - d]; } return b.map(Math.round);
  }
  function put(k, ex) { var c = C[k] || (C[k] = { n: 0, ex: ex }); c.n++; }
  window.CLASHNOW = function () {
    var L = [], w = innerWidth, h = innerHeight; ONE.forEach(function (s) { document.querySelectorAll(s).forEach(function (e) { if (e.closest('#hud') && $h.hidden) return; if (seen(e) < 0.35) return; var b = box(e, SOLID.test(s)); if (b) L.push({ s: s === '#touch button' ? '#' + e.id : s, e: e, b: b, t: (e.textContent || '').trim().slice(0, 60) }); }); });
    L.forEach(function (a, i) {
      if (a.b[0] < -1 || a.b[1] < -1 || a.b[2] > w + 1 || a.b[3] > h + 1) put(a.s + ' leaves the screen', a.t + ' ' + a.b);
      if (a.e.scrollWidth > a.e.clientWidth + 2 && a.e.clientWidth && /hidden|clip/.test(getComputedStyle(a.e).overflowX)) put(a.s + ' is cut', a.t);
      for (var j = i + 1; j < L.length; j++) { var b = L[j]; if (a.e.contains(b.e) || b.e.contains(a.e) || KIN.some(function (k) { return a.s.indexOf(k[0]) === 0 && b.s.indexOf(k[1]) === 0 || b.s.indexOf(k[0]) === 0 && a.s.indexOf(k[1]) === 0; })) continue;
        if (Math.min(a.b[2], b.b[2]) - Math.max(a.b[0], b.b[0]) > 3 && Math.min(a.b[3], b.b[3]) - Math.max(a.b[1], b.b[1]) > 3) put(a.s + ' × ' + b.s, a.t + ' ' + a.b + ' | ' + b.t + ' ' + b.b); }
    });
  };
  var $h = document.getElementById('hud'), mv = RP.Map.move; RP.Map.move = function (dt) { mv(dt); if (++n % 25 === 0 && RP.G.running && document.getElementById('map').hidden) window.CLASHNOW(); };
})();
