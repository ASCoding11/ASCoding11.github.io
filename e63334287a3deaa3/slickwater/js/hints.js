/* Slickwater: first-run tips. One plate in the bottom centre (SW.hud.hint) with one tip at a time, each shown once per
   player and remembered in the save (SW.save.hints[id] = 1). A tip waits until the thing it explains has come up.
     id, when(), touch and keys (the words for each kind of controls; null = no such tip there), secs, until() (done early)
   Also the "careful" notice for a knock too light to be a crime ('veh:tap'). */
(function () {
  'use strict';
  const SW = window.SW, T = SW.TUNING.hints = { gap: 1.5, minShow: 3, tapGap: 25 };      // s between tips, s a tip always stays, s between "careful" notices
  let cur = null, t = 0, wait = 0, played = 0, driven = 0, sx = 0, sz = 0, tapAt = -99, shown = false;
  const P = () => SW.player, inCar = () => !!(P() && P().mode === 'car' && P().vehicle), heat = () => (SW.heat ? SW.heat.level | 0 : 0), job = () => !!(SW.mission && SW.mission.active);
  const seen = (id) => !!SW.save.hints[id];
  const LIST = [
    { id: 'move', secs: 14, when: () => true, until: () => SW.dist2(P().pos.x, P().pos.z, sx, sz) > 64,
      keys: 'Click the view to look around. W A S D to walk, Shift to run.', touch: 'Drag on the left to walk, on the right to look around.' },
    { id: 'jobs', secs: 14, when: () => seen('move') && !job() && !!(SW.mission && SW.mission.available().length), until: job,
      keys: 'Stand in the coral ring to start a job. On the map, jobs are coral diamonds.', touch: 'Stand in the coral ring to start a job. On the map, jobs are coral diamonds.' },
    { id: 'heat', now: true, secs: 15, when: () => heat() > 0, until: () => heat() === 0,
      keys: 'The Harbor Patrol is after you. Get out of the red ring on the map and stay out of sight.', touch: 'The Harbor Patrol is after you. Get out of the red ring on the map and stay out of sight.' },
    { id: 'officer', now: true, secs: 12, when: () => !!(SW.officer && SW.officer.chasing), until: () => !SW.officer.chasing,
      keys: 'An officer is after you on foot. Keep running and they tire. Get out of their sight or into a car and they give up.', touch: 'An officer is after you on foot. Keep running and they tire. Get out of their sight or into a car and they give up.' },
    { id: 'search', now: true, secs: 10, when: () => heat() > 0 && SW.heat.state === 'search', until: () => heat() === 0,
      keys: 'They lost sight of you. Stay hidden until the HEAT bar runs out.', touch: 'They lost sight of you. Stay hidden until the HEAT bar runs out.' },
    { id: 'drive', secs: 10, when: inCar, until: () => !inCar(),
      keys: 'W to drive, S to brake and reverse, A and D to steer. Space is the handbrake.', touch: 'Hold Gas to drive and steer with your left thumb. Brake also reverses.' },
    { id: 'wreck', secs: 9, when: () => inCar() && P().vehicle.health < 35, until: () => !inCar(),
      keys: 'This car is badly damaged and losing power. Take another one.', touch: 'This car is badly damaged and losing power. Take another one.' },
    { id: 'map', secs: 8, when: () => played > 40, until: () => !!(SW.hud.mapOpen && SW.hud.mapOpen()),
      keys: 'M opens the map of the whole city.', touch: 'The map button shows the whole city.' },
    { id: 'camera', secs: 8, when: () => driven > 45 && inCar() && heat() === 0, until: () => !!SW.settings.farCam,
      keys: 'C moves the camera further back.', touch: null },
    { id: 'radio', secs: 8, when: () => !!SW.music && SW.settings.music > 0 && driven > 90 && inCar() && heat() === 0 && !job(), until: () => false,
      keys: 'R changes the radio station.', touch: 'Pick a radio station in Settings.' }
  ];
  const words = (h) => (SW.touch ? h.touch : h.keys);
  function put(on) { if (on === shown) return; shown = on; if (SW.hud && SW.hud.hint) SW.hud.hint(on ? words(cur) : null); }
  function close() { if (!cur) return; put(false); cur = null; wait = T.gap; }
  SW.on('veh:tap', () => {
    if (SW.time - tapAt < T.tapGap || heat() > 0) return;
    tapAt = SW.time; if (SW.hud && SW.hud.toast) SW.hud.toast('Careful. A harder knock than that gets reported.', 3);
  });
  SW.system({
    name: 'hints', order: 75,
    reset() { put(false); cur = null; t = 0; wait = 1; played = driven = 0; tapAt = -99; if (P()) { sx = P().pos.x; sz = P().pos.z; } },
    step(dt) {
      if (!P() || !P().pos || !SW.hud || !SW.hud.hint) return;
      played += dt; if (inCar()) driven += dt;
      if (cur) {
        const busy = SW.touch && SW.hud.talking && SW.hud.talking();           // a phone has room for the tip or for someone talking
        put(!busy); if (busy) return;
        t += dt;
        if (t >= T.minShow && !seen(cur.id)) { SW.save.hints[cur.id] = 1; SW.store(); }
        if (t >= cur.secs || ((cur.now || t >= T.minShow) && cur.until())      /* now: wrong the moment it no longer holds */) close();
        return;
      }
      if (wait > 0) { wait -= dt; return; }
      for (let i = 0; i < LIST.length; i++) { const h = LIST[i]; if (seen(h.id) || !words(h) || !h.when()) continue; cur = h; t = 0; put(true); return; }
    }
  });
})();
