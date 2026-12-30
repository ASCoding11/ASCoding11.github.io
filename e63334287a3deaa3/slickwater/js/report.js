/*
 * How the game runs on this very phone or computer (Settings, Screen, "How it runs here"): one page an owner can take a picture of. Nothing leaves the device.
 * Counted while somebody plays, not in menus: pictures a second on foot and in a car, pictures that took over a tenth of a second, the slowest places (ten seconds or
 * more), how long loading took, and whether the browser threw the page out (no room left: it loads anew without a word). This time and the time before are kept.
 *   RP.Report.out(): it did, the last time · RP.Report.now() · RP.Report.rows() -> [[what, value], …] · RP.Report.draw()
 */
(function () {
  'use strict';
  var RP = window.RP, KEY = 'slickwater:runs', G, was = null, me = null, last = 0, part = null, saved = 0, Rp = RP.Report = {};
  function clean() { return { at: Date.now(), on: 0, q: RP.R.qname, load: 0, foot: [0, 0], car: [0, 0], slow: 0, worst: [], lost: 0, again: 0 }; }   // (foot, car: [seconds, pictures])
  function keep(on) { me.on = on ? Date.now() : 0; me.load = Math.round((RP.readyMs || 0) / 100) / 10; me.again = RP.lost ? RP.lost.again : 0; saved = performance.now(); try { localStorage.setItem(KEY, JSON.stringify([me, was])); } catch (e) {} }
  Rp.now = function () { return me; };
  Rp.out = function () { return !!(was && was.out) && !(me && me.on || Rp.told); };   // the browser threw the page out last time (the title says it, js/menu.js, until you play)
  RP.sys.add('report', {
    order: 990,
    init: function () {
      G = RP.G; try { was = (JSON.parse(localStorage.getItem(KEY)) || [])[0] || null; } catch (e) {} if (was && was.on) was.out = 1;   // (still marked as being played: nobody closed it)
      me = clean(); RP.R.renderer.domElement.addEventListener('webglcontextlost', function () { me.lost++; keep(false); });
      var end = function () { if (me.on) keep(false); }; window.addEventListener('pagehide', end); document.addEventListener('visibilitychange', function () { if (document.hidden) end(); });
    },
    // every picture, by the clock. Ten seconds in one street are one entry
    frame: function (dt, sdt, on) {
      var t = performance.now(), d = t - last; last = t; if (!on || G.loading || G.paused || document.hidden || !G.player) { part = null; if (me.on) keep(false); return; } if (d > 2000 || !part) { part = part || { t: 0, n: 0, car: !!G.player.vehicle }; return; }
      var c = !!G.player.vehicle, b = c ? me.car : me.foot; b[0] += d / 1000; b[1]++; if (d > 100) me.slow++; if (part.car !== c) part = { t: 0, n: 0, car: c }; part.t += d; part.n++; if (part.t < 10000) { if (t - saved > 10000) keep(true); return; }
      var p = G.player.pos, w = { n: RP.Roads.corner(p.x, p.z) || '', f: Math.round(part.n * 1000 / part.t), c: c ? 1 : 0 }, L = me.worst, i = L.findIndex(function (o) { return o.n === w.n; }); part = { t: 0, n: 0, car: c };
      if (i < 0) L.push(w); else if (w.f < L[i].f) L[i] = w; L.sort(function (a, b) { return a.f - b.f; }); if (L.length > 4) L.length = 4; me.where = w.n; me.size = RP.R.renderer.domElement.width + ' \u00D7 ' + RP.R.renderer.domElement.height; keep(true);
    }
  });
  function what() {   // the phone as it calls itself
    var u = navigator.userAgent, m = /OS (\d+)[_.](\d+).* like Mac/.exec(u), a = /Android (\d+)/.exec(u), gl = RP.R.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), card = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '';
    return [m ? (/iPad/.test(u) ? 'iPad' : 'iPhone') + ', iOS ' + m[1] + '.' + m[2] : a ? 'Android ' + a[1] : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : /CrOS/.test(u) ? 'Chromebook' : 'Linux', screen.width + ' \u00D7 ' + screen.height + ' \u00B7 ' + (window.devicePixelRatio || 1).toFixed(1), String(card).replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 60)].filter(Boolean).join(' \u00B7 ');
  }
  function min(s) { return s < 60 ? RP.t('{n} s', { n: Math.round(s) }) : RP.t('{n} min', { n: Math.round(s / 60) }); }
  function rate(b) { return b[0] < 1 ? '\u2013' : RP.t('{n} pictures a second', { n: Math.round(b[1] / b[0]) }) + ' (' + min(b[0]) + ')'; }
  function out(s) { return s.out ? RP.t('Thrown out by the browser after {t}', { t: min(s.foot[0] + s.car[0]) }) + (s.where ? ', ' + s.where : '') : s.lost ? RP.t('The graphics card stopped {n} times', { n: s.lost }) : RP.t('Ended as it should'); }
  Rp.rows = function () {
    var S = [[RP.t('This device'), what()], [RP.t('Graphics'), RP.t({ low: 'Low', medium: 'Medium', high: 'High' }[me.q]) + (me.size ? ' \u00B7 ' + me.size : '')], [RP.t('Loading'), RP.t('{n} s', { n: Math.round((RP.readyMs || 0) / 1000) }) + (me.again ? ' \u00B7 ' + RP.t('{n} files came at the second try', { n: me.again }) : '')], [RP.t('On foot'), rate(me.foot)], [RP.t('In a car'), rate(me.car)], [RP.t('Stutters'), RP.t('{n} longer than a tenth of a second', { n: me.slow }) + (RP.lost && RP.lost.waits ? ' \u00B7 ' + RP.t('waited for the streets {n} times', { n: RP.lost.waits }) : '')]];
    if (me.worst.length) S.push([RP.t('Slowest places'), me.worst.map(function (w) { return w.f + ' \u00B7 ' + w.n + (w.c ? ' (' + RP.t('In a car').toLowerCase() + ')' : ''); }).join('\n')]);
    if (was) S.push([RP.t('The time before'), [new Date(was.at).toLocaleDateString(window.BackRoomLang && BackRoomLang.lang === 'es' ? 'es' : 'en', { month: 'short', day: 'numeric' }) + ' \u00B7 ' + RP.t('On foot') + ' ' + rate(was.foot), RP.t('In a car') + ' ' + rate(was.car), out(was)].join('\n')]);
    return S;
  };
  Rp.draw = function () {
    var b = document.getElementById('repBody'), d = document.createElement('dl'); b.textContent = '';
    Rp.rows().forEach(function (r) { var t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = r[0]; v.textContent = r[1]; d.appendChild(t); d.appendChild(v); }); b.appendChild(d);
  };
  Rp.text = function () { return 'Grand Burglary\n' + Rp.rows().map(function (r) { return r[0] + ': ' + r[1].replace(/\n/g, '; '); }).join('\n'); };
})();
