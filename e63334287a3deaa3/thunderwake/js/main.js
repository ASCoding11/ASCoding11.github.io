/*
 * The running game (TW.Main): the frame loop, starting and stopping levels, pause, and small scripts for chapters.
 *
 * A level is { people: [names], rigs: [names], atmos, water: {...} | null, storm: bool, build(L) (may return a promise), begin(L), step(dt),
 * draw(dt), end() }. Levels are built and torn down inside the page, so sound and the locked mouse survive from one chapter to the next.
 *
 * TW.run(function* () { yield 1.5; yield function () { return done; }; yield TW.say('tern', '...'); }) runs a chapter's
 * story as a script: a number waits that many seconds, a function waits until it says so, a thing with .done waits for it.
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, R = TW.R, G = TW.G, H = TW.Main = { fps: 60, ms: 0 }, scripts = [], STEP = TW.STEP;

  // ------------------------------------------------------------------ scripts
  TW.run = function (fn, tag) { var s = { g: fn(), w: 0, tag: tag || '', done: false, stop: function () { this.done = true; } }; scripts.push(s); return s; };
  TW.stopScripts = function (tag) { scripts.forEach(function (s) { if (!tag || s.tag === tag) s.done = true; }); };
  TW.after = function (t, f) { return TW.run(function* () { yield t; f(); }, 'after'); };
  function stepScripts(dt) {
    for (var i = 0; i < scripts.length; i++) {
      var s = scripts[i], n = 0; if (s.done) continue;
      while (n++ < 20) { var w = s.w; if (G.skipping && s.tag !== 'storm') { if (typeof w === 'number') w = s.w = 0; else if (w && w.done === false && w.id) { TW.hush(); } } if (typeof w === 'number') { w -= dt; s.w = w; if (w > 0) break; dt = dt; } else if (typeof w === 'function') { if (!w(dt)) break; } else if (w && w.done === false) break; var r = s.g.next(w); if (r.done) { s.done = true; break; } s.w = r.value == null ? 0 : r.value; if (typeof s.w === 'number' && s.w <= 0) s.w = 1e-6; }
    }
    scripts = scripts.filter(function (s) { return !s.done; });
  }

  // ------------------------------------------------------------------ the loop
  var last = 0, acc = 0, raf = 0, hudT = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame); var t0 = performance.now(), real = Math.min(.1, (now - last) / 1000 || 0); last = now; if (document.hidden) return; H.real = real; H.fps = M.damp(H.fps, 1 / Math.max(.001, real), 2, real); TW.In.update(real); tick(real); H.ms = M.damp(H.ms, performance.now() - t0, 3, real);
  }
  function tick(real) {
    var L = G.level, In = TW.In; if (In.take('pause')) TW.emit('pauseKey'); if (TW.Menu && TW.Menu.frame) TW.Menu.frame(real); if (!L || !G.running) { In.clearEdges(); return; }
    // slow motion eases back by itself; a hitstop all but stops the world for a few frames
    var sc = 1, still = G.paused || G.slide && G.slide.hold; if (still) sc = 0; else { if (G.slowT > 0) { G.slowT -= real; var u = M.sat(G.slowT / Math.min(.35, G.slowD)); sc = M.lerp(1, G.slowK, M.smooth(u)); } if (G.hit > 0) { G.hit -= real; sc *= .04; } } G.scale = sc;
    var dt = real * sc; if (TW.Build && TW.Build.cur && !G.paused) TW.Build.frame(real); if (!still) { TW.Cam.turn(In.look); acc += dt; var n = 0; while (acc >= STEP && n++ < 8) { step(STEP); acc -= STEP; In.clearEdges(); } if (n > 8) acc = 0; if (G.slide) rush(); }
    draw(acc / STEP, dt, real);
  }
  // the rest of a skipped scene, behind its slide: as many steps as fit in a frame
  function rush() { var n = 0, t0 = performance.now(); while (G.skipping && G.slide && n++ < 40 && performance.now() - t0 < 12) { step(STEP); if (G.level.draw) G.level.draw(STEP, STEP); TW.In.clearEdges(); } }   // (a chapter moves its own things in draw: the hammer's flight, the wave)
  function step(dt) {
    var L = G.level, i, l; G.time += dt; if (G.player) G.player.step(dt); for (l = G.actors, i = 0; i < l.length; i++) if (l[i].step && !l[i].gone) l[i].step(dt); if (l.some(gone)) { l.filter(gone).forEach(function (a) { if (a.dispose) a.dispose(); }); G.actors = l.filter(kept); G.foes = G.foes.filter(kept); }
    TW.Combat.step(dt); if (TW.Foes) { TW.Foes.stepLoose(dt); TW.Foes.stepSpikes(dt); } if (TW.Rag) { TW.Rag.keep(); TW.Rag.update(dt); } stepScripts(dt); if (TW.Kit.jobs) TW.Kit.jobs(dt); if (L.step) L.step(dt);
  }
  function gone(a) { return a.gone; } function kept(a) { return !a.gone; }
  function draw(al, dt, real) {
    var L = G.level, P = G.player, l = G.actors, i; if (TW.Rag) TW.Rag.blend(al); if (P) P.draw(al, dt, real); for (i = 0; i < l.length; i++) if (l[i].draw) l[i].draw(al, dt); if (L.draw) L.draw(dt, real);
    TW.Chars.rank(real); if (P) { TW.Cam.frame(real * (G.scale < .1 ? .25 : 1), P); R.followSun(P.cpos); R.shadowSpan(P.height > 60 ? 104 : P.height > 14 ? 52 : 26); } if (TW.Front) TW.Front.step(dt); if (TW.Water) TW.Water.update(dt); R.hurt = Math.max(0, R.hurt - real * 1.6); R.low = M.damp(R.low, P && !P.dead ? M.sat(1 - P.hp / P.hpMax / .35) * .8 : P && P.dead ? 1 : 0, 3, real); TW.FX.update(dt, real); if (TW.storyFrame) TW.storyFrame(G.paused ? 0 : real); if (TW.Speech) TW.Speech.frame(G.paused ? 0 : real); if (TW.Audio) TW.Audio.frame(real); if (TW.Hud) TW.Hud.frame(real, dt); R.draw(real);
  }
  H.step = step; H.tick = tick; H.advance = function (s) { for (var t = 0; t < s - 1e-6; t += 1 / 60) { TW.In.update(1 / 60); tick(1 / 60); } };
  H.go = function () { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }; H.halt = function () { cancelAnimationFrame(raf); raf = 0; };

  // ------------------------------------------------------------------ levels
  H.clear = function () {
    var L = G.level; G.running = false; TW.stopScripts(); scripts = []; if (L && L.end) L.end(); G.actors.forEach(function (a) { if (a.dispose) a.dispose(); }); if (G.player) G.player.dispose(); G.player = null; G.actors = []; G.foes = []; G.allies = []; if (L && L.root) { R.scene.remove(L.root); L.root.traverse(function (o) { if (o.isMesh || o.isPoints) { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); var m = o.material; if (m && !m.userData.keep) (Array.isArray(m) ? m : [m]).forEach(function (x) { x.dispose(); }); } }); }
    TW.noFade();   // (a fall, or leaving in the middle of a scene, must never leave the next start in the dark)
    G.level = null; TW.Combat.clear(); if (TW.Storm) TW.Storm.clear(); if (TW.Kit) TW.Kit.reset(); if (TW.Foes) TW.Foes.clearLoose(); TW.FX.clear(); if (TW.Water) TW.Water.clear(); if (TW.Front) TW.Front.clear(); R.setVolume(null); TW.Cam.cine = null; TW.Cam.camMode = null; TW.Cam.trauma = 0; TW.Cam.sideK = null; TW.Cam.distK = 1; R.speed = R.charge = R.low = R.hurt = 0; if (TW.Audio) TW.Audio.clear(); if (R.post) R.post.fin.uniforms.uFade.value = 0; if (TW.Use) TW.Use.clear(); if (TW.Finds) TW.Finds.clear(); TW.Braid.clear();
  };
  // start(level, options, progress(0..1)): everything it needs is fetched, it is built, its shaders are made, and it begins
  H.start = function (L, opts, prog) {
    prog = prog || function () {}; G.paused = true; H.clear(); G.level = L; L.opts = opts || {}; L.root = new T.Group(); R.scene.add(L.root); var a = 0, b = 0, c = 0, say = function () { prog(.05 + .4 * a + .2 * b + .25 * c); };
    return Promise.all([TW.Chars.load(['magni'].concat(L.people || []), function (x) { a = x; say(); }), TW.Props.load(function (x) { b = x; say(); }), L.assets ? L.assets(function (x) { c = x; say(); }) : null]).then(function () { a = b = c = 1; say(); return pause(); })
      .then(function () { R.setAtmos(L.atmos || 'yard'); TW.W.reset(L.bounds || { x0: -200, x1: 200, z0: -200, z1: 200 }); return L.build(L); }).then(function () { prog(.93); return pause(); }).then(function () { if (L.water) TW.Water.build(L.water); if (L.begin) L.begin(L); G.time = 0; acc = 0; G.hit = 0; G.slowT = 0; TW.In.reset(); draw(1, 1 / 60, 1 / 60); R.warm(); prog(1); return pause(); })
      .then(function () { G.running = true; G.paused = false; H.go(); TW.emit('begin', L); return L; });
  };
  function pause() { return new Promise(function (ok) { setTimeout(ok, 30); }); }
  H.pause = function (on) { G.paused = on; if (!on) { TW.In.reset(); TW.In.lock(); } TW.emit('pause', on); };
  // the picture to black and back (0..1 over seconds of real time). A fade another one takes over from counts as done: whoever waits on it goes on
  TW.noFade = function () { var el = document.getElementById('fade'); if (H._fade) { H._fade(); H._fade = null; H.fadeH.done = true; } H.fadeV = 0; if (el) el.style.opacity = 0; };
  TW.fade = function (to, dur) { if (G.skipping) dur = .01; var u = R.post && R.post.fin.uniforms.uFade, el = document.getElementById('fade'), f = { done: false }, from = H.fadeV || 0, t = 0; if (H._fade) { H._fade(); H.fadeH.done = true; } H.fadeH = f; H._fade = TW.on('drawn', function (real) { t += real; var k = Math.min(1, t / (dur || .5)); H.fadeV = from + (to - from) * k; if (el) el.style.opacity = H.fadeV; if (k >= 1) { f.done = true; if (H._fade) { H._fade(); H._fade = null; } } }); return f; };
  var d0 = R.draw; R.draw = function (dt) { TW.emit('drawn', dt); d0(dt); };
})();
