/*
 * What a new player is told in the first minutes (RP.Hints): one line with the key on it, when it is of use, gone the moment it is done
 * and never back once it has been. Shown twice at most, the second time minutes later. Off in Settings > Screen > Hints; which ones are done is kept in the save.
 *   RP.Hints.add(id, { when: function (p, car) -> show it now?, done: function (p, car) -> has it been done?, on: 'foot' | 'car', keys: [actions], pad: [actions or button numbers],
 *                      t: words for keys and pad, touch: words for touch (left out: nothing to say there), wait: seconds it has to hold first })
 */
(function () {
  'use strict';
  var Hi = RP.Hints = { cur: null, rate: 1 }, L = [], el = null, now = null, left = 0, pause = 0, tick = 0, gone = 0, held = {}, first = null, moved = 0, steered = 0;
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function part() { return RP.part('hints', { n: {}, done: {} }); }
  Hi.add = function (id, o) { o.id = id; L.push(o); };

  function speed(v) { return Math.abs(v.v || 0); }
  function guns(p) { var n = 0, k; for (k in p.inv) if (k !== 'fists') n++; return n; }
  // how near the closest guard is who is after you, or who has seen nothing yet
  var foe = 999, calm = 999;
  function look(p) { var E = RP.G.ents || [], i, g, d; foe = calm = 999; for (i = 0; i < E.length; i++) { g = E[i]; if (!g || g === p || !g.alive || !g.ty || !g.state || !g.pos || g.civ) continue; d = g.pos.distanceTo(p.pos); if (g.state === 'combat') foe = Math.min(foe, d); else if (g.state !== 'search') calm = Math.min(calm, d); } }

  Hi.add('cover', { here: true, on: 'foot', keys: ['cover'], pad: ['cover'], t: 'Take cover', wait: 0.5, when: function (p) { return foe < 45 && p.state === 'move'; }, done: function (p) { return p.state === 'cover'; } });
  Hi.add('aim', { on: 'foot', keys: ['aim'], pad: ['aim'], t: 'Aim', wait: 0.5, when: function (p) { return foe < 60 && p.cur !== 'fists'; }, done: function (p) { return p.aiming; } });
  Hi.add('sneak', { on: 'foot', keys: ['stealth'], pad: ['stealth'], t: 'Sneak. Behind a guard who hasn\'t seen you: take them down', wait: 0.5, when: function (p) { return calm < 28 && foe > 60 && !p.stealth && !!RP.Run.cur; }, done: function (p) { return p.stealth; } });
  var whistled = false; RP.on('whistle', function () { whistled = true; });
  Hi.add('whistle', { here: true, on: 'foot', keys: ['melee'], pad: ['melee'], t: 'Whistle: they come to look', touch: 'Hit: whistle, and they come to look', wait: 4, when: function (p) { return !!RP.Switch && p.stealth && calm < 17 && calm > 4 && foe > 60; }, done: function () { return whistled; } });
  // Walter wrote down where to honk: said in the last street before City Hall (js/story/m01.js), where a thumb or a hand looks for the button
  var hooted = false; RP.on('horn', function () { hooted = true; });
  Hi.add('horn', { on: 'car', keys: ['horn'], pad: [10], t: 'Honk', touch: 'Honk: the button with the speaker, left of Brake', wait: 0.3, when: function (p, v) { var c = RP.Run.cur; return !!c && c.def.id === 'borrowed-time' && c.def.steps[c.step].id === 'hall' && Math.hypot(v.pos.x - 813, v.pos.z - 5215) < 230; }, done: function () { return hooted; } });
  Hi.add('radio', { on: 'car', keys: ['radio'], pad: [13], t: 'Radio: next station', touch: 'Tap the radio for the next station', wait: 25, when: function (p, v) { return !v.ty.water && speed(v) > 5 && !RP.Run.cur; }, done: function () { return !!RP.Radio && !!RP.Radio.turned; } });
  Hi.add('switch', { here: true, keys: ['switch'], pad: ['switch'], t: 'Change over: Mara or Jonah', wait: 30, when: function () { return RP.HUD.maySwap() && !(RP.Police && RP.Police.level > 0); }, done: function () { return swapped; } });
  var swapped = false; RP.on('switched', function () { swapped = true; });
  Hi.add('move', { on: 'foot', keys: ['up', 'left', 'down', 'right'], pad: ['Left stick'], t: 'Move', touch: 'Left thumb: move. Right thumb: look', wait: 5, when: function () { return moved < 1; }, done: function () { return moved >= 1; } });
  Hi.add('sprint', { on: 'foot', keys: ['up', 'up'], pad: ['sprint'], t: 'Twice, holding the second time: sprint', tp: 'Sprint', touch: 'Push past the ring to sprint', wait: 6, when: function (p) { return moved > 12; }, done: function (p) { return p.sprinting; } });
  Hi.add('go', { on: 'car', keys: ['up', 'down'], pad: [7, 6], t: 'Go and brake', wait: 1.5, when: function (p, v) { return speed(v) < 3; }, done: function (p, v) { return speed(v) > 7; } });
  Hi.add('steer', { on: 'car', keys: ['left', 'right'], pad: ['Left stick'], t: 'Steer', touch: 'Left thumb: steer', wait: 0.5, when: function (p, v) { return !v.ty.air && speed(v) > 1; }, done: function () { if (Math.abs(RP.In.move.x) > 0.3) steered += 0.25; return steered >= 1; } });
  Hi.add('hand', { on: 'car', keys: ['jump'], pad: [5], t: 'Handbrake: for sharp corners', wait: 14, when: function (p, v) { return speed(v) > 9; }, done: function () { return RP.In.down('jump'); } });
  Hi.add('back', { on: 'car', keys: ['stealth'], pad: [11], t: 'Look back', touch: 'View: tap to change it, hold to look back', wait: 40, when: function (p, v) { return !v.ty.air && speed(v) > 6; }, done: function () { return RP.Cam.behind; } });
  Hi.add('map', { keys: ['map'], pad: ['map'], t: 'The whole map', touch: 'Tap the small map for the whole one', wait: 40, when: function () { return !!RP.Marks.route; }, done: function () { var m = document.getElementById('map'); return !!m && !m.hidden; } });
  Hi.add('wheel', { on: 'foot', keys: ['wheel'], pad: ['wheel'], t: 'Hold to choose a weapon', touch: 'Tap the gun to see everything you carry', wait: 4, when: function (p) { return guns(p) > 1 && (moved > 120 || !!part().done.sprint); }, done: function () { return RP.HUD.wheelOn; } });

  // ---- a machine that can't keep up. js/sharp.js has made the picture as coarse as it goes and it is still slow: say once, and never again, that Low is smoother; the pause menu
  // then has a button for it (js/menu.js). Counted in real time and only while playing: a minute more of under 25 pictures a second than of better. Hi.lower(): 'low', or '' when it is on already. Hi.slow: it has been slow
  var was = 0, bad = 0, played = 0, one = 0, KEY = 'slickwater:slow'; Hi.slow = false; Hi.trial = false;
  Hi.lower = function () { return RP.R.qname === 'low' ? '' : 'low'; };
  function pace(at) {
    var n = at || performance.now(), d = (n - was) / 1000; was = n; if (d <= 0 || d > 1 || document.hidden || RP.test && !Hi.trial) return; one += (d - one) * 0.08; if ((played += d) < 40) return;
    bad = Math.max(0, Math.min(80, bad + (one > 1 / 25 && (RP.Sharp.low() || one > 1 / 15) ? d : -d))); if (bad > 60 && !Hi.slow && Hi.lower()) Hi.slow = true;
  }
  Hi.pace = pace;   // (with a time: for the tests)
  function saidSlow(on) { try { if (on) localStorage.setItem(KEY, '1'); return !!localStorage.getItem(KEY); } catch (e) { return !!Hi.told; } }
  Hi.add('slow', { always: true, keys: ['pause'], pad: ['pause'], t: 'Running slowly? Low graphics are smoother: see the pause menu', touch: 'Running slowly? Pause, and try low graphics', wait: 0, when: function () { return Hi.slow && !Hi.told && !saidSlow(); }, done: function () { return false; } });

  function caps(h) {
    var I = RP.In, pad = I.lastDevice === 'pad'; return (pad ? h.pad : h.keys).map(function (a) { var s = typeof a === 'number' ? I.padName(a) : /^[A-Z]/.test(a) ? RP.t(a) : pad ? I.label(a, true) : RP.t(I.label(a, false)); return s ? '<kbd' + (pad ? ' class="pad"' : '') + '>' + esc(s) + '</kbd>' : ''; }).join('');
  }
  function touching() { return RP.In.lastDevice === 'touch' || RP.touch && RP.In.lastDevice !== 'pad'; }
  function draw() { var h = now, tc = touching(), pad = RP.In.lastDevice === 'pad'; now.dev = RP.In.lastDevice; el.innerHTML = tc ? '<span>' + esc(RP.t(h.touch)) + '</span>' : caps(h) + '<span>' + esc(RP.t(pad && h.tp || h.t)) + '</span>'; }
  function hide(s) { if (!now) return; now = Hi.cur = null; el.classList.remove('on'); pause = s; }
  function frame(dt, sdt, on) {
    if (!on || !el) { was = 0; return; } pace(); var p = RP.G.player, v = p && p.vehicle, S, i, h; if (!p || RP.G.paused) { return; }
    if (sdt && !v && p.pos && first) { var d = Math.hypot(p.pos.x - first.x, p.pos.z - first.z); if (d < 3) moved += d * Hi.rate; first.x = p.pos.x; first.z = p.pos.z; } else first = p.pos && !v ? { x: p.pos.x, z: p.pos.z } : null;
    S = part(); if (now) { left -= dt; if (now.dev !== RP.In.lastDevice) draw(); }
    if ((tick -= dt) > 0) return; tick = 0.25; if (RP.settings.hints === false) { hide(0); return; } look(p);
    for (i = 0; i < L.length; i++) { h = L[i]; if (!S.done[h.id] && (!h.on || h.on === (v ? 'car' : 'foot')) && h.done(p, v)) { S.done[h.id] = 1; if (h === now) { RP.Audio.ui('tick'); hide(2); } } }
    var busy = RP.Phone && RP.Phone.up || RP.HUD.wheelOn || RP.Talk && RP.Talk.choice || RP.Story && RP.Story.scene && RP.Story.scene() || p.locked || !p.alive || document.getElementById('card').classList.contains('on') || document.getElementById('ping').classList.contains('on');
    if (now) {
      h = now; if (h.here) gone = h.when(p, v) ? 0 : gone + 0.25;   // (here: about something beside you, so it goes when that does; barely seen, it may come again soon)
      if (h.here && gone > 1) { if (left > 5.5) { S.n[h.id] = Math.max(0, (S.n[h.id] || 1) - 1); held[h.id] = -15; } hide(2); return; }
      if (left <= 0 || busy || S.done[h.id] || h.on && h.on !== (v ? 'car' : 'foot')) hide(6); return;
    }
    pause -= 0.25 * Hi.rate; for (i = 0; i < L.length; i++) {
      h = L[i]; if (S.done[h.id] || !h.always && (S.n[h.id] || 0) >= 2 || h.on && h.on !== (v ? 'car' : 'foot') || touching() && !h.touch) continue;
      if (!h.when(p, v)) { held[h.id] = Math.min(0, (held[h.id] || 0) + 0.25 * Hi.rate); continue; } held[h.id] = (held[h.id] || 0) + 0.25 * Hi.rate; if (busy || pause > 0 || held[h.id] < h.wait) continue;
      now = h; Hi.cur = h.id; if (h.always) { Hi.told = true; saidSlow(true); } else S.n[h.id] = (S.n[h.id] || 0) + 1; held[h.id] = -150; left = 9; gone = 0; draw(); el.classList.add('on'); return;
    }
  }
  RP.sys.add('hints', { order: 94, init: function () { el = document.getElementById('hint'); }, start: function () { moved = steered = 0; held = {}; pause = 1.5; first = null; }, clear: function () { hide(3); first = null; }, frame: frame });
})();
