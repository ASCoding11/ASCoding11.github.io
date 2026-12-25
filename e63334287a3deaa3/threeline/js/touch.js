/*
 * Touch controls (TL.Touch): a stick on the left, the view under the right thumb, and buttons round it. Only the ones that mean something now are shown.
 * input.js reads them: data-act names the action, data-latch keeps it held after a tap.
 */
(function () {
  'use strict';
  var G = TL.G, X = TL.Touch = {}, el, bt = {}; var L = [['sprint', 'Line', 'big a'], ['jump', 'Jump', 'b'], ['fire', 'Strike', 'c'], ['pull', 'Pull', 'd'], ['dodge', 'Dodge', 'e'], ['zip', 'Pull to', 'f'], ['crouch', 'Dive', 'g'], ['special', 'Power', 'h'], ['heal', 'Mend', 'i'], ['trick', 'Trick', 'j'], ['together', 'All', 'k'], ['use', 'Use', 'u'], ['next', 'Change', 'n'], ['objective', 'Where', 'w']], near = false, nearN = 0;
  X.init = function (host) { el = host; if (!TL.touch) return; host.innerHTML = '<div id="tStick"><i id="tKnob"></i></div>' + L.map(function (b) { return '<button type="button" class="tb ' + b[2] + '" data-act="' + b[0] + '" data-no-ad-refresh><span></span></button>'; }).join('') + '<button type="button" class="tb pause" data-act="pause" data-no-ad-refresh aria-label="Pause"><i></i><i></i></button>'; L.forEach(function (b) { bt[b[0]] = host.querySelector('[data-act="' + b[0] + '"]'); }); words(); TL.on('lang', words); };
  var skip = false, low = false, far = false; function words() { L.forEach(function (b) { bt[b[0]].querySelector('span').textContent = TL.t(X.says(b[0])); }); }
  // what a button says, so that the words on the screen use the same one
  X.says = function (a) { if (!TL.Menu.at) { if (a === 'jump' && skip) return 'Next'; if (a === 'crouch' && low) return 'Trip'; } for (var i = 0; i < L.length; i++) if (L[i][0] === a) return L[i][1]; return null; };
  // somebody a line or a kick can reach, further off than a fight is (js/fight.js: 24 and 26 m)
  function reach(P) { if (++nearN % 6 === 0) near = TL.G.foes.some(function (f) { return f.alive && !f.ghost && f.c.distanceTo(P.c) < 26; }); return near; }
  function on(a, v) { var b = bt[a]; if (b && b._on !== v) { b._on = v; b.classList.toggle('hid', !v); } }
  TL.on('drawn', function () { if (!TL.touch || !el) return; var P = G.player, play = G.running && !G.paused && P && !TL.Menu.at; el.classList.toggle('on', !!play); if (!play || !P.S) return; el.classList.toggle('cine', G.cine); var gnd = P.b.mode === 'ground', f = P.inFight, r = reach(P); if (skip !== !!G.cine || low !== (gnd && f)) { skip = !!G.cine; low = gnd && f; words(); el.classList.toggle('low', low); } if (far !== (r && !f)) { far = r && !f; el.classList.toggle('far', far); } on('objective', TL.Hud.goes()); on('fire', f || r && !gnd); on('pull', f || r || TL.Kit.pulls.length > 0); on('dodge', f); on('zip', !f); on('special', P.sp >= 1 && f); on('heal', P.th >= 1 && P.hp < P.hpMax - 5); on('trick', P.b.mode === 'air' && !f); on('together', TL.Team.list.length === 3 && TL.Team.k >= 1 && f); on('use', !!TL.Kit.near); on('next', TL.Team.list.length > 1 && TL.Team.can); var gb = document.getElementById('goal').classList.contains('on') ? document.getElementById('hud').style.getPropertyValue('--gb') || '0px' : '0px'; if (gb !== X._gb) { X._gb = gb; el.style.setProperty('--gb', gb); } });
})();
