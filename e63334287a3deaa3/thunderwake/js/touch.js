/*
 * On-screen controls for phones and tablets (TW.Touch). The stick and the dragging are input.js's; this puts the buttons there and shows only
 * those that do something now: a power that has not been given back yet has no button.
 */
(function () {
  'use strict';
  var SKIP = 'Skip', ON = 'Go on', B = {}, host, t = 0, last = '', L = [ // act, word, right, bottom, size
    ['fire', 'Strike', 24, 30, 'big'], ['aim', 'Throw', 112, 24, 'big'], ['jump', 'Jump', 26, 118, ''], ['dodge', 'Dodge', 96, 112, ''], ['slam', 'Slam', 162, 104, ''], ['bolt', 'Bolt', 26, 186, ''], ['whirl', 'Whirl', 94, 178, ''], ['belt', 'Belt', 160, 170, 'sm'], ['use', 'Use', 200, 30, '']];
  TW.Touch = { init: function (h) {
    host = h; if (!TW.touch) return;
    L.forEach(function (l) { var b = document.createElement('button'); b.type = 'button'; b.className = 'tb hide ' + l[4]; b.setAttribute('data-act', l[0]); b.setAttribute('data-no-ad-refresh', ''); b.style.setProperty('--x', l[2]); b.style.setProperty('--y', l[3]); b.textContent = TW.t(l[1]); B[l[0]] = b; h.appendChild(b); });
    var p = document.createElement('button'); p.type = 'button'; p.className = 'tb sm top'; p.style.setProperty('--x', 12); p.setAttribute('data-act', 'pause'); p.setAttribute('data-no-ad-refresh', ''); p.setAttribute('aria-label', 'Pause'); p.textContent = 'II'; h.appendChild(p); TW.on('lang', function () { L.forEach(function (l) { B[l[0]].textContent = TW.t(l[1]); B[l[0]]._w = l[1]; }); last = ''; });
    TW.on('drawn', function (dt) { t += dt; if (t < .1) return; t = 0; frame(); });
  } };
  function set(a, on, cls, word) { var b = B[a]; b.classList.toggle('hide', !on); b.classList.toggle('lit', cls === 1); b.classList.toggle('dim', cls === -1); if (word && b._w !== word) { b._w = word; b.textContent = TW.t(word); } }
  function frame() {
    var P = TW.G.player, G = TW.G; host.classList.toggle('off', !P || !G.running || !!TW.Kit.choice); host.classList.toggle('cine', !!G.cine); if (!P) return;
    if (G.cine) { for (var k in B) set(k, false); if (G.slide && G.slide.hold) set('jump', true, 1, ON); else if (TW.Kit.canSkip()) set('jump', true, 0, SKIP); return; }   // a scene: only the pause, and a button to skip it (which is jump, as scene.js wants)
    if (B.jump._w === SKIP || B.jump._w === ON) set('jump', false, 0, 'Jump'); buttons(P); var pr = TW.Hud.pressing; if (pr && B[pr]) set(pr, true, 1);   // whatever the ring asks for has a button, lit
  }
  function buttons(P) {
    if (P.touch) { for (var k in B) set(k, !!P.touch[k], 0, P.touch[k] === true ? null : P.touch[k]); return; } // (a boat, a table and a chariot have their own few)
    var c = P.can, h = P.hammer, home = P.home(), ham = P.armName === 'hammer', fl = P.flyer(), n = h ? h.n : 0; set('fire', c.strike, 0, 'Strike'); set('aim', c.throw && fl, !home ? 1 : 0, home ? 'Throw' : fl && fl.o.keep ? 'Call' : 'Throw'); set('jump', c.jump || P.ride && P.rideArms, 0, 'Jump'); set('dodge', c.dodge, 0, 'Dodge'); set('slam', c.slam && ham, home ? 0 : -1); set('bolt', c.bolt && ham, n >= 1 ? 1 : -1); set('whirl', c.whirl && ham || P.net && !ham, P.net && !ham ? 0 : n > .1 && home ? 0 : -1); set('belt', c.belt && P.belt >= 1 && P.beltT <= 0, 1); var fk = P.finF && !(TW.Use && TW.Use.near); set('use', !!(TW.Use && TW.Use.near || fk), 1, fk ? 'Finish' : 'Use');
  }
})();
