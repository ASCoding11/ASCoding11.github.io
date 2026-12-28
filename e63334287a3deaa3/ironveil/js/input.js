/* WWII: Frontline: input. Keyboard and mouse (pointer lock) on computers; two thumbs on touch screens (a device with both changes over by itself: watch): the left half
   of the screen is a floating move stick, the right half looks, and the buttons sit in the corners. Arrow keys also
   look, for browsers that refuse pointer lock.
   Two key layouts (Settings): 'mac' (the default on Macs, for trackpads): hold Left Shift to aim, hold Left Control
   to sprint; 'classic' (elsewhere): hold Shift to sprint, right click to aim. In both, W pressed twice quickly sprints for as
   long as W stays held (not a toggle: let go of W and you walk again). Control is not the default sprint
   off Macs because Control+W closes the browser tab on Windows and Chromebooks, and a page can't stop that.
   Both: C crouch (toggle; while sprinting it slides), Z prone (toggle), E plant / pick up, F melee, G grenade,
   R reload, T inspect, M map, V ping, 1 and 2 pick a weapon, Q or the mouse wheel swaps, Tab or Caps Lock status,
   Esc pause. Behind a scope the sprint key holds your breath (on a touch screen, the Steady button). */
(function () {
  'use strict';
  const MO = window.MO, I = MO.input = { mx: 0, my: 0, lx: 0, ly: 0, fire: false, aim: false, sprint: false, steady: false, crouch: false, prone: false, use: false, status: false, jumpP: false, reloadP: false, pauseP: false, slideP: false, meleeP: false, nadeP: false, inspectP: false, mapP: false, pingP: false, swapP: false, slotP: 0, locked: false, active: false };
  const keys = {}, K = (c) => !!keys[c];
  let PAD = null, plx = 0, ply = 0, pmx = 0, pmy = 0, run = false, pAim = false, pUse = false, pStat = false;      // a controller: its sticks, and what it holds down
  let canvas, aimToggle = false, mouseAim = false, aimOn = false, spWas = false, capsOn = false, wAt = -9, wRun = false;      // wAt: when W was last pressed (s); wRun: W was pressed twice within WTAP and is still held
  const WTAP = 0.3;
  const mac = () => MO.settings.keys === 'mac';
  /* "Press once to aim" in the settings (aimTap, off unless it is asked for): a press of the aim button turns the aim on or off (aimOn) instead of
     it being held. The sprint key ends it, except through a scope, where that key holds your breath. */
  const tapAim = () => { if (MO.settings.aimTap) aimOn = !aimOn; };
  /* A Mac doesn't tell a page that a letter came up while Cmd was held, and the key would stay down for good. So when Cmd comes up, every key but
     the ones a Mac does tell about is let go; one that is still held goes on repeating, and that takes it up again. */
  const MODS = /^(Meta|Control|Shift|Alt|CapsLock)/, loose = {};
  const cmdUp = () => { if (keys.Enter) I.fire = false; for (const k in keys) if (keys[k] && !MODS.test(k)) { keys[k] = false; loose[k] = true; } wRun = false; };
  /* A controller (controls.js; notes: _docs/site/controls.md). It works beside the keyboard and mouse and never needs the mouse held: a browser
     does not hold it for a controller, so while one is in use I.lock() leaves the mouse alone and nothing pauses for it being free.
     The right stick is read once a frame (padPoll) and used in poll(), which Warzone calls several times in a slow frame. */
  I.padAt = 0; let padSeen = 0, padWas = '', cursor = '';
  I.padOn = () => !!(PAD && PAD.on);
  I.padName = (id) => !PAD ? id : /^(up|down|left|right)$/.test(id) ? MO.T('D-pad') + ' ' + PAD.name(id) : PAD.name(id);
  I.padPoll = () => {
    plx = ply = 0; if (!PAD) return; PAD.poll(); const now = performance.now(), cur = PAD.on && I.active ? 'none' : '';
    if (cur !== cursor) canvas.style.cursor = cursor = cur;      // (no arrow lying on the picture)
    /* Warzone's away clock: a button or stick that changed says you are still there. One held down by the controller lying on it doesn't, nor does one in a window you left. */
    if (PAD.on && now - padSeen > 500 && document.hasFocus()) { let h = ''; padSeen = now;
      for (const g of navigator.getGamepads()) if (g) h += g.buttons.map((b) => (b.pressed ? 1 : 0)).join('') + g.axes.slice(0, 4).map((a) => Math.round(a * 4)).join();
      if (h !== padWas) { padWas = h; I.padAt = now; } }
  };
  const PRESS = {
    jump: (d) => { if (d) I.jumpP = true; }, reload: (d) => { if (d) I.reloadP = true; }, swap: (d) => { if (d) I.swapP = true; }, nade: (d) => { if (d) I.nadeP = true; },
    melee: (d) => { if (d) I.meleeP = true; }, map: (d) => { if (d) I.mapP = true; }, inspect: (d) => { if (d) I.inspectP = true; }, ping: (d) => { if (d) I.pingP = true; },
    fire: (d) => { I.fire = d; if (d) I.fireP = true; }, aim: (d) => { pAim = d; if (d) run = false; }, use: (d) => { pUse = d; }, status: (d) => { pStat = d; },
    sprint: (d) => { if (d && !pAim) { run = true; I.crouch = I.prone = false; } I.steady = d; },      // (one click, and you run until the stick is let go; with a scope up it holds your breath)
    crouch: (d) => { if (!d) return; if (MO.player.sprintK > 0.5 && Math.hypot(I.mx, I.my) > 0.3) I.slideP = true; else { I.crouch = !I.crouch; I.prone = false; } },
    prone: (d) => { if (d && !MO.mp) { I.prone = !I.prone; if (I.prone) I.crouch = false; } }
  };
  I.padStart = () => {
    if (PAD || !window.Controls) return;
    const click = (id) => { const b = document.getElementById(id); if (b) b.click(); }, BACK = { settings: 'b-sclose', controls: 'b-cclose', missions: 'b-mclose', story: 'b-yclose', pause: 'b-resume' };
    PAD = Controls.pad({
      playing: () => I.active,
      move: (x, y) => { pmx = x; pmy = y; },
      look: (x, y) => { plx = x; ply = y; },
      buttons: { rt: 'fire', lt: 'aim', a: 'jump', b: 'crouch', x: 'reload', y: 'swap', lb: 'use', rb: 'nade', ls: 'sprint', rs: 'melee', up: 'map', down: 'prone', left: 'inspect', right: 'ping', view: 'status' },
      press: (a, d) => PRESS[a](d),
      pause: () => { I.pauseP = true; },
      resume: () => { if (MO.screen === 'pause') click('b-resume'); },
      back: () => { const b = BACK[MO.screen]; if (!b) return false; click(b); },
      first: '#c-skip, #b-cont, #b-deploy, #b-resume, #b-retry, #b-next, #b-again, #b-accept, #mp-go, #mp-start',
      change: (on) => {
        run = pAim = pUse = pStat = false; I.fire = I.aim = I.steady = false; pmx = pmy = 0;
        if (on) { if (MO.touch) mode(false); I.unlock(); MO.audio.init(); }
        MO.emit('touch', MO.touch);      // (the tips and the lists of keys name the buttons of what is in your hands)
        if (!on && I.active) I.lock();
      }
    });
  };
  I.init = (cv) => {
    canvas = cv;
    addEventListener('keydown', (e) => {
      if (e.code === 'CapsLock') capsOn = e.getModifierState ? e.getModifierState('CapsLock') : !capsOn;
      if (e.metaKey && !MODS.test(e.code)) { loose[e.code] = true; if (I.active && e.code.startsWith('Arrow')) e.preventDefault(); return; }      // (Cmd and a letter is for the browser)
      /* The browser's own use of a key stays out of it while you play, for the repeats of a held key as well: a held Tab would walk off to the
         address bar, and Control (which crouches or sprints here) with R would load the page again, with F open the search bar */
      if (I.active && (e.ctrlKey || e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow'))) e.preventDefault();
      if (e.repeat) { if (loose[e.code]) { keys[e.code] = true; loose[e.code] = false; } return; } keys[e.code] = true; loose[e.code] = false;
      if (!I.active) return;
      if (mac() && e.code.startsWith('Shift') && !e.metaKey) tapAim();
      if (e.code === 'KeyW') { const t = performance.now() / 1000; wRun = t - wAt < WTAP; wAt = t; }
      if (e.code === 'Space') I.jumpP = true;
      if (e.code === 'KeyR') I.reloadP = true;
      if (e.code === 'KeyC') { if (MO.player.sprintK > 0.5 && Math.hypot(I.mx, I.my) > 0.3) I.slideP = true; else { I.crouch = !I.crouch; I.prone = false; } }
      if (e.code === 'KeyZ') { I.prone = !I.prone; if (I.prone) I.crouch = false; }
      if (e.code === 'KeyF') I.meleeP = true;
      if (e.code === 'KeyG') I.nadeP = true;
      if (e.code === 'KeyT') I.inspectP = true;
      if (e.code === 'KeyM') I.mapP = true;
      if (e.code === 'KeyV') I.pingP = true;
      if (e.code === 'KeyQ') I.swapP = true;
      if (e.code === 'Digit1') I.slotP = 1; if (e.code === 'Digit2') I.slotP = 2;
      if (e.code === 'KeyP' || e.code === 'Escape') I.pauseP = true;
      if (e.code === 'Enter') { I.fire = true; if (!e.repeat) I.fireP = true; }
    });
    addEventListener('keyup', (e) => { if (e.code.startsWith('Meta')) cmdUp(); keys[e.code] = loose[e.code] = false; if (e.code === 'KeyW') wRun = false; if (e.code === 'Enter') I.fire = false; if (e.code === 'CapsLock') capsOn = e.getModifierState ? e.getModifierState('CapsLock') : false; });
    const allUp = () => { for (const k in keys) keys[k] = loose[k] = false; wRun = false; I.aim = false; mouseAim = false; aimToggle = false; I.drop(); };
    addEventListener('blur', () => { allUp(); if (I.active && I.padOn() && !MO.mp) I.pauseP = true; });      // (aimToggle: the Aim button goes out too; a controller has no mouse whose release would pause the campaign)
    /* Control and W closes the tab on Windows and Chromebooks, and a page can't stop that; it can have the browser ask first */
    addEventListener('beforeunload', (e) => { if (!I.active || !(K('ControlLeft') || K('ControlRight'))) return; e.preventDefault(); e.returnValue = ''; allUp(); });
    canvas.addEventListener('mousedown', (e) => { if (!I.active || MO.touch && !I.locked && e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
      if (!I.locked) { I.lock(); return; } if (e.button === 0 || (e.button === 2 && e.ctrlKey && mac())) I.fire = I.fireP = true; else if (e.button === 2) { mouseAim = true; tapAim(); } });
    addEventListener('mouseup', (e) => { if (e.button === 0 || e.ctrlKey) I.fire = false; if (e.button === 2) { mouseAim = false; if (e.ctrlKey && mac()) I.fire = false; } });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    // The mouse's thumb buttons go back and forward a page, Control and the wheel zoom the page and two fingers sideways go back on a Mac: not while you play
    for (const type of ['mousedown', 'mouseup', 'auxclick']) addEventListener(type, (e) => { if (I.active && e.button > 2) e.preventDefault(); });
    addEventListener('wheel', (e) => { if (I.active && e.cancelable) e.preventDefault(); }, { passive: false });
    for (const type of ['gesturestart', 'gesturechange']) addEventListener(type, (e) => { if (I.active && !MO.touch) e.preventDefault(); });      // (Safari's own pinch on a Mac)
    // The wheel swaps guns. One swipe on a trackpad glides on for a second or more and is still one swipe, and so is one spin of a wheel: the next one
    // counts after a short quiet, or when it turns round, or when the glide, which only ever dies down, picks up again (an event that comes late holds
    // several, so it does not count as that). Shift turns the wheel sideways on some computers. In Warzone it is once every 350 ms, as it was.
    let wheelAt = -1e9, swapAt = -1e9, way = 0, fresh = true, top = 0, low = 0;
    addEventListener('wheel', (e) => { const t = e.timeStamp, y = e.deltaY || (e.shiftKey ? e.deltaX : 0), d = Math.abs(y), on = I.active && I.locked;
      if (MO.mp) { if (on && Math.abs(e.deltaY) > 20 && t - swapAt > 350) { swapAt = t; I.swapP = true; } return; }
      if (t - wheelAt > 300 || y && Math.sign(y) !== way) fresh = true;
      else if (!fresh) { top = Math.max(top, d); if (d > low * 2 + 20 && t - wheelAt < 40) fresh = true; else if (d < top / 2 && t - swapAt > 200) low = Math.min(low, d); }
      wheelAt = t; if (y) way = Math.sign(y); if (!fresh || d <= 20 || t - swapAt < 600) return;
      fresh = false; top = d; low = Infinity; if (on) { swapAt = t; I.swapP = true; } }, { passive: true });
    addEventListener('mousemove', (e) => { if (I.locked && I.active) { I.lx += e.movementX || 0; I.ly += e.movementY || 0; } });
    // The mouse was let go. If the player did it (Esc), that is a pause. If the game did it (the death screen, a menu), it is
    // not: the browser reports it a moment later, and on a slow machine that moment can be after you are back in play
    // (Retry), which used to pause the game by itself. Back in play and still wanting the mouse: ask for it again.
    document.addEventListener('pointerlockchange', () => { const was = I.locked; I.locked = document.pointerLockElement === canvas;
      if (I.locked) { selfExit = false; if (!want || MO.touch || I.padOn()) I.unlock(); }      // (called off while the browser was still at it)
      else if (selfExit) { selfExit = false; if (I.active) I.lock(); }
      else if (was && I.active) I.pauseP = true; });
    if (MO.canTouch) { touch(); watch(); }
  };
  /* A browser that has just let the mouse go on the player's Esc does not give it back for more than a second. Resume pressed sooner than that left you
     in the fight with a loose mouse, and the first click only caught it. So a refusal is asked again, for 2.5 seconds, while the game still wants it */
  let until = 0, again = 0, want = true; const ask = () => { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
  I.lock = () => { if (MO.touch || I.padOn()) return; want = true; until = performance.now() + 2500; ask(); };
  document.addEventListener('pointerlockerror', () => { clearTimeout(again); if (performance.now() < until) again = setTimeout(() => { if (I.active && !I.locked && !MO.touch && !I.padOn()) ask(); }, 150); });
  let selfExit = false;      // the game itself asked the browser to let the mouse go; the change it reports next is not the player's Esc
  I.unlock = () => { want = false; until = 0; try { if (document.pointerLockElement) { selfExit = true; document.exitPointerLock(); } } catch (e) {} };
  /* called once per frame before the game reads the state */
  let lit = 0, off = -1;
  I.poll = (dt) => {
    /* Aim left on, and then the left thumb pushed as far forward as it takes to run: after a quarter of a second there the sights come down and
       you run (until 25 December 2026 you went on at the aiming walk, a third of the pace, and nothing said why). off: -1 until the stick
       has been out of the running part since Aim came on, so an Aim you press while you run stays on. Not while you fire; not in Warzone */
    if (MO.touch && aimToggle && !MO.mp) { if (!I.sprint) off = 0; else if (I.fire) off = Math.min(off, 0); else if (off >= 0 && (off += dt) > 0.25) { aimToggle = I.aim = false; off = -1; } } else off = -1;
    if (MO.touch) { const l = (aimToggle ? 1 : 0) | (I.crouch ? 2 : 0); if (l !== lit) { lit = l; document.getElementById('t-aim').classList.toggle('held', aimToggle); document.getElementById('t-crouch').classList.toggle('held', I.crouch); } }      // (lit only while it is really on: a retry or a jump turns it off too)
    if (!MO.touch || !stick.on) { I.mx = (K('KeyD') ? 1 : 0) - (K('KeyA') ? 1 : 0); I.my = (K('KeyW') ? 1 : 0) - (K('KeyS') ? 1 : 0); }
    const pad = I.padOn(); if (pad && (pmx || pmy)) { I.mx = pmx; I.my = -pmy; }
    const l = Math.hypot(I.mx, I.my); if (l > 1) { I.mx /= l; I.my /= l; }
    const ks = 520 * dt; I.lx += ((K('ArrowRight') ? 1 : 0) - (K('ArrowLeft') ? 1 : 0)) * ks; I.ly += ((K('ArrowDown') ? 1 : 0) - (K('ArrowUp') ? 1 : 0)) * ks;
    if (!MO.touch || I.locked) {
      const w2 = wRun && K('KeyW'), sp = mac() ? K('ControlLeft') || K('ControlRight') : K('ShiftLeft') || K('ShiftRight'), go = (sp || w2) && I.my > 0.5;
      if (mac()) { I.sprint = sp || w2; I.aim = mouseAim || K('ShiftLeft') || K('ShiftRight'); }
      else { I.sprint = sp || w2; I.aim = mouseAim; if (K('ControlLeft')) { I.crouch = true; I.prone = false; } }
      if (MO.settings.aimTap) { if (pad || (go && !spWas && (w2 || !(MO.weapon.scopeK > 0.5)))) aimOn = false; I.aim = aimOn; } spWas = go;
      I.use = K('KeyE'); I.status = K('Tab') || capsOn;
    }
    if (pad) {
      if (run && I.my < 0.3) run = false;
      I.sprint = I.sprint || run; I.aim = I.aim || pAim; I.use = I.use || pUse; I.status = I.status || pStat; I.lx += plx * 1500 * dt; I.ly += ply * 1000 * dt;      // (a full stick: about half a turn in a second)
    }
  };
  I.endFrame = () => { I.lx = 0; I.ly = 0; I.fireP = false; I.jumpP = false; I.reloadP = false; I.pauseP = false; I.slideP = false; I.meleeP = false; I.nadeP = false; I.inspectP = false; I.mapP = false; I.pingP = false; I.swapP = false; I.slotP = 0; };
  I.reset = () => { I.drop(); I.aim = false; mouseAim = false; I.crouch = false; I.prone = false; I.status = false; aimToggle = false; I.endFrame(); };
  /* everything that is held is let go of: the game takes the buttons away (you die, it pauses) or you leave it, and a phone does not always
     say that the fingers went. Until December 2026 a thumb that was on the stick or on Fire then could stay there: you came back
     walking and firing by yourself, and the left thumb looked round. A finger still down is taken up again when it moves. */
  I.drop = () => { aimOn = false; run = pAim = pUse = pStat = false; I.fire = I.fireP = false; I.use = false; I.steady = false; I.sprint = false; if (MO.canTouch) { letGo(); document.querySelectorAll('#touch .tb.on').forEach((e) => e.classList.remove('on')); } };

  /* A device that can be touched and also has a mouse or a keyboard: whichever is used last is what the game is played with. The buttons go when
     the mouse moves or a key is pressed, and come back at a touch. Not while a finger is down, not for typing a name (a phone's own
     keyboard sends key presses too), and not for the odd pixel a mouse moves by itself. */
  function mode(on) { if (MO.touch === on) return; MO.touch = on; if (!on) letGo(); I.fire = false; I.aim = false; I.steady = false; I.use = false; I.status = false; I.sprint = false; mouseAim = aimOn = false; aimToggle = false; if (on) I.unlock(); MO.emit('touch', on); }
  function watch() { const down = new Set(); let moved = 0, at = 0, last = -1e4;
    const real = (e) => e.isTrusted && e.pointerType === 'mouse' && !down.size && performance.now() - last > 500;
    addEventListener('pointerdown', (e) => { if (e.isTrusted && e.pointerType === 'touch') { down.add(e.pointerId); last = performance.now(); mode(true); } else if (real(e) && MO.touch) { mode(false); if (I.active) I.lock(); } }, true);
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (down.delete(e.pointerId)) last = performance.now(); }, true);
    addEventListener('pointermove', (e) => { if (!MO.touch || !real(e)) return; const t = performance.now(); if (t - at > 400) moved = 0; at = t; moved += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); if (moved >= 8) { moved = 0; mode(false); } }, true);
    addEventListener('keydown', (e) => { if (!MO.touch || !e.isTrusted || down.size || !/^(Key|Digit|Arrow|Space|Enter|Tab|Shift|Control|CapsLock|Escape)/.test(e.code) || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; mode(false); if (I.active && e.code !== 'Escape') I.lock(); }, true); }

  // ---- touch
  const letGo = () => { if (stick.id >= 0) stick.was = stick.id; stick.id = look.id = -1; stick.on = false; I.mx = I.my = 0; document.getElementById('t-stick').classList.remove('on'); };
  const stick = { on: false, id: -1, was: -1, ox: 0, oy: 0 }, look = { id: -1, x: 0, y: 0 };
  function touch() {
    const ui = document.getElementById('touch'), nub = document.getElementById('t-nub'), base = document.getElementById('t-stick');
    const btn = (id, down, up) => { const el = document.getElementById(id); if (!el) return;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); el.classList.add('on'); down(e); });
      const end = (e) => { el.classList.remove('on'); if (up) up(e); }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); };
    // the fire button also looks while you hold it, so you can track a target with the same thumb
    let fx = 0, fy = 0;
    btn('t-fire', (e) => { I.fire = I.fireP = true; fx = e.clientX; fy = e.clientY; }, () => { I.fire = false; });
    document.getElementById('t-fire').addEventListener('pointermove', (e) => { if (I.fire) { I.lx += (e.clientX - fx) * 2.2; I.ly += (e.clientY - fy) * 2.2; fx = e.clientX; fy = e.clientY; } });
    btn('t-aim', () => { aimToggle = !aimToggle; I.aim = aimToggle; });
    btn('t-reload', () => { I.reloadP = true; }); btn('t-jump', () => { I.jumpP = true; });
    btn('t-crouch', () => { if (MO.player.sprintK > 0.5 && Math.hypot(I.mx, I.my) > 0.3) I.slideP = true; else I.crouch = !I.crouch; });      // (as the C key does)
    btn('t-use', () => { I.use = true; }, () => { I.use = false; }); btn('t-steady', () => { I.steady = true; }, () => { I.steady = false; }); btn('t-nade', () => { I.nadeP = true; }); btn('t-hit', () => { I.meleeP = true; }); btn('t-map', () => { I.mapP = true; }); btn('t-swap', () => { I.swapP = true; }); btn('t-pause', () => { I.pauseP = true; });
    const take = (e) => {
      if (e.pointerId === stick.was && stick.id < 0) { stick.id = stick.was; stick.on = true; base.classList.add('on'); }      // (the thumb that was on the stick, never lifted: the stick is still where it was)
      else if (e.clientX < innerWidth * 0.42 && stick.id < 0) { stick.id = e.pointerId; stick.on = true; stick.ox = e.clientX; stick.oy = e.clientY; base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px'; base.classList.add('on'); nub.style.transform = 'translate(-50%,-50%)'; }
      else if (look.id < 0) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
    };
    ui.addEventListener('pointerdown', (e) => { if (!I.active || e.target !== ui) return; e.preventDefault(); stick.was = -1; take(e); ui.setPointerCapture(e.pointerId); });
    ui.addEventListener('pointermove', (e) => { if (!I.active) return;
      if (e.pointerId !== stick.id && e.pointerId !== look.id && e.target === ui && e.pointerType === 'touch') take(e);      // (it was down when I.drop let go of it)
      if (e.pointerId === stick.id) { let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const l = Math.hypot(dx, dy), M = 56; if (l > M) { dx *= M / l; dy *= M / l; }
        nub.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))'; I.mx = dx / M; I.my = -dy / M; I.sprint = l > M * 1.5 && -dy > Math.abs(dx); }
      else if (e.pointerId === look.id) { I.lx += (e.clientX - look.x) * 2.2; I.ly += (e.clientY - look.y) * 2.2; look.x = e.clientX; look.y = e.clientY; }
    });
    const end = (e) => { if (e.pointerId === stick.was) stick.was = -1; if (e.pointerId === stick.id) { stick.id = -1; stick.on = false; I.mx = 0; I.my = 0; I.sprint = false; base.classList.remove('on'); } if (e.pointerId === look.id) look.id = -1; };
    ui.addEventListener('pointerup', end); ui.addEventListener('pointercancel', end);
  }
})();
