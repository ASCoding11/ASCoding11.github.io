/*
 * On-screen controls (GB.Touch), on touch screens only: a stick under the left thumb, drag anywhere on the right to look, and buttons that are only there
 * while they can do something. Fly stays on until it is tapped again, so the right thumb can steer. Made here; input.js follows the fingers.
 */
(function () {
  'use strict';
  var N = GB.Touch = {}, el = {}, root, L = [['fire', 'Punch', 18, 20, 84], ['jump', 'Jump', 126, 16, 68], ['sprint', 'Fly', 26, 124, 70], ['clap', 'Clap', 120, 100, 54], ['aim', 'Grab', 108, 172, 54], ['crouch', 'Drop', 200, 14, 52], ['dodge', 'Dodge', 188, 80, 54], ['use', 'Use', 182, 158, 66]];
  N.init = function (r) {
    if (!GB.touch || root) return; root = r; r.innerHTML = '<div id="tStick"><i id="tKnob"></i></div>'; L.forEach(function (d) { var b = document.createElement('button'); b.type = 'button'; b.className = 'tb hide'; b.setAttribute('data-act', d[0]); b.setAttribute('data-no-ad-refresh', ''); if (d[0] === 'sprint') b.setAttribute('data-latch', ''); b.textContent = GB.t(d[1]); b.style.cssText = 'width:' + d[4] + 'px;height:' + d[4] + 'px;right:calc(' + d[2] + 'px + env(safe-area-inset-right));bottom:calc(' + d[3] + 'px + env(safe-area-inset-bottom))'; r.appendChild(b); el[d[0]] = b; });
    var p = document.createElement('button'); p.type = 'button'; p.className = 'tb pz'; p.setAttribute('data-act', 'pause'); p.setAttribute('data-no-ad-refresh', ''); p.setAttribute('aria-label', GB.t('Pause')); p.innerHTML = '<b></b><b></b>'; r.appendChild(p); el.pause = p; var s = document.createElement('button'); s.type = 'button'; s.className = 'tb skip hide'; s.setAttribute('data-act', 'jump'); s.setAttribute('data-no-ad-refresh', ''); s.textContent = GB.t(s._l = 'Skip'); r.appendChild(s); el.skip = s; s = s.cloneNode(); s.className = 'tb skip nx hide'; s.setAttribute('data-act', 'fire'); s.textContent = GB.t(s._l = 'Next'); r.appendChild(s); el.next = s;
    var w = document.createElement('button'); w.type = 'button'; w.className = 'tb wh hide'; w.setAttribute('data-act', 'objective'); w.setAttribute('data-no-ad-refresh', ''); w.textContent = GB.t(w._l = 'Where'); r.appendChild(w); el.objective = w; L.forEach(function (d) { el[d[0]]._l = d[1]; });
  };
  function vis(a, on, label) { var b = el[a]; if (b._on !== on) { b._on = on; b.classList.toggle('hide', !on); } if (label && b._l !== label) { b._l = label; b.textContent = GB.t(label); } }
  // what a button says now, so that the words on the screen use the same one
  N.says = function (a) { return el[a] ? el[a]._l : null; };
  N.update = function () {
    var P = GB.G.player; if (!root || !P) return; var c = P.can, st = GB.Hud.strain(), cine = GB.G.cine && !st, down = P.mode === 'down', on = !cine && !st && !down && !P.frozen, air = !P.grounded() && P.mode !== 'leap'; if (cine || down || st) GB.In.unlatch('sprint');
    var sl = GB.G.slide; vis('skip', sl ? sl.hold : GB.Stage.canSkip() || GB.Hud.reading(), sl || !GB.Stage.canSkip() ? 'Go on' : 'Skip'); vis('next', cine && !sl && GB.talking); vis('objective', on && GB.Hud.goes()); vis('fire', on && !!c.punch); vis('jump', on || !!st, st ? 'Brace' : air && c.fly ? 'Rise' : 'Jump'); vis('sprint', on, c.fly ? 'Fly' : 'Run'); vis('clap', on && !!c.clap); vis('aim', on && !!c.grab, P.held ? 'Throw' : 'Grab'); vis('crouch', on && !!c.fly && air); vis('dodge', on && !!c.dodge); vis('use', !!st || down && !P.stay || on && !!GB.Use.near, st ? 'Hold' : down ? 'Get up' : 'Use'); root.classList.toggle('cine', cine); root.classList.toggle('big', !!st || down);
  };
  GB.on('lang', function () { for (var a in el) if (el[a]._l) el[a].textContent = GB.t(el[a]._l); });
  if (GB.touch) { var t = document.getElementById('touch'); if (t) N.init(t); }
})();
