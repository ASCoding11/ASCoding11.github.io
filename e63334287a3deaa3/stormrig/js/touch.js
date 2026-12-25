/*
 * The buttons on a phone or tablet (SR.Touch). input.js follows the fingers (a stick wherever the left thumb lands, look by dragging
 * on the right); this draws the right set of buttons for whoever is being played and says when each can be used.
 *
 *   SR.Touch.init(el) once · SR.Touch.frame(real) every frame, from main.js · SR.Touch.set: 'foot' 'kettle' 'bird' 'job' 'cine' or ''
 *   A button: [action, icon, label, x, y, size, { show(P), k(P) 0..1 how ready it is, label(P), hot(P) }]; x and y are its middle,
 *   measured from the bottom right corner, in pixels on a screen whose short side is 390
 *   (Every button has data-no-ad-refresh, as the site asks of in-game buttons.)
 */
(function () {
  'use strict';
  var G = SR.G, M = SR.M, N = SR.Touch = { set: '' }, host, sets = {}, F = 'fill="currentColor" stroke="none"';
  var ICON = {
    bolt: '<path ' + F + ' d="M13.4 2 5 13.6h5.3L8.8 22 18.8 9.8h-5.9z"/>', heavy: '<circle ' + F + ' cx="12" cy="12" r="3.8"/><path d="M5.2 6a9.4 9.4 0 0 0 0 12M18.8 6a9.4 9.4 0 0 1 0 12"/>',
    fish: '<path ' + F + ' d="M1.8 12c3.6-5.4 10.2-5.4 14.2 0-4 5.4-10.6 5.4-14.2 0z"/><path ' + F + ' d="m15.2 12 6.6-5v10z"/>', light: '<circle ' + F + ' cx="6.6" cy="12" r="3.6"/><path d="M12.4 12H22M11.6 8.4l8.6-4.4M11.6 15.6l8.6 4.4"/>',
    fist: '<path d="M5 11v5.2A4.2 4.2 0 0 0 9.2 20.4h5.6a4.2 4.2 0 0 0 4.2-4.2V8.4a1.7 1.7 0 0 0-3.4 0V11m0-3.9a1.7 1.7 0 0 0-3.5 0V11m0-4.2a1.7 1.7 0 0 0-3.5 0V11m0-3a1.7 1.7 0 0 0-3.6 0v4"/>', storm: '<path ' + F + ' d="m13.6 1.6-5 6.2h3.2l-1.6 4.6 5.4-6.4h-3.2z"/><path d="M8.4 14.2h7.2M9.4 14.2V22m5.2-7.8V22"/>',
    up: '<path d="m5.4 15 6.6-6.8 6.6 6.8"/>', down: '<path d="m5.4 9 6.6 6.8L18.6 9"/>', rivet: '<circle ' + F + ' cx="4.6" cy="12" r="2.4"/><circle ' + F + ' cx="11.6" cy="12" r="2.4"/><path d="M16.6 12h5.6"/>',
    hook: '<circle cx="14" cy="4" r="1.9"/><path d="M14 6v8.6a4.7 4.7 0 0 1-9.4 0v-1.4L2.6 15.4M4.6 13.2l2.2 2"/>', steam: '<path d="M6 21c-2.2-3.2 2.2-5.4 0-9S8.2 6.2 6 3M12 21c-2.2-3.2 2.2-5.4 0-9s2.2-5.8 0-9M18 21c-2.2-3.2 2.2-5.4 0-9s2.2-5.8 0-9"/>',
    slam: '<path d="M12 2.600v11.600M6.6 9.4 12 14.800l5.4-5.400M3 20.400h18"/>', hop: '<path d="M12 17V5.400M6.6 10.8 12 5.400l5.4 5.400M3 20.600h18"/>', duck: '<path d="m5 5.6 7 6.2 7-6.200M4 18.600h16"/>', stand: '<path d="m5 12.2 7-6.2 7 6.200M4 18.600h16"/>',
    toss: '<circle ' + F + ' cx="4.6" cy="17.6" r="2.6"/><path d="M6.8 12.400C9.6 7 14.8 5.6 20 8.200m0 0-1.4-5.200M20 8.200l-5.2 1.2"/>', use: '<path d="M8.8 13.600V5.200a1.9 1.9 0 0 1 3.8 0v6l5 1.100a2.7 2.7 0 0 1 2.1 3.100l-1 6H10.200L4.8 15a1.9 1.9 0 0 1 2.9-2.400z"/>',
    roll: '<path d="M19.2 12a7.2 7.2 0 1 1-2.3-5.300M19.4 2.800v4.600h-4.6"/>', pause: '<path d="M8.6 5.400v13.200M15.4 5.400v13.2"/>', flag: '<path d="M6 21.600V3.600h12.400l-3 4.3 3 4.300H6"/>', press: '<circle ' + F + ' cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="9.4"/>', skip: '<path d="m5 5.6 6.4 6.400L5 18.400M12.6 5.6 19 12l-6.4 6.4"/>'
  };
  var can = function (n) { return function (P) { return P.can[n] !== false; }; }, near = function () { return !!(SR.Use && SR.Use.near); }, USE = ['use', 'use', 'Use', 228, 60, 62, { show: near }];
  var SETS = {
    bird: [   // (Up, Down and the punch, which are wanted all the time, lie where the thumb is; the Light and the lightning, which have to charge first, farther out)
      ['fire', 'bolt', 'Blast', 70, 74, 92, { show: can('fire') }], ['aim', 'heavy', 'Heavy', 158, 48, 64, { show: can('fire') }], ['sprat', 'fish', 'Sprats', 154, 122, 62, { show: can('sprat'), k: function (P) { return 1 - Math.max(0, P.spratT) / SR.TUNING.fly.spratCool; } }],
      ['beam', 'light', 'Light', 163, 193, 62, { show: can('beam'), k: function (P) { return P.charge; } }], ['melee', 'fist', 'Punch', 97, 173, 60, { show: can('melee'), label: function (P) { return P.height > 6 && P.mode !== 'ground' ? 'Dive' : 'Punch'; } }],
      ['crouch', 'down', 'Down', 34, 217, 54, { show: function (P) { return P.can.fly !== false && !P.lame; } }], ['jump', 'up', 'Up', 34, 158, 56, { show: function (P) { return (P.can.fly !== false || P.can.jump !== false) && !P.lame; } }],
      ['storm', 'storm', 'Catch', 103, 240, 58, { show: function (P) { return P.can.storm !== false && G.level && G.level.storm && !near(); }, k: function (P) { return 1 - Math.max(0, P.stormT) / SR.TUNING.fly.stormT; }, hot: function (P) { return P.stormT <= 0 && P.charge < 1 || P.pull; } }], USE ],
    kettle: [
      ['fire', 'fist', 'Ram', 70, 74, 94, { show: can('punch') }], ['aim', 'rivet', 'Rivets', 160, 48, 66, { show: can('rivet'), k: function (P) { return P.S.jam > 0 ? 0 : 1 - P.heat; } }], ['sprat', 'hook', 'Hook', 156, 124, 62, { show: can('hook'), k: function (P) { return 1 - Math.max(0, P.S.hookCool) / 1.4; } }],
      ['beam', 'steam', 'Boil', 98, 174, 64, { show: can('boil'), k: function (P) { return P.steam / .45; }, hot: function (P) { return P.steam > .97; } }], ['melee', 'slam', 'Slam', 36, 160, 56, { show: can('slam'), k: function (P) { return P.steam / .15; } }], ['jump', 'hop', 'Hop', 36, 224, 54, { show: can('hop') }], USE ],
    foot: [
      ['crouch', 'duck', 'Duck', 62, 66, 76, { label: function (P) { return P.crouch ? 'Stand' : 'Duck'; } }], ['fire', 'toss', 'Throw', 146, 48, 62, { show: function (P) { return P.canThrow && !P.carrying; } }], ['jump', 'roll', 'Roll', 60, 146, 56, { show: function (P) { return !P.carrying; } }], ['use', 'use', 'Use', 134, 124, 74, { show: near, hot: near }] ],
    job: [ ['fire', 'press', 'Press', 84, 88, 112, { show: function () { var k = SR.Build.cur.kind; return k !== 'wind' && k !== 'lens'; } }] ],
    cine: [ ['jump', 'skip', 'Skip', 54, 46, 64, { k: function () { return SR.In.held('jump') / .7; } }] ]
  };
  var TOP = [ ['pause', 'pause', '', 34, 34, 46, {}], ['objective', 'flag', '', 90, 34, 46, { show: function () { return !!SR.Hud.marks.goal; } }] ];
  function button(d, top) {
    var b = document.createElement('button'), o = d[6]; b.type = 'button'; b.className = 'tb hide'; b.setAttribute('data-act', d[0]); b.setAttribute('data-no-ad-refresh', ''); b.tabIndex = -1; b.setAttribute('aria-label', SR.t(d[2] || (d[0] === 'pause' ? 'Pause' : 'Show the way')));
    b.innerHTML = (o.k ? '<svg class="rg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47.5" pathLength="100"/></svg>' : '') + '<svg class="ic" viewBox="0 0 24 24">' + ICON[d[1]] + '</svg>' + (d[2] ? '<span>' + SR.t(d[2]) + '</span>' : '');
    return { el: b, d: d, o: o, top: top, on: false, ring: b.querySelector('.rg circle'), text: b.querySelector('span'), k: -1, lab: d[2], hot: false };
  }
  function place() {
    var w = innerWidth, h = innerHeight, k = M.clamp(Math.min(w, h) / 390, .84, 1.28); if (w < 2 || h < 2) return; if (h < 340) k = Math.min(k, h / 360); N.k = k;
    for (var s in sets) sets[s].forEach(function (b) { var d = b.d, z = Math.round(d[5] * k), e = b.el.style, edge = b.top ? 'top' : 'bottom'; e.width = e.height = z + 'px'; e.right = 'calc(env(safe-area-inset-right,0px) + ' + Math.round(d[3] * k - z / 2) + 'px)'; e[edge] = 'calc(env(safe-area-inset-' + edge + ',0px) + ' + Math.round(d[4] * k - z / 2) + 'px)'; e.fontSize = Math.max(11, 12.5 * k * (d[5] > 80 ? 1.1 : 1)).toFixed(1) + 'px'; });
    for (s in sets) sets[s].forEach(function (b) { var c = getComputedStyle(b.el), z = parseFloat(b.el.style.width) || 0; b.r = z / 2; b.x = w - (parseFloat(c.right) || 0) - b.r; b.y = b.top ? (parseFloat(c.top) || 0) + b.r : h - (parseFloat(c.bottom) || 0) - b.r; });   // (for over)
    // where the flier's buttons begin, for the gauges: from the left, and from the bottom (the browser knows how much a notch takes)
    N.left = w; N.high = 0; sets.bird.forEach(function (b) { if (b.d === SETS.bird[SETS.bird.length - 1]) return; var c = getComputedStyle(b.el), z = Math.round(b.d[5] * k); N.left = Math.min(N.left, w - (parseFloat(c.right) || 0) - z); N.high = Math.max(N.high, (parseFloat(c.bottom) || 0) + z); });
  }
  // is there a button on screen at this place, or nearer to it than m?
  N.over = function (x, y, m) { for (var s in sets) for (var i = 0, l = sets[s]; i < l.length; i++) if (l[i].on && Math.hypot(x - l[i].x, y - l[i].y) < l[i].r + m) return true; return false; };
  N.init = function (el) {
    host = el; if (!host || !SR.touch) return; host.innerHTML = '<div id="tStick"><div id="tKnob"></div></div>';
    for (var s in SETS) sets[s] = SETS[s].map(function (d) { return button(d); }); sets.top = TOP.map(function (d) { return button(d, true); }); for (s in sets) sets[s].forEach(function (b) { host.appendChild(b.el); });
    SR.on('lang', function () { for (var s in sets) sets[s].forEach(function (b) { b.el.setAttribute('aria-label', SR.t(b.d[2] || (b.d[0] === 'pause' ? 'Pause' : 'Show the way'))); if (b.text) b.text.textContent = SR.t(b.lab); }); });
    place(); window.addEventListener('resize', place); window.addEventListener('orientationchange', function () { setTimeout(place, 250); });
  };
  function want(P) { if (!P) return ''; if (SR.Build && SR.Build.cur) return 'job'; if (G.cine) return N.skip === false ? '' : 'cine'; if (P.dead) return ''; return SETS[P.kind] ? P.kind : ''; }
  N.frame = function () {
    if (!host || !sets.top) return; var P = G.player, s = G.paused || SR.Hud.gone ? '' : want(P); N.set = s; host.classList.toggle('ghost', SR.In.dev === 'pad'); host.classList.toggle('still', s === 'cine' || s === 'job' || !s);
    for (var n in sets) for (var i = 0, l = sets[n]; i < l.length; i++) {
      var b = l[i], o = b.o, on = !!P && (n === s || n === 'top' && s !== '' && s !== 'cine') && (!o.show || !!o.show(P)); if (on !== b.on) { b.on = on; b.el.classList.toggle('hide', !on); } if (!on) continue;
      if (o.k) { var k = Math.round(M.sat(o.k(P)) * 50) / 50; if (k !== b.k) { b.k = k; b.ring.style.strokeDasharray = k * 100 + ' 100'; b.el.classList.toggle('low', k < 1); } }
      if (o.label) { var t = o.label(P); if (t !== b.lab) { b.lab = t; b.text.textContent = SR.t(t); } } if (o.hot) { var h = !!o.hot(P); if (h !== b.hot) { b.hot = h; b.el.classList.toggle('hot', h); } }
    }
  };
})();
