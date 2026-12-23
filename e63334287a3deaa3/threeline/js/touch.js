/*
 * Touch controls (TL.Touch): a stick on the left, the view under the right thumb, and buttons round it. Only the ones that mean something now are shown.
 * input.js reads them: data-act names the action, data-latch keeps it held after a tap.
 */
(function () {
  'use strict';
  var G = TL.G, X = TL.Touch = {}, el, bt = {}; var L = [['sprint', 'Line', 'big a'], ['jump', 'Jump', 'b'], ['fire', 'Strike', 'c'], ['pull', 'Pull', 'd'], ['dodge', 'Dodge', 'e'], ['zip', 'Pull to', 'f'], ['crouch', 'Dive', 'g'], ['special', 'Own', 'h'], ['heal', 'Mend', 'i'], ['trick', 'Trick', 'j'], ['together', 'All', 'k'], ['use', 'Use', 'u'], ['next', 'Change', 'n']];
  X.init = function (host) { el = host; if (!TL.touch) return; host.innerHTML = '<div id="tStick"><i id="tKnob"></i></div>' + L.map(function (b) { return '<button type="button" class="tb ' + b[2] + '" data-act="' + b[0] + '" data-no-ad-refresh><span></span></button>'; }).join('') + '<button type="button" class="tb pause" data-act="pause" data-no-ad-refresh aria-label="Pause"><i></i><i></i></button>'; L.forEach(function (b) { bt[b[0]] = host.querySelector('[data-act="' + b[0] + '"]'); }); words(); TL.on('lang', words); };
  function words() { L.forEach(function (b) { bt[b[0]].querySelector('span').textContent = TL.t(b[1]); }); } function on(a, v) { var b = bt[a]; if (b && b._on !== v) { b._on = v; b.classList.toggle('hid', !v); } }
  TL.on('drawn', function () { if (!TL.touch || !el) return; var P = G.player, play = G.running && !G.paused && P && !TL.Menu.at; el.classList.toggle('on', !!play); if (!play || !P.S) return; el.classList.toggle('cine', G.cine); var gnd = P.b.mode === 'ground', f = P.inFight; on('fire', f); on('pull', f || TL.Kit.pulls.length > 0); on('dodge', f); on('zip', !f); on('crouch', !gnd || !f); on('special', P.sp >= 1 && f); on('heal', P.th >= 1 && P.hp < P.hpMax - 5); on('trick', P.b.mode === 'air' && !f); on('together', TL.Team.list.length === 3 && TL.Team.k >= 1 && f); on('use', !!TL.Kit.near); on('next', TL.Team.list.length > 1 && TL.Team.can); });
})();
