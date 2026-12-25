/*
 * The running game (TL.Main): the frame loop, starting and stopping levels, pause, and small scripts for chapters.
 *
 * A level is { people: [names], rigs: [names], atmos, water: {...} | null, storm: bool, build(L) (may return a promise), begin(L), step(dt),
 * draw(dt), end() }. Levels are built and torn down inside the page, so sound and the locked mouse survive from one chapter to the next.
 *
 * TL.run(function* () { yield 1.5; yield function () { return done; }; yield TL.say('tern', '...'); }) runs a chapter's
 * story as a script: a number waits that many seconds, a function waits until it says so, a thing with .done waits for it.
 */
(function () {
  'use strict';
  var T = THREE, M = TL.M, R = TL.R, G = TL.G, H = TL.Main = { fps: 60, ms: 0 }, scripts = [], STEP = TL.STEP;

  // ------------------------------------------------------------------ scripts
  TL.run = function (fn, tag) { var s = { g: fn(), w: 0, tag: tag || '', done: false, stop: function () { this.done = true; } }; scripts.push(s); return s; };
  TL.stopScripts = function (tag) { scripts.forEach(function (s) { if (!tag || s.tag === tag) s.done = true; }); };
  TL.after = function (t, f) { return TL.run(function* () { yield t; f(); }, 'after'); };
  function stepScripts(dt) {
    for (var i = 0; i < scripts.length; i++) {
      var s = scripts[i], n = 0, used = false; if (s.done) continue;
      while (n++ < 20) { var w = s.w; if (typeof w === 'number') { if (used) break; used = true; w -= dt; s.w = w; if (w > 1e-5) break; } else if (typeof w === 'function') { if (!w(dt)) break; } else if (w && w.done === false) break; var r; try { r = s.g.next(w); } catch (e) { s.done = true; if (s.tag !== 'after') H.stuck = true; throw e; } if (r.done) { s.done = true; break; } s.w = r.value == null ? 0 : r.value; if (typeof s.w === 'number' && s.w <= 0) s.w = 1e-6; }
    }
    scripts = scripts.filter(function (s) { return !s.done; });
  }

  // ------------------------------------------------------------------ the loop
  // A fault in the middle of play: mostly the next picture goes well again and nobody notices. If none does for a second, or if it was a chapter's own
  // script that broke (H.stuck: the story would never go on), a page comes up that leads back to the last save point (TL.Menu.jammed)
  var last = 0, acc = 0, raf = 0, hudT = 0, jam = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame); var t0 = performance.now(), real = Math.min(.1, (now - last) / 1000 || 0); last = now; if (document.hidden) return; H.real = real; H.fps = M.damp(H.fps, 1 / Math.max(.001, real), 2, real); var ok = false; try { TL.In.update(real); tick(real); ok = true; } finally { jam = ok && !H.stuck ? Math.max(0, jam - real) : jam + real; if (jam > 1.1) TL.Menu.jammed(); } H.ms = M.damp(H.ms, performance.now() - t0, 3, real);
  }
  function tick(real) {
    var L = G.level, In = TL.In; if (In.take('pause')) TL.emit('pauseKey'); if (In.take('objective') && L && G.running && !G.paused && !G.cine) TL.Hud.where(); if (TL.Menu && TL.Menu.frame) TL.Menu.frame(real); if (!L || !G.running) { In.clearEdges(); return; }
    // slow motion eases back by itself; a hitstop all but stops the world for a few frames
    var sc = 1; if (G.paused) sc = 0; else { if (G.slowT > 0) { G.slowT -= real; var u = M.sat(G.slowT / Math.min(.35, G.slowD)); sc = M.lerp(1, G.slowK, M.smooth(u)); } if (G.hit > 0) { G.hit -= real; sc *= .04; } } G.scale = sc;
    var dt = real * sc; if (!G.paused) { TL.Cam.turn(In.look); acc += dt; var n = 0; while (acc >= STEP && n++ < 8) { step(STEP); acc -= STEP; In.clearEdges(); } if (n > 8) acc = 0; }
    draw(acc / STEP, dt, real);
  }
  function step(dt) {
    var L = G.level, i, l; G.time += dt; if (G.player) G.player.step(dt); for (l = G.actors, i = 0; i < l.length; i++) if (l[i].step && !l[i].gone) l[i].step(dt); if (l.some(gone)) { l.forEach(function (a) { if (a.gone && a.dispose) a.dispose(); }); G.actors = l.filter(kept); G.foes = G.foes.filter(kept); }
    if (TL.Kit) TL.Kit.step(dt); if (TL.Foes) TL.Foes.stepLoose(dt); if (TL.Rag) { TL.Rag.keep(); TL.Rag.update(dt); } stepScripts(dt); if (L.step) L.step(dt);
  }
  function gone(a) { return a.gone; } function kept(a) { return !a.gone; }
  function draw(al, dt, real) {
    var L = G.level, P = G.player, l = G.actors, i; if (TL.Rag) TL.Rag.blend(al); if (P) P.draw(al, dt, real); for (i = 0; i < l.length; i++) if (l[i].draw) l[i].draw(al, dt); if (TL.Kit) TL.Kit.frame(dt); if (L.draw) L.draw(dt, real);
    if (P) { TL.Cam.frame(real * (G.scale < .1 ? .25 : 1), P); if (P.actor) P.actor.root.visible = P.actor.visibleFlag && !(TL.Cam.near > .5); R.followSun(P.cpos); R.shadowSpan(P.height > 9 ? 84 : 40); } if (TL.Water) TL.Water.update(dt); R.hurt = Math.max(0, R.hurt - real * 1.6); R.low = M.damp(R.low, P && !P.dead ? M.sat(1 - P.hp / P.hpMax / .35) * .8 : P && P.dead ? 1 : 0, 3, real); TL.FX.update(dt, real); if (TL.soundFrame) TL.soundFrame(dt); if (TL.storyFrame) TL.storyFrame(G.paused ? 0 : real); if (TL.Audio) TL.Audio.frame(real); if (TL.Hud) TL.Hud.frame(real, dt); R.draw(real);
  }
  H.step = step; H.tick = tick; H.advance = function (s) { for (var t = 0; t < s - 1e-6; t += 1 / 60) { TL.In.update(1 / 60); tick(1 / 60); } };
  H.go = function () { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }; H.halt = function () { cancelAnimationFrame(raf); raf = 0; };

  // ------------------------------------------------------------------ levels
  H.clear = function () {
    var L = G.level; G.running = false; H.stuck = false; jam = 0; TL.stopScripts(); scripts = []; if (L && L.end) L.end(); G.actors.forEach(function (a) { if (a.dispose) a.dispose(); }); if (G.player) G.player.dispose(); G.player = null; G.actors = []; G.foes = []; G.allies = []; if (L && L.root) { R.scene.remove(L.root); L.root.traverse(function (o) { if (o.isMesh || o.isPoints) { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); var m = o.material; if (m && !m.userData.keep) (Array.isArray(m) ? m : [m]).forEach(function (x) { x.dispose(); }); } }); }
    G.level = null; if (TL.Foes) TL.Foes.clearLoose(); if (TL.Kit) TL.Kit.clear(); if (TL.Street) TL.Street.clear(); TL.City.clear(); TL.FX.clear(); if (TL.Water) TL.Water.clear(); TL.Cam.cine = null; TL.Cam.camMode = null; TL.Cam.trauma = 0; TL.Cam.sideK = null; TL.Cam.distK = 1; R.speed = R.charge = R.low = R.hurt = 0; if (TL.Audio) TL.Audio.clear(); if (R.post) R.post.fin.uniforms.uFade.value = 0;
  };
  // start(level, options, progress(0..1)): everything it needs is fetched, it is built, its shaders are made, and it begins
  H.start = function (L, opts, prog) {
    prog = prog || function () {}; G.paused = true; H.clear(); G.level = L; L.opts = opts || {}; L.root = new T.Group(); R.scene.add(L.root); var a = 0, b = 0, c = 0, say = function () { prog(.05 + .4 * a + .2 * b + .25 * c); };
    return Promise.all([TL.Chars.load(L.people || [], function (x) { a = x; say(); }), null, L.assets ? L.assets(function (x) { c = x; say(); }) : null]).then(function () { a = b = c = 1; say(); return pause(); })
      .then(function () { R.setAtmos(L.atmos || 'home'); TL.W.reset(L.bounds || { x0: -200, x1: 200, z0: -200, z1: 200 }); return L.build(L); }).then(function () { prog(.93); return pause(); }).then(function () { if (L.water) TL.Water.build(L.water); if (L.begin) L.begin(L); G.time = 0; acc = 0; G.hit = 0; G.slowT = 0; TL.In.reset(); draw(1, 1 / 60, 1 / 60); R.warm(); prog(1); return pause(); })
      .then(function () { G.running = true; G.paused = false; H.go(); TL.emit('begin', L); return L; });
  };
  function pause() { return new Promise(function (ok) { setTimeout(ok, 30); }); }
  H.pause = function (on) { G.paused = on; if (!on) { TL.In.reset(); TL.In.lock(); } TL.emit('pause', on); };
  // the picture to black and back (0..1 over seconds of real time)
  TL.fade = function (to, dur) { var u = R.post && R.post.fin.uniforms.uFade, el = document.getElementById('fade'), f = { done: false }, from = H.fadeV || 0, t = 0; if (H._fade) H._fade(); H._fade = TL.on('drawn', function (real) { t += real; var k = Math.min(1, t / (dur || .5)); H.fadeV = from + (to - from) * k; if (el) el.style.opacity = H.fadeV; if (k >= 1) { f.done = true; if (H._fade) { H._fade(); H._fade = null; } } }); return f; };
  var d0 = R.draw; R.draw = function (dt) { TL.emit('drawn', dt); d0(dt); };
})();
