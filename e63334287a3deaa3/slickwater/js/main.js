/* Slickwater: start-up and the frame loop. States: boot, title, play, pause, caught (the patrol got you), down
   (health ran out). A fixed 60 Hz step with an interpolated draw; at most 6 steps a frame, dt capped at 0.1 s.
   Systems (SW.system in core.js) run in order: init once at boot, reset at every new start, step while playing,
   frame every drawn frame. */
(function () {
  'use strict';
  const SW = window.SW, STEP = SW.TUNING.step, G = SW.game = {};
  let last = 0, acc = 0, booted = false;
  const each = (fn, a, b) => { for (let i = 0; i < SW.systems.length; i++) { const s = SW.systems[i]; if (s[fn]) { try { s[fn](a, b); } catch (e) { if (!s.__err) { s.__err = 1; SW.errors.push(s.name + '.' + fn + ': ' + (e && e.stack || e)); console.error(s.name + '.' + fn, e); } } } } };
  const setState = (s) => { const was = SW.state; SW.state = s; SW.emit('state', s, was); };
  G.start = () => { SW.time = 0; acc = 0; each('reset'); SW.input.clear(); setState('play'); SW.emit('game:start'); };
  G.pause = () => { if (SW.state === 'play') { setState('pause'); if (document.exitPointerLock) document.exitPointerLock(); } };
  G.resume = () => { if (SW.state === 'pause') { SW.input.clear(); setState('play'); } };
  /* The mouse was let go during play. Chrome takes the first Esc for itself to do that, so no key ever arrives: treat
     it as the Esc it was (close the map if it is open, else pause). */
  let letGoAt = -1e9;
  SW.on('pointerlock', (on) => {
    if (on || SW.state !== 'play') return;
    letGoAt = performance.now();
    if (SW.hud && SW.hud.mapOpen && SW.hud.mapOpen()) SW.hud.toggleMap(); else G.pause();
  });
  G.quit = () => { setState('title'); };
  /* The player was caught or knocked out: heat.js and player.js call this. After the screen (hud.js) the player
     presses a button that calls G.respawn(), which puts them back on foot at the patrol depot or the pier. */
  G.end = (why) => { if (SW.state === 'play') { setState(why === 'caught' ? 'caught' : 'down'); if (document.exitPointerLock) document.exitPointerLock(); } };
  G.respawn = () => { const why = SW.state; SW.emit('respawn', why); SW.input.clear(); setState('play'); };
  function tick(dt) { each('step', dt); SW.time += dt; SW.input.endStep(); }
  function frame(now, forced) {
    if (!forced) requestAnimationFrame(frame);
    let dt = forced ? STEP : Math.min(0.1, (now - last) / 1000); last = now;
    /* Read before the steps below: each step ends by clearing the presses, so a check after them only ever saw a
       press on a frame that ran no step (never at 60 Hz). Also paused while the "turn your phone" card covers the view. */
    if (SW.state === 'play' && (SW.input.pressed('pause') || (SW.hud && SW.hud.covered && SW.hud.covered()))) { SW.input.endStep(); G.pause(); }
    else if (SW.state === 'pause' && SW.input.pressed('pause')) { SW.input.endStep(); if (performance.now() - letGoAt > 300) G.resume(); }      // not the same Esc that let the mouse go
    if (SW.state === 'play' && !(SW.hud && SW.hud.mapOpen && SW.hud.mapOpen())) {        // the big map holds the game still: nobody is caught while reading it
      acc += dt; let n = 0;
      while (acc >= STEP && n < 6) { tick(STEP); acc -= STEP; n++; }
      if (n === 6) acc = 0;
    } else { SW.input.endStep(); acc = 0; }
    each('frame', dt, SW.state === 'play' ? acc / STEP : 0);
    SW.R.draw();
  }
  // the loading screen (../loadscreen.js) says the town is going up, and is really showing that, before the page is held by it
  function start() { const L = window.LoadScreen; L.step('Building the town'); L.painted().then(boot).then(L.done); }
  function boot() {
    const canvas = document.getElementById('view');
    document.title = SW.GAME_NAME;
    SW.R.init(canvas); SW.input.init(canvas);
    each('init');
    document.addEventListener('visibilitychange', () => { if (document.hidden) G.pause(); });
    booted = true; setState('title');
    if (SW.test) window.__sw = { SW: SW, step: (n) => { for (let i = 0; i < (n || 1); i++) frame(0, true); }, start: G.start,
      tp: (x, z, yaw) => { SW.player.pos.x = x; SW.player.pos.z = z; if (yaw !== undefined) SW.player.yaw = yaw; },
      press: (name, val) => SW.input.set(name, val === undefined ? 1 : val),
      snapshot: () => ({ state: SW.state, time: SW.time, errors: SW.errors.slice(), calls: SW.R.calls, tris: SW.R.tris, mode: SW.player && SW.player.mode,
        pos: SW.player && [SW.player.pos.x, SW.player.pos.z], heat: SW.heat && SW.heat.level, cars: SW.vehicles && SW.vehicles.list.length, peds: SW.peds && SW.peds.list.length,
        mission: SW.mission && SW.mission.active && SW.mission.active.id, objective: SW.mission && SW.mission.objective && SW.mission.objective.text }) };
    window.__ready = true;
    if (SW.params.has('autostart')) G.start();
    if (!SW.test || !SW.params.has('manual')) { last = performance.now(); requestAnimationFrame(frame); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
