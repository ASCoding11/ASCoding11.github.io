/* WWII: Frontline: start-up, the frame loop, and the menus. States: boot, title, cine (the film before a mission: cine.js), intro, play, pause, dead, done. */
(function () {
  'use strict';
  const MO = window.MO, $ = (id) => document.getElementById(id), M = MO.mission;
  let last = 0, back = 'title', frames = 0, booted = false;
  MO.time = 0;
  const screens = ['title', 'note', 'pause', 'dead', 'done', 'settings', 'controls', 'missions', 'story'];
  const MAIN = { title: 'b-deploy', note: 'b-accept', pause: 'b-resume', dead: 'b-retry', done: 'b-next', settings: 'b-sclose', controls: 'b-cclose', missions: 'b-mclose', story: 'b-yclose' };
  /* Every menu works from the keyboard: when one opens its main button takes the focus (Enter presses it, Tab moves on),
     and when play starts nothing keeps the focus, so Space and Enter go to the game and not to a button left behind. */
  function show(name) { const lobby = MO.mp && name === 'title'; if (lobby) name = '';      // Versus (mp.js) has a lobby where the campaign has its title
    screens.forEach((s) => $(s).classList.toggle('on', s === name)); MO.screen = lobby ? 'title' : name;
    if (name === 'title') $('b-cont').hidden = !M.saved();
    let b = $(name === 'title' && M.saved() ? 'b-cont' : MAIN[name]); if (b && b.hidden) b = $('b-again');
    if (name === 'title' && !MO.mp) $('t-menu').querySelectorAll('.btn').forEach((x) => x.classList.toggle('sel', x === b));      // (the lit bar on a touch screen, which takes no focus)
    if (b && !MO.touch) setTimeout(() => { if (MO.screen === name) b.focus({ preventScroll: true }); }, 60);
    else if (!name && document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
    if (MO.mp) MO.mp.screen(lobby ? 'lobby' : name); }
  MO.menu = { show: show, screens: screens, MAIN: MAIN };      // (the Locker, js/locker.js, adds its own screen)
  const bootStep = (p, t) => { $('boot-bar').style.width = $('t-bar').style.width = (p * 100) + '%'; if (t) $('boot-sub').textContent = MO.T(t); };
  const later = (fn) => new Promise((res, rej) => setTimeout(() => { try { fn(); res(); } catch (e) { rej(e); } }, 8));      // (rej: until December 2026 a step that failed was never heard of, and the page sat at "Building the hamlet" for good)

  /* The campaign's menu is up as soon as the page is (25 December 2026; before, you looked at the loading screen until all of a mission was made, also if you
     only wanted to pick another one), and the world is built behind it a piece at a time, so the menu answers in between. Whatever needs the world
     (Deploy, Continue, the films) waits: pressed early, it brings the loading screen back and goes ahead by itself. Warzone loads first, as before. */
  let wanted = null;
  const accepted = () => { try { return localStorage.getItem('ironveil:terms') === '1'; } catch (e) { return false; } };
  function whenBuilt(fn) {
    if (booted) { fn(); return; } if (wanted) return; wanted = fn;
    MO.audio.init(); MO.audio.setVolume(MO.settings.vol); MO.audio.play('ui_click');
    if (!MO.touch && !MO.input.padOn()) try { const p = $('view').requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {}      // (now, on the press: a browser gives the mouse only to a page that has just been clicked)
    show(''); $('boot').classList.remove('away');
  }

  async function boot() {
    let figs = []; const ahead = !MO.mp;
    try {
      $('logo').textContent = MO.GAME_NAME; document.title = MO.GAME_NAME;
      const canvas = $('view');
      // the browser can take the graphics away (a phone short of memory, a driver that restarted): the textures were drawn there
      // when the page opened, so only a reload brings them back. Stop, and say so (December 2026: the picture just froze)
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); M.lost = true; if (M.state === 'play' || M.state === 'intro') pause(true); MO.input.active = false; MO.input.unlock();
        $('x-line').textContent = MO.T(!MO.mp && M.hasCp && M.hasCp() ? 'Your device took back the graphics memory the game was using. Reload the page to carry on; your last checkpoint is kept.' : 'Your device took back the graphics memory the game was using. Reload the page to carry on.'); $('glost').classList.add('on'); $('b-reload').focus(); });
      $('b-reload').addEventListener('click', () => location.reload());
      const def = MO.missions.pick(); if (!MO.mp) { MO.save.last = def.id; MO.store(); } titleText(def);
      if (ahead) { ui(); $('title').classList.add('loading'); show(accepted() ? 'title' : 'note'); $('boot').classList.add('away'); }
      await later(() => { MO.R.init(canvas); MO.emit('boot'); MO.sky.init(def.mood); bootStep(0.08, !def.mood || /^(night|snow)/.test(def.mood) ? 'Raising the storm' : 'Building the map'); });
      const built = MO.level.steps(def); for (let i = 0; i < built.length; i++) await later(() => { built[i](); bootStep(0.08 + 0.42 * (i + 1) / built.length, 'Building the map'); });
      await later(() => { MO.fx.init(); MO.fx.setDry(MO.props.dry); });
      for (const gun of MO.weapon.ahead()) await later(gun);
      await later(() => { MO.weapon.init(); bootStep(0.66, 'Checking the weapon'); });
      await later(() => { MO.actions.init(); MO.hud.init(); MO.input.init(canvas); bootStep(0.72); if (!ahead) ui(); });
      // one of each figure stands in front of the camera while the shaders are built, then goes (the programs stay). A mission that also
      // shows somebody else says so (figures: ['c'], Marcel), or he is made the moment he walks in and the picture stops for it
      await MO.real.load();      // (the photo-real bodies and faces: real.js. If they can't be had, everybody is made in code)
      const v = MO.missions.current.views[0]; for (const k of ['r', 's', 'f'].concat((!MO.mp && MO.missions.current.figures) || [])) await later(() => { figs.push(MO.enemies.actor(k, v[3] + figs.length * 0.8, v[5])); bootStep(0.72 + 0.06 * figs.length); });
      await later(() => { MO.R.hideWeapon = true; MO.player.pos.set(-2, 0, 22); MO.R.camera.position.set(v[0], v[1], v[2]); MO.R.camera.lookAt(v[3], v[4], v[5]); MO.R.camera.updateMatrixWorld();
        if (MO.R.noCard) { const f = $('t-foot'); f.textContent = MO.T('This browser is drawing without your graphics card, so the game will run slowly. Turn on graphics acceleration in the browser\'s settings, then reload the page.'); f.style.color = 'rgba(232,227,214,.85)'; }
        if (MO.jobs) MO.jobs.show(figs[0]); MO.enemies.prime(); MO.R.ask(); });
      for (const f of figs) await later(() => MO.wounds.prime(f));      // (while the graphics card builds: what the first hit needs)
      for (const t0 = performance.now(); performance.now() - t0 < 12000 && !MO.R.built();) await later(() => {});      // (12 s at most: warm() waits for whatever is left)
      await later(() => { MO.R.warm(); MO.wounds.prime(figs[0], true); figs.forEach((s) => s.remove()); booted = true; bootStep(1); window.__ready = true;
        M.state = 'title'; if (!ahead) show(accepted() ? 'title' : 'note'); $('title').classList.remove('loading'); requestAnimationFrame(frame); MO.emit('ready');
        // Deploy (or the like) was pressed while it was loading: the loading screen stays until the mission's own fade has done its work under it (650 ms, deploy)
        const go = wanted; wanted = null; if (go) { MO.input.locked = document.pointerLockElement === canvas; go(); } setTimeout(() => $('boot').classList.add('done'), go ? 700 : 0); });
    } catch (e) { show(''); $('boot').classList.remove('away'); MO.errors.push(String(e && e.stack || e)); const s = $('boot-sub'), b = document.createElement('button'); s.textContent = MO.T('The game could not start on this device. Reload the page to try again; closing other tabs can help.');
      b.className = 'btn go'; b.textContent = MO.T('Reload the page'); b.addEventListener('click', () => location.reload());
      // with no graphics at all the site's own box (autores.js, #autores-no3d) is up over the whole page: the button goes into it, or nobody could press it
      const box = document.getElementById('autores-no3d'), card = box && box.firstChild; if (card) b.style.cssText = 'display:block;margin:16px auto 0'; (card || s).appendChild(b); console.error(e); }      // (what went wrong is in the console and MO.errors)
  }

  let deployT = 0;      // a deploy is fading in: a second click (a double-click on Deploy or Retry) must not start the mission twice
  /* noCine: straight into the mission (the tests); film: play the mission's film even if it has been seen (the Story screen) */
  function deploy(fromCp, noCine, film) {
    if (!booted) { whenBuilt(() => deploy(fromCp, noCine, film)); return; }
    if (deployT) return;
    MO.audio.init(); MO.audio.setVolume(MO.settings.vol); MO.audio.play('ui_click');
    $('fade').classList.add('on');
    deployT = setTimeout(() => { deployT = 0; show(''); M.begin(!!fromCp); MO.R.warm();      // (behind the fade: anything this mission adds is compiled before the first frame of play)
      // back in from a checkpoint: straight into play (the opening title card and radio lines are for a fresh start)
      const start = () => { if (fromCp && M.hasCp()) { M.state = 'play'; document.getElementById('intro').classList.remove('on'); } else M.intro();
        MO.hud.show(true); MO.input.active = true; MO.input.lock(); };
      // a fresh start opens with the mission's film the first time (cine.js): the world is ready behind it, and it ends at your own eyes
      const f = !fromCp && !noCine && MO.cine ? MO.cine.wanted(MO.missions.current, film) : null;
      if (f) { M.state = 'cine'; $('intro').classList.remove('on'); MO.hud.show(false); MO.input.active = false; MO.input.lock();
        MO.cine.play(f, () => { if (M.state !== 'cine') return; MO.player.reset(MO.level.spawn); MO.R.hideWeapon = false; start(); last = performance.now();
          if (MO.cine.lostMouse) setTimeout(() => { if ((M.state === 'play' || M.state === 'intro') && !MO.input.locked) pause(true); }, 300); }); }
      else start();
      MO.audio.pause(false); MO.audio.setRain(1); MO.audio.setMusic(true); $('fade').classList.remove('on'); }, 650);
  }
  function pause(on) {
    if (MO.mp) {      // Versus: the fight goes on behind the menu (nobody can stop it for the others); your soldier stands where he is
      if (on) { if (M.state !== 'play' || MO.mp.menu) return; MO.mp.menu = true; MO.input.active = false; MO.input.reset(); MO.input.unlock(); $('p-obj').textContent = MO.T('The fight goes on while this menu is open.'); $('b-restart').hidden = true; show('pause'); }
      else { MO.mp.menu = false; show(''); if (M.state === 'play') { MO.input.active = true; MO.input.lock(); } last = performance.now(); }
      return; }
    if (on) { if (M.state !== 'play' && M.state !== 'intro') return; M.prev = M.state; M.state = 'pause'; MO.input.active = false; MO.input.drop(); MO.input.unlock(); MO.audio.pause(true); $('p-obj').textContent = MO.T(MO.missions.current.title) + ': ' + MO.T(MO.missions.current.objective(M).title); show('pause'); }
    else { M.state = M.prev || 'play'; show(''); MO.input.active = true; MO.input.lock(); MO.audio.pause(false); last = performance.now(); } }
  function toTitle() { if (MO.mp) MO.mp.leaveMatch();
    if (deployT) { clearTimeout(deployT); deployT = 0; $('fade').classList.remove('on'); }      // (Retry, then Quit before the fade is over: quitting wins)
    if (MO.cine && MO.cine.on) { M.state = 'title'; MO.cine.stop(true); }
    M.state = 'title'; MO.hud.show(false); MO.input.active = false; MO.input.unlock(); MO.R.hideWeapon = true; MO.enemies.clear(); MO.squad.clear(); MO.audio.pause(false); MO.audio.setMusic(false); MO.audio.setRain(0.5); MO.audio.setIntensity(0); show('title'); }
  MO.on('state', (s) => { MO.hud.show(false); MO.input.active = false; MO.input.drop(); const end = s === 'done' && !MO.mp && !MO.params.has('nocine') && MO.missions.current.num === MO.missions.list.length;
    if (end && ending(() => { MO.input.unlock(); show('done'); })) return;      // (the last mission: the film that closes the campaign, then the grade)
    MO.input.unlock(); show(s); });
  /* the closing film (story.js 'end'), over the last mission's own world; false if there is none. M.state stays 'cine' while it runs */
  function ending(then) { const f = MO.cine && MO.cine.films.end; if (!f || MO.cine.on) return false; const back = M.state;
    MO.hud.clock(''); MO.enemies.clear(); MO.squad.clear(); MO.audio.setIntensity(0); M.state = 'cine'; show('');
    MO.cine.play(f, () => { if (M.state !== 'cine') return; M.state = back; then(); last = performance.now(); }); return true; }

  function titleText(def) {
    $('t-num').textContent = 'M' + def.num; $('t-title').textContent = MO.T(def.title); $('t-place').textContent = MO.T(def.place); $('t-line').textContent = MO.T(def.line);
  }
  function missionList() {
    const box = $('m-list'), C = MO.missions; box.textContent = '';
    const row = (num, title, line, status, enabled, cur, fn) => { const b = document.createElement('button'); b.className = 'ms' + (cur ? ' cur' : ''); b.disabled = !enabled; b.setAttribute('data-noi18n', '');
      b.innerHTML = '<span class="n"></span><span><span class="t"></span><span class="d"></span></span><span class="st"></span>';
      b.querySelector('.n').textContent = num; b.querySelector('.t').textContent = MO.T(title); b.querySelector('.d').textContent = MO.T(line); b.querySelector('.st').textContent = status;
      if (fn) b.addEventListener('click', fn); box.appendChild(b); };
    for (const d of C.list) { const r = C.rec(d.id), open = C.unlocked(d), cur = d === C.current;
      row(d.num, d.title, d.line, r.done ? MO.T('Cleared') + ' · ' + MO.T(['Ragged', 'Loud', 'Steady', 'Clean', 'Sharp', 'Textbook'][r.best || 0]) : open ? (cur ? MO.T('Ready') : MO.T('Play')) : MO.T('Locked'), open, cur,
        () => { MO.audio.ready && MO.audio.play('ui_click'); if (cur) { show('title'); return; } go(d.id); }); }
    if (MO.service) MO.service.draw($('rc-camp')); $('rc-camp').hidden = !MO.service;
    for (const c of C.COMING) row(c.num, c.title, c.line, MO.T('Coming soon'), false, false, null);
    show('missions');
  }
  /* the Story screen: the campaign so far, a chapter for every mission you can play (story.js) */
  function storyCard() {
    const box = $('y-list'), C = MO.missions, ST = MO.story; box.textContent = ''; if (!ST) { show('title'); return; }
    const add = (cls, k, t, body) => { const d = document.createElement('section'); d.className = 'ch ' + cls; d.innerHTML = '<h3><b></b><span></span></h3><p></p>'; d.querySelector('b').textContent = k; d.querySelector('span').textContent = t; d.querySelector('p').textContent = body; box.appendChild(d); return d; };
    add('pre', MO.T('Before'), MO.T(ST.prologue.title), MO.T(ST.prologue.text));
    for (const d of C.list) { const open = C.unlocked(d), ch = ST.chapters[d.id]; if (!ch) continue;
      const e = add(open ? (d === C.current ? 'cur' : '') : 'lock', 'M' + d.num, open ? MO.T(d.title) + '  ·  ' + MO.T(d.place) : MO.T('Locked'), open ? MO.T(ch.before) + (C.rec(d.id).done ? ' ' + MO.T(ch.after) : '') : MO.T('Finish the mission before it to read on.'));
      if (d === C.current) setTimeout(() => { try { e.scrollIntoView({ block: 'nearest' }); } catch (x) {} }, 80); }
    $('b-ywatch').hidden = !(MO.cine && MO.cine.films[C.current.id]); $('b-yend').hidden = !(MO.cine && MO.cine.films.end && C.current.num === C.list.length && C.rec(C.current.id).done);
    resetArm(false);
    show('story');
  }
  /* another mission: its world is built at start-up, so reload the page with it chosen */
  /* Reset the story (the Story screen): the campaign back to its first mission, as on a first visit: every mission's
     record and grade, which opening films have played, and the mission to open on. Settings, key bindings and the
     control hints already learnt stay. It takes two presses within 4 s, because it cannot be undone. */
  let resetT = 0;
  function resetArm(on) { const b = $('b-yreset'); if (!b) return; clearTimeout(resetT); resetT = 0; b.classList.toggle('arm', on); b.textContent = MO.T(on ? 'Press again to erase all progress' : 'Reset the story'); if (on) resetT = setTimeout(() => resetArm(false), 4000); }
  function resetStory() { if (!$('b-yreset').classList.contains('arm')) { resetArm(true); return; }
    const first = MO.missions.list.slice().sort((a, b) => a.num - b.num)[0]; MO.save.missions = {}; MO.save.seen = {}; delete MO.save.cp; MO.save.rst = Date.now(); MO.store(true); go(first.id); }
  function go(id) { MO.save.last = id; MO.store(); const u = new URL(location.href); u.searchParams.set('m', id); location.href = u.toString(); }
  /* the controls, written out for the chosen key layout: the Controls card in full, the title a short list */
  function keyRows() {
    if (MO.input.padOn()) { const n = MO.input.padName, mp = !!(MO.mp || window.IV_MP);      // (a controller: the same list with its own buttons)
      return [['Left stick', 'Move', 'Move'], ['Right stick', 'Look', 'Look'], [n('rt'), 'Fire', 'Fire'], [n('lt'), 'Aim down the sights', 'Aim'], [n('ls'), 'Sprint', 'Sprint'], [n('a'), 'Jump', 'Jump'],
        [n('b'), 'Crouch (toggle); while sprinting: slide', 'Crouch'], mp ? null : [n('down'), 'Prone (toggle)', ''], [n('x'), 'Reload (automatic when empty)', 'Reload'], mp ? null : [n('lb'), 'Hold to plant a charge', 'Plant charge'],
        [n('rs'), 'Melee: silent, kills from behind', 'Melee'], [n('rb'), 'Throw a grenade', 'Grenade'], [n('y'), 'Switch weapon', 'Switch'], [n('up'), 'Map', 'Map'], [n('left'), 'Inspect weapon', ''], [n('right'), 'Ping a spot', ''],
        [n('view'), 'Status', ''], [n('menu'), 'Pause', '']].filter(Boolean); }
    if (MO.touch) return [['Left thumb', 'Drag to move. Push far forward to sprint.'], ['Right thumb', 'Drag to look around'], ['Fire', 'Hold to fire'], ['Aim', 'Aim down the sights'], ['Load', 'Reload'], ['Duck', 'Crouch. While sprinting: slide.'], ['Jump', 'Jump'], ['Nade', 'Throw a grenade'],
      ['Hit', MO.mp || window.IV_MP ? 'Rifle butt: kills at once from behind' : 'Rifle butt, when a man is close: silent, and it kills at once from behind'], ['Ammunition count', 'Tap it to switch weapons'], MO.mp || window.IV_MP ? ['Table', 'The players and their scores'] : ['Hold', 'Hold to plant a charge'], ['Map', 'Map'], ['II', 'Pause']].map((r) => [r[0], r[1], '']);      // (a touch screen: its own buttons, not the keys)
    const mac = MO.settings.keys === 'mac';
    // [key, what it does, short title label or '' to leave it off the title]
    return [['W A S D', 'Move', 'Move'], ['Mouse / trackpad', 'Look (arrow keys also work)', 'Look'], ['Left click', 'Fire', 'Fire'],
      mac ? [MO.settings.aimTap ? 'Left Shift' : 'Left Shift (hold)', 'Aim down the sights (right click too)', 'Aim'] : [MO.settings.aimTap ? 'Right click' : 'Right click (hold)', 'Aim down the sights', 'Aim'],
      mac ? ['Left Control (hold) or W twice', 'Sprint', 'Sprint'] : ['Shift (hold) or W twice', 'Sprint', 'Sprint'],
      ['Space', 'Jump', 'Jump'], ['C', 'Crouch (toggle); while sprinting: slide', 'Crouch'], ['Z', 'Prone (toggle)', ''], ['R', 'Reload (automatic when empty)', 'Reload'],
      ['E', 'Hold to plant a charge', 'Plant charge'], ['F', 'Melee: silent, kills from behind', 'Melee'], ['G', 'Throw a grenade', 'Grenade'], ['T', 'Inspect weapon', ''], ['M', 'Map', 'Map'],
      ['1 / 2 / Q', 'Switch weapon (the mouse wheel too)', 'Switch'], ['V', 'Ping a spot', ''], ['Tab / Caps Lock', 'Status', ''], ['Esc', 'Pause', '']].filter((r) => !MO.mp || (r[0] !== 'E' && r[0] !== 'Z'));      // (Warzone: nothing to plant, and nobody lies down)
  }
  function keyLists() {
    const ctl = $('ctl-list'), tk = $('t-keys'); ctl.textContent = ''; tk.textContent = '';
    for (const r of keyRows()) { const b = document.createElement('b'), k = document.createElement('kbd'), sp = document.createElement('span'); k.textContent = MO.T(r[0]); b.appendChild(k); sp.textContent = MO.T(r[1]); ctl.appendChild(b); ctl.appendChild(sp);
      if (r[2]) { const s = document.createElement('span'), kk = document.createElement('kbd'); kk.textContent = MO.T(r[0].replace(' (hold)', '')); s.appendChild(kk); s.appendChild(document.createTextNode(MO.T(r[2]))); tk.appendChild(s); } }
  }
  function ui() {
    MO.input.padStart();
    const S = MO.settings, on = (id, fn) => $(id).addEventListener('click', fn);
    on('b-accept', () => { try { localStorage.setItem('ironveil:terms', '1'); } catch (e) {} show('title'); });
    on('b-deploy', () => deploy(false)); on('b-again', () => deploy(false)); on('b-retry', () => deploy(true));
    on('b-easy', () => { if (deployT) return; S.diff = $('s-diff').value = 'recruit'; MO.applyDiff(); MO.store(); deploy(true); });
    on('b-cont', () => whenBuilt(() => { if (!deployT) deploy(M.resume()); }));
    // a button that would throw play away asks first: one press changes its words, a second within 4 s does it (`when`: only if there is something to lose)
    const sure = (id, ask, when, fn) => { const b = $(id); let t = 0, t0 = 0, was = ''; const off = () => { if (t) { clearTimeout(t); t = 0; b.classList.remove('arm'); b.textContent = was; } };
      on(id, () => { if (!t && when()) { was = b.textContent; b.textContent = MO.T(ask); b.classList.add('arm'); t0 = performance.now(); t = setTimeout(off, 4000); return; } if (t && performance.now() - t0 < 300) return; off(); fn(); }); };
    sure('b-restart', 'Press again to start over', () => M.time > 20, () => { MO.audio.pause(false); deploy(false); });
    sure('b-quit', 'Press again to quit', () => !MO.mp && M.time > 20 && !M.hasCp(), toTitle);      // (past a checkpoint, Continue on the title brings you back to it)
    // full screen where the browser allows a page to do it (Android, iPad, computers); iPhone Safari doesn't, so it gets a tip
    const de = document.documentElement, canFull = !!(de.requestFullscreen || de.webkitRequestFullscreen), isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
    $('b-full').hidden = !canFull; $('p-tip').hidden = canFull || !MO.touch;
    const fullText = () => { $('b-full').textContent = MO.T(isFull() ? 'Exit full screen' : 'Full screen'); };
    on('b-full', () => { try { if (isFull()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const p = (de.requestFullscreen || de.webkitRequestFullscreen).call(de, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } } catch (e) {} setTimeout(() => { fullText(); if (!isFull()) $('p-tip').hidden = false; }, 500); });
    document.addEventListener('fullscreenchange', fullText); document.addEventListener('webkitfullscreenchange', fullText); fullText();
    on('b-missions', missionList); on('b-story', storyCard); on('b-yclose', () => show('title')); on('b-yreset', resetStory); on('b-ywatch', () => deploy(false, false, true)); on('b-yend', () => whenBuilt(() => { MO.audio.init(); MO.audio.setVolume(MO.settings.vol); ending(storyCard); })); on('b-mclose', () => show('title')); on('b-next', () => { const n = MO.missions.list.find((d) => d.num === MO.missions.current.num + 1); if (n) go(n.id); });
    on('b-resume', () => pause(false)); on('b-dquit', toTitle); on('b-gquit', toTitle);
    const open = (which) => () => { back = MO.screen; show(which); };
    on('b-settings', open('settings')); on('b-psettings', open('settings')); on('b-controls', open('controls')); on('b-pcontrols', open('controls'));
    addEventListener('keydown', (e) => { const b = e.key === 'Escape' && (MO.screen === 'settings' ? 'b-sclose' : MO.screen === 'controls' ? 'b-cclose' : ''); if (b) { e.preventDefault(); e.stopPropagation(); $(b).click(); } }, true);      // (Escape is Done here; it goes no further, or it would also close the pause menu behind)
    on('b-sclose', () => { MO.store(); show(back); }); on('b-cclose', () => show(back));
    $('s-q').value = S.quality; $('s-sens').value = S.sens; $('s-fov').value = S.fov; $('s-vol').value = S.vol; $('s-inv').checked = S.invertY; $('s-blood').checked = $('n-blood').checked = S.blood; if (MO.mp) { $('s-diff').closest('.row').hidden = true; $('pause').querySelector('h2').textContent = 'Menu'; }
    $('s-q').addEventListener('change', (e) => { S.quality = e.target.value; MO.store(); MO.R.easeForget(); });      // (Auto chosen again looks at the computer afresh)
    $('s-sens').addEventListener('input', (e) => { S.sens = +e.target.value; }); $('s-asens').value = S.aimSens; $('s-asens').addEventListener('input', (e) => { S.aimSens = +e.target.value; }); $('s-fov').addEventListener('input', (e) => { S.fov = +e.target.value; });
    $('s-vol').addEventListener('input', (e) => { S.vol = +e.target.value; if (MO.audio.ready) MO.audio.setVolume(S.vol); });
    $('s-mus').value = typeof S.music === 'number' ? S.music : 0.8; $('s-mus').addEventListener('input', (e) => { S.music = +e.target.value; });
    $('s-inv').addEventListener('change', (e) => { S.invertY = e.target.checked; });
    $('s-bright').value = typeof S.bright === 'number' ? S.bright : 1; $('s-bright').addEventListener('input', (e) => { S.bright = +e.target.value; });      // render.js reads it every frame
    $('s-keys').value = S.keys; $('s-auto').checked = S.autoReload !== false; keyLists();
    $('s-diff').value = S.diff || 'regular'; $('s-diff').addEventListener('change', (e) => { S.diff = e.target.value; MO.applyDiff(); MO.store(); });
    $('s-shake').value = S.shake || 'full'; $('s-shake').addEventListener('change', (e) => { S.shake = e.target.value; MO.applyFeel(); MO.store(); });
    $('s-hints').checked = S.hints !== false; $('s-hints').addEventListener('change', (e) => { S.hints = e.target.checked; if (S.hints) { MO.save.hintsSeen = {}; MO.hud.resetHints(); } MO.store(); });      // (back on: every hint again)
    $('s-flash').checked = !!S.flash; $('s-flash').addEventListener('change', (e) => { S.flash = e.target.checked; MO.applyFeel(); MO.store(); });
    $('s-keys-row').hidden = $('s-tap-row').hidden = !!MO.touch;      // (a phone has none)
    $('s-help-row').hidden = !(MO.touch || MO.input.padOn()) || !!MO.mp; $('s-help').checked = S.help !== false; $('s-help').addEventListener('change', (e) => { S.help = e.target.checked; MO.store(); });      // (player.js: only for a thumb or a stick, and not against people)
    $('s-vibe-row').hidden = !(MO.touch && navigator.vibrate); $('s-vibe').checked = S.vibe !== false; $('s-vibe').addEventListener('change', (e) => { S.vibe = e.target.checked; MO.store(); if (S.vibe) MO.buzz(40); });      // (only where a phone can buzz)
    $('s-keys').addEventListener('change', (e) => { S.keys = e.target.value; MO.store(); keyLists(); MO.input.reset(); });
    $('s-tap').checked = S.aimTap === true; $('s-tap').addEventListener('change', (e) => { S.aimTap = e.target.checked; MO.store(); keyLists(); MO.input.reset(); });
    $('s-auto').addEventListener('change', (e) => { S.autoReload = e.target.checked; MO.store(); }); for (const id of ['s-blood', 'n-blood']) $(id).addEventListener('change', (e) => { S.blood = $('s-blood').checked = $('n-blood').checked = e.target.checked; if (MO.mp) MO.mp.setBlood(S.blood); MO.store(); });      // (in Settings, and on the note before a first visit)
    for (const id of ['s-sens', 's-fov', 's-vol', 's-mus', 's-inv', 's-bright']) $(id).addEventListener('change', () => MO.store());      // kept as soon as it is let go of, not only on Done
    document.querySelectorAll('.btn').forEach((b) => b.addEventListener('pointerenter', () => { if (MO.audio.ready) MO.audio.play('ui_hover', { vol: 0.4 }); }));
    document.addEventListener('visibilitychange', () => { if (document.hidden && (M.state === 'play' || M.state === 'intro')) pause(true); });      // (the sound stops and starts by itself, on every screen: audio.js)
    MO.on('touch', () => { keyLists(); $('p-tip').hidden = canFull || !MO.touch; $('s-keys-row').hidden = $('s-tap-row').hidden = !!MO.touch; $('s-help-row').hidden = !(MO.touch || MO.input.padOn()) || !!MO.mp; $('s-vibe-row').hidden = !(MO.touch && navigator.vibrate); });      // (input.js: from fingers to the mouse and keys, or back)
    // the words this file and the HUD write themselves: again when the language is changed
    document.addEventListener('backroom:lang', () => { titleText(MO.missions.current); keyLists(); fullText(); if (booted) MO.hud.resetMap(); if (M.state !== 'title' && M.state !== 'boot' && !MO.mp) M.objective(); if (!MO.mp && M.state === 'pause') $('p-obj').textContent = MO.T(MO.missions.current.title) + ': ' + MO.T(MO.missions.current.objective(M).title); const lk = $('b-locker'); if (lk) lk.textContent = MO.T('Locker'); if (MO.mp) MO.mp.relang(); });
    if (MO.mp) MO.mp.ui({ show: show, pause: pause, toTitle: toTitle, mark: () => { last = performance.now(); } });
    if (window.BackRoomLang && BackRoomLang.apply) BackRoomLang.apply(document.body);
  }

  let tvi = 0, tvt = 0, pauseDrawn = 0;
  function frame(now, manual) {
    if (manual !== true) requestAnimationFrame(frame);
    MO.input.padPoll();
    let dt, late = 0; if (manual === true) dt = 0.033; else { MO.R.watch(now - last, M.state !== 'pause' && !document.hidden); const raw = Math.max(0, (now - last) / 1000 || 0.016); dt = Math.min(0.05, raw); late = Math.min(0.3, raw) - dt; last = now; } frames++;
    const P = MO.player, R = MO.R, I = MO.input, st = M.state;
    if (st === 'pause') { if (now - pauseDrawn > 250) { pauseDrawn = now; R.render(MO.time, 0); } return; }      // paused: the picture behind the menu is still, so draw it four times a second (for a resize), not sixty
    MO.time += dt;
    if (st === 'play' || st === 'intro' || st === 'dead' || st === 'done') {
      I.poll(dt); if (st === 'intro') I.fire = I.fireP = false;
      if (MO.mp && MO.mp.menu) { if (I.pauseP) pause(false); I.mx = I.my = I.lx = I.ly = 0; I.fire = I.aim = I.sprint = I.use = false; }      // (Versus: its menu is open, the world is not stopped)
      else if (I.pauseP && (st === 'play' || st === 'intro')) { I.endFrame(); pause(true); if (!MO.mp) return; }
      if (st === 'done') { I.mx = I.my = 0; I.fire = I.fireP = false; }
      P.update(dt); MO.climb && MO.climb.update(dt); MO.weapon.update(dt); MO.actions.update(dt); MO.work && MO.work.update(dt);
      /* Warzone below 20 frames a second: the match doesn't wait for a slow computer, so you catch up in further steps of 0.05 s at
         most (you, your gun and your grenades). Before, everyone else kept full speed while you walked and fired in slow motion. */
      const mapP = I.mapP;      // (the catching up below clears the presses, and this one is read after it, by hud.js: without this the map key did nothing on a slow computer)
      if (MO.mp && st === 'play') while (late > 0.001 && P.alive) { const h = Math.min(0.05, late); late -= h; MO.time += h; I.endFrame(); I.poll(h); if (MO.mp.menu) { I.mx = I.my = I.lx = I.ly = 0; I.sprint = I.use = false; } P.update(h); MO.weapon.update(h); MO.actions.update(h); }
      I.mapP = mapP;
      MO.enemies.update(dt); if (MO.mp) MO.mp.update(dt); else { MO.squad.update(dt); M.update(dt); } if (st === 'play' || st === 'intro') MO.hud.update(dt);
      I.endFrame();
    } else if (st === 'cine') {      // the film before a mission: the world runs (nobody sees you), the film moves the camera
      MO.cine.update(dt); if (M.state === 'cine') MO.enemies.update(dt); I.endFrame();
    } else {      // title: a slow drift past three views of the hamlet
      if (MO.mp) MO.mp.update(dt);
      const TV = MO.missions.current.views; tvt += dt; if (tvt > 14) { tvt = 0; tvi = (tvi + 1) % TV.length; } const v = TV[tvi % TV.length], k = tvt / 14;
      R.camera.position.set(v[0] + k * 1.6, v[1] + k * 0.1, v[2] - k * 1.2); R.camera.lookAt(v[3], v[4], v[5]); P.pos.set(v[0], 0, v[2]);
      if (R.camera.fov !== 60) { R.camera.fov = 60; R.camera.updateProjectionMatrix(); }
      const u = R.mFinal.uniforms; u.uFade.value = MO.sat(Math.min(tvt, 14 - tvt) * 1.2); u.uHurt.value = 0; u.uLow.value = 0;
    }
    if (st !== 'title') R.mFinal.uniforms.uFade.value = 1;
    MO.fx.update(dt, MO.time); MO.level.update(MO.time); MO.sky.update(MO.time, dt);
    if (MO.fx.shake > 0 && MO.shakeK > 0) { const t = Math.min(1, MO.fx.shake), k = t * t * MO.shakeK, a = MO.time * 18;      // trauma squared, as sums of sines at unrelated rates: a wobble, not a buzz
      R.camera.rotation.x += 0.008 * k * (Math.sin(a * 1.7) + 0.5 * Math.sin(a * 4.1 + 1.3)); R.camera.rotation.y += 0.008 * k * (Math.sin(a * 2.3 + 0.7) + 0.5 * Math.sin(a * 3.7)); R.camera.rotation.z += 0.009 * k * Math.sin(a * 1.1 + 2.1); }
    if (MO.audio.ready) { const c = R.camera, e = c.matrixWorld.elements; c.updateMatrixWorld(); MO.audio.setListener(c.position.x, c.position.y, c.position.z, -e[8], -e[9], -e[10], e[4], e[5], e[6]);
      let dry = false; for (const b of MO.props.dry) if (P.pos.x > b.minX && P.pos.x < b.maxX && P.pos.z > b.minZ && P.pos.z < b.maxZ) dry = true; if (st !== 'title' && dry !== MO._dry) { MO._dry = dry; MO.audio.setRain(dry ? 0.45 : 1); } }
    if (manual !== true) R.render(MO.time, dt);
    window.__frames = frames;
  }
  /* hooks for automated tests. reach(): can whoever walks by the path grid (the squad, the enemy) get from the start to
     each target, from there to its checkpoint and the way out, and from every gate to each target? It returns what
     cannot be reached, so an empty list is a pass. Run it after changing a map: a gap the player squeezes through
     can still be closed to everyone else, and a checkpoint can end up inside something added later. */
  window.__mo = { MO: MO, step: (n) => { for (let i = 0; i < n; i++) frame(performance.now(), true); }, deploy: (cp, film) => deploy(cp, !film, film), pause: pause, tp: (x, z, yaw) => { MO.player.pos.set(x, 0, z); if (yaw !== undefined) MO.player.yaw = yaw; }, state: () => M.state,
    reach: () => { const L = MO.level, Ph = MO.phys, EX = L.exit.foot || L.exit, s = L.spawn, bad = [], ok = (ax, az, x, z) => { const p = Ph.path(ax, az, x, z), e = p && p[p.length - 1]; return !!e && Math.hypot(e.x - x, e.z - z) < 1.5; };
      L.targets.forEach((t) => { const r = (t.reach || 2.6) - 0.3; let q = null;        // somewhere to stand at the target, with a clear view of it, that you can walk to from the start
        if ((t.y0 || 0) > 1) { if (t.foot && Ph.walkable(t.foot.x, t.foot.z) && ok(s.x, s.z, t.foot.x, t.foot.z)) q = [t.foot.x, t.foot.z]; }      // up on a floor the grid doesn't know (a roof): the foot of the way up instead
        else for (let k = 0; k < 16 && !q; k++) { const a = k / 16 * 6.283, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r; if (Ph.walkable(x, z) && M.clear(t, x, (t.y0 || 0) + 1.66, z) && ok(s.x, s.z, x, z)) q = [x, z]; }
        if (!q) { bad.push('target ' + t.id); return; }
        if (t.cp && !(t.cp.y > 1) && (!Ph.walkable(t.cp.x, t.cp.z) || Ph.blocked(t.cp.x, 0, t.cp.z, 0.34, 1.78) || !ok(q[0], q[1], t.cp.x, t.cp.z))) bad.push('checkpoint ' + t.id);
        if (!ok(q[0], q[1], EX.x, EX.z)) bad.push('exit from ' + t.id); L.gates.forEach((g, j) => { if (!ok(g.x, g.z, q[0], q[1])) bad.push('gate ' + j + ' to ' + t.id); }); });
      return bad; } };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
})();
