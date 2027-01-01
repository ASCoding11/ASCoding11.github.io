/*
 * Starving Trials: the page's main loop. Sets up three.js, reads the keyboard, mouse and touch controls into the local
 * player's input object, steps the simulation at a fixed 60 times a second (so fights play the same at any frame
 * rate), moves the over-the-shoulder camera, and draws.
 *
 * Testing: open with ?test to get window.__HK__ (step the simulation by hand, press keys, read a snapshot);
 * ?bots=N sets how many bots a solo match has; ?seed=N fixes the loot and fog; ?t=N starts N seconds in.
 */
(function () {
  'use strict';
  const HK = window.HK, T = HK.TUNING, W = HK.World, M = HK.Match, UI = HK.UI, clamp = HK.clamp, damp = HK.damp, lerp = HK.lerp;
  const G = HK.Game = { paused: false, manual: false };
  const STEP = 1 / 60;
  let renderer, scene, camera, canvas, acc = 0, last = 0, simMs = 0, frames = 0, lastSim = 0;
  let camYaw = 0, camPitch = -0.12, camDist = 3.1, trauma = 0, shakeT = 0, lookFree = false, pivotY = 1.5, closeK = 0, closeT = 0, endTimer = 0, stepPh = 0, heroK = 0, heroT = 0, viewYaw = 0, seeC = null, seeK = 0;
  const keys = {}, edge = {}, $id = id => document.getElementById(id);
  let mouseL = false, mouseR = false;
  // sprinting: W tapped twice (the second press within WW_GAP ms of the first) and kept held; letting go of W stops it
  const WW_GAP = 320;
  let wDown = -1e9, wRun = false;
  const dir = new THREE.Vector3(), right = new THREE.Vector3(), pivot = new THREE.Vector3(), aim = new THREE.Vector3(), _v = new THREE.Vector3(), _p = new THREE.Vector3(), _ip = new THREE.Vector3();
  let target = null;

  // solo matches run on their own clock (so pausing really pauses); online everyone shares the server's time
  HK.now = () => M.mode === 'online' ? Date.now() + HK.clockOffset : simMs;

  // Graphics 'auto' is Balanced on a computer and Fast on a touch screen. A computer that still can't keep up once
  // autores.js has taken the resolution most of the way down is moved to Fast for good (settings.autoFast, see
  // G.watchFrames); picking Auto again in Settings gives Balanced another go.
  const autoQ = () => HK.phone || HK.settings.autoFast ? 'low' : 'medium';
  function quality() {
    let q = HK.settings.quality;
    if (q === 'auto') q = autoQ();
    // post: HK.Post's picture (anti-aliasing samples, bloom levels); none on Fast, which draws straight to the screen
    return { low: { pr: 0.85, aa: false, shadow: 0, post: null }, medium: { pr: 1, aa: true, shadow: 1024, post: { msaa: 4, bloom: 5 } }, high: { pr: 1.5, aa: true, shadow: 2048, post: { msaa: 4, bloom: 6, ao: true, refl: true } } }[q] || { pr: 1, aa: true, shadow: 1024, post: { msaa: 4, bloom: 5 } };
  }
  G.applyQuality = function () {
    const q = quality(), sun = HK.Sky.sun;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * q.pr > 1.5 ? 1.5 : Math.min(window.devicePixelRatio || 1, 2) * q.pr);
    renderer.shadowMap.enabled = q.shadow > 0;
    HK.Post.set(renderer, q.post);
    W.setReflections(!!(q.post && q.post.refl));      // (mirrors in the ponds: Pretty)
    sun.castShadow = q.shadow > 0; W.shadows = q.shadow > 0;
    if (q.shadow && sun.shadow.mapSize.x !== q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
    let ql = HK.settings.quality;
    if (ql === 'auto') ql = autoQ();
    if (ql !== G.coverQ) { G.coverQ = ql; HK.Cover.build(scene, ql); }
    W.lodNear = ql === 'low' ? 38 : ql === 'high' ? 110 : 80;
    W.treeDetail(ql !== 'low', !!q.post); W.waterDetail(ql !== 'low'); HK.Body.dirtDetail(ql !== 'low'); HK.Body.clothDetail(ql !== 'low'); W.litterDetail(ql === 'low' ? 0 : ql === 'high' ? 2 : 1); W.rockDetail(ql === 'low' ? 1 : 2); W.contactShade(ql !== 'low');
    HK.Body.hiDist = ql === 'low' ? 9 : ql === 'high' ? 26 : 16;
    HK.Items.nearDist = ql === 'low' ? 5 : ql === 'high' ? 18 : 11;
    HK.Fauna.layers = ql === 'low' ? 0 : ql === 'high' ? 9 : 6;
  };
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  // (in steps, each one said on the loading screen: ../loadscreen.js)
  G.init = async function () {
    const LS = window.LoadScreen, step = t => { LS.step(t); return LS.painted(); };
    await step('Growing the forest');
    await HK.Real.load();
    canvas = document.getElementById('gl');
    const q = quality();
    renderer = G.renderer = new THREE.WebGLRenderer({ canvas, antialias: q.aa, powerPreference: 'high-performance' });
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = G.scene = new THREE.Scene();
    camera = G.camera = new THREE.PerspectiveCamera(62, 1, 0.12, 900);
    HK.Sky.init(scene);
    W.init(); W.build(scene);
    await step('Hiding weapons and supplies');
    HK.Items.build(scene); HK.Rig.build(scene); HK.FX.build(scene); HK.FX.buildExtras(scene); HK.Arena.build(scene);
    await step('Waiting for daylight');
    G.applyQuality();
    resize();
    window.addEventListener('resize', resize);
    // whoever comes back to the page (a call, another app) finds a solo match paused, not in the middle of a fight; online it goes on without you
    const away = () => { UI.dropTouch(); if (M.mode !== 'online' && M.phase !== 'menu' && !UI.screen && !G.paused) G.pause(true); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) away(); G.hush(); });
    // a phone may take the graphics from a page in the background, and mostly gives them back: everything here keeps its own copy and is sent up again.
    // Not back some seconds after somebody looks at the page: only a reload helps, and it says so
    let gone = 0;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); away(); let t = 0; clearInterval(gone); gone = setInterval(() => { if (document.hidden || (t += 0.5) < 6) return; clearInterval(gone); $id('glost').hidden = false; }, 500); });
    canvas.addEventListener('webglcontextrestored', () => { clearInterval(gone); $id('glost').hidden = true; G.applyQuality(); });
    $id('glostGo').addEventListener('click', () => location.reload());
    input();
    UI.init();
    UI.show('menu');
    // G.endInfo: [title, line, can watch]; the title and line are worded when shown, so a language switch re-words them
    // (second and third are something to be pleased with, and say so)
    const fellTitle = (p, n) => () => HK.t(p === 2 && n > 3 ? 'Second place!' : p === 3 && n > 3 ? 'Third place!' : 'You fell');
    HK.on('died', (text, place, say) => { endTimer = 2.4; const n = M.chars.length; G.endInfo = [fellTitle(place, n), () => HK.t('{line}. You placed {p} of {n}.', { line: say ? say() : text, p: place, n }), true]; if (place <= 3 && n > 3) HK.Sfx.play('win'); });
    HK.on('matchEnd', (w, mine) => {
      if (mine) { endTimer = 3.5; const n = M.me ? M.me.kills : 0; G.endInfo = [() => HK.t('Last one standing'), () => HK.t('The forest is yours. {n} felled.', { n }), false]; HK.Sfx.play('win'); }
      else if (M.me && !M.me.alive) {
        // (your own place stays on the screen beside who won)
        const wn = w && w.name, p = M.placed ? M.placed.p : 0, n = M.chars.length;
        G.endInfo = [fellTitle(p, n), () => (p ? HK.t('You placed {p} of {n}.', { p, n }) + ' ' : '') + (wn ? HK.t('{name} is the last one standing.', { name: wn }) : HK.t('Nobody walked out.')), true]; if (UI.screen === 'end' || UI.screen === 'pause' || !UI.screen) endTimer = Math.max(endTimer, UI.screen ? 0.5 : 3.5); }
    });
    // Feedback in three sizes, so the whole game stays in proportion: a little shake for small things, shake and a
    // short freeze for a solid hit, more of both for the big moments. Shake is "trauma": hits add to it, it drains away
    // in real time, and the camera moves by its square (light hits barely move it, heavy ones punch).
    HK.on('hurt', (dmg, quiet, cl) => {
      if (quiet) return;
      G.feedback(dmg > 30 ? 'large' : 'medium');
      const me = M.me;
      if (me && cl && cl.ax != null) UI.dmgDir(HK.wrap(Math.atan2(cl.ax - me.pos.x, cl.az - me.pos.z) - camYaw));
    });
    HK.on('hitmark', (out, part) => G.feedback(part === 'head' ? 'large' : 'medium'));
    HK.on('combat', what => G.feedback(what === 'parry' || what === 'parried' ? 'large' : what === 'clash' ? 'medium' : 'small'));
    HK.on('kill', () => G.feedback('large'));
    if (HK.params.has('test')) hooks();
    requestAnimationFrame(frame);
    if (HK.params.has('solo')) G.startSolo('Tester');
  };

  const TIER = { small: [0.16, 0], medium: [0.36, 0.05], large: [0.7, 0.11] };   // [trauma added, seconds of freeze]
  G.feedback = function (tier) {
    const t = TIER[tier] || TIER.small;
    trauma = Math.min(1, trauma + t[0]);
    if (t[1]) M.hitstop(t[1]);
  };

  // ------------------------------------------------------------------ matches
  G.startSolo = function (name) {
    if (joining) { HK.Net.unjoin(); joins++; joining = ''; document.getElementById('menuErr').textContent = ''; }      // (still connecting to a room: never mind that, or it would end this match when it got there)
    M.net = null; M.mode = 'solo'; G.paused = false; G.hush();
    const seed = HK.params.has('seed') ? +HK.params.get('seed') : (Math.random() * 1e9) | 0;
    const n = HK.params.has('bots') ? clamp(+HK.params.get('bots'), 0, 11) : 11;
    const r = HK.rng(seed + 1), names = M.BOT_NAMES.slice().sort(() => r() - 0.5);
    const roster = [{ id: 'me', name: name || 'Contender', color: M.COLORS[0], owned: true, local: true, look: HK.settings.look }];
    for (let i = 0; i < n; i++) roster.push({ id: 'bot' + i, name: names[i], color: M.COLORS[(i + 1) % M.COLORS.length], bot: true, owned: true, skill: HK.botSkill(r()) });
    const skip = HK.params.has('t') ? +HK.params.get('t') : 0;
    M.start({ nw: true, cr: true, seed, roster, t0: HK.now() + (skip ? -skip : T.COUNTDOWN) * 1000, isHost: true, mode: 'solo' });
    G.lastName = name;
    enter();
  };
  function enter() {
    UI.show('');
    const me = M.me;
    if (me) { camYaw = me.yaw; camPitch = -0.2; }
    endTimer = 0; G.endInfo = null; heroK = 0; heroT = 0;
    // the first couple of matches: the essentials, while you wait on your stone
    const show = !HK.params.has('test') || HK.params.has('card'), howto = show && M.phase === 'count';
    // (alone, the controls page waits for a click on its button: the mouse stays free until that page is closed)
    if (!howto || M.mode === 'online') G.relock();
    // the controls first (howto.js), and the tips once they are out of the way
    if (howto) { G.howto(M.mode === 'online' ? 'count' : 'solo', firstTips); return; }
    firstTips();
  }
  function firstTips() {
    const st = HK.settings;
    if ((st.tips || 0) < 2 && !HK.params.has('test')) {
      st.tips = (st.tips || 0) + 1; HK.saveSettings();
      const id = M.id, tips = HK.isTouch
        ? ['Hit swings. Block raises your guard: raise it just as a swing comes in and you parry.', 'Use picks things up and climbs trees. Log is the logbook: check it before you eat anything.', 'Map shows the fog wall. Stay inside it.']
        : ['Click to swing. Hold Shift (or the right button) to raise your guard: raise it just as a swing comes in and you parry.', 'Tap W twice and keep it held to sprint. E picks things up and climbs trees.', 'L is the logbook: check it before you eat anything. M shows the fog wall: stay inside it.'];
      tips.forEach((t, i) => setTimeout(() => { if (M.id === id && M.phase !== 'menu') UI.msg(HK.t(t), '', 4.6); }, 600 + i * 4400));
    }
  }
  G.enter = enter;
  G.again = function () { if (M.mode === 'online' && HK.Net.room) HK.Net.backToLobby(); else G.startSolo(G.lastName); };
  G.toMenu = function () {
    if (HK.Net.room) HK.Net.leave();
    G.howtoOff();
    M.phase = 'menu'; M.chars.length = 0; M.animals.length = 0; M.me = null; M.net = null; M.mode = 'solo'; G.paused = false; G.hush();
    HK.Body.clear(scene);
    HK.Fauna.clear(scene);
    HK.Items.clear(); HK.FX.clear(); HK.Arena.clear(); HK.Combat.arrows.length = 0;
    document.getElementById('sleep').classList.remove('on');
    UI.show('menu');
  };
  let joining = '', joins = 0;      // the room being joined
  G.joinRoom = function (name, code) {
    const err = document.getElementById('menuErr');
    code = String(code || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
    if (!code) { err.textContent = HK.t('Type a room code first (anything you like), then share it.'); return; }
    err.textContent = HK.t('Connecting…'); if (joining === code) return;      // (pressed twice)
    const mine = ++joins; joining = code; const say = s => { if (mine === joins) { joining = ''; err.textContent = s; } };
    HK.Net.join(name, code).then(() => say(''), e => say(e && e.message ? HK.t(e.message) : HK.t('Could not connect.')));
  };
  G.startOnline = function (bots) { HK.Net.hostStart(bots); };
  // no sound while a solo match is paused (online it goes on behind the pause screen) or the page is out of sight
  G.hush = () => HK.Sfx.hold(document.hidden || (G.paused && M.mode !== 'online' && M.phase !== 'menu'));
  G.pause = function (on) {
    G.paused = on; G.hush();
    if (on) { document.getElementById('pauseNote').hidden = M.mode !== 'online'; UI.show('pause'); }
    else { for (const k in edge) edge[k] = false; UI.show(''); G.relock(); }      // (a key pressed on the pause screen is not a move to make afterwards)
  };
  // the match is over for you while the pause screen is up (net.js): nothing to go back to
  G.closePause = function () { G.paused = false; G.hush(); endTimer = 0; G.endInfo = null; };
  G.relock = function () {
    if (HK.isTouch || UI.screen || UI.packOpen || M.phase === 'menu') return;
    try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { lookFree = true; }); } catch (e) { lookFree = true; }
  };

  // ------------------------------------------------------------------ input
  function input() {
    window.addEventListener('keydown', e => {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      const c = e.code;
      if (c === 'Tab') { e.preventDefault(); if (!e.repeat) UI.togglePack(); return; }
      if (c === 'Space' || c.startsWith('Arrow')) e.preventDefault();
      if (e.repeat) return;
      keys[c] = true;
      const me = M.me;
      if (c === 'KeyW') { const now = performance.now(); if (now - wDown < WW_GAP) wRun = true; wDown = now; }
      if (c === 'Space') edge.jump = true;
      else if (c === 'KeyE') edge.use = true;
      else if (c === 'KeyQ') edge.drop = true;
      else if (c === 'KeyG') edge.throwIt = true;
      else if (c === 'KeyR') edge.eat = true;
      else if (c === 'KeyZ') edge.sleep = true;
      else if (c === 'KeyF') edge.heavy = true;
      else if (UI.logOpen && (c === 'ArrowUp' || c === 'ArrowDown')) UI.logScroll(c === 'ArrowUp' ? -120 : 120);
      else if (c === 'KeyL' || c === 'ArrowUp') UI.toggleLog();
      else if (c === 'KeyM') UI.toggleMap();
      else if (c === 'ArrowLeft') UI.logFlip(-1);
      else if (c === 'ArrowRight') UI.logFlip(1);
      else if (/^Digit[1-4]$/.test(c) && me && me.alive) me.select(+c.slice(5) - 1);
      else if (/^Digit[1-9]$/.test(c) && me && !me.alive && M.phase === 'play') UI.watchPick(+c.slice(5) - 1);
      else if (c === 'Escape') { if (UI.packOpen) UI.togglePack(false); else if (!UI.screen && M.phase !== 'menu') G.pause(true); else if (UI.screen === 'pause') G.pause(false); }
      else if (c === 'KeyP' && HK.params.has('test')) G.pause(!G.paused);
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyW') wRun = false; });
    window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseL = mouseR = wRun = false; });
    canvas.addEventListener('mousedown', e => {
      HK.Sfx.unlock();
      if (UI.screen || M.phase === 'menu') return;
      // (after a refusal the game goes on with a loose mouse, and every click asks again: Chrome says no for about a second after Esc)
      if (!HK.isTouch && !document.pointerLockElement) { const loose = lookFree; G.relock(); if (!loose) return; }
      const me = M.me;
      if (e.button === 0) { mouseL = true; edge.attack = true; if (me && !me.alive) cycleSpec(); }
      else if (e.button === 2) mouseR = true;
    });
    window.addEventListener('mouseup', e => { if (e.button === 0) mouseL = false; else if (e.button === 2) mouseR = false; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('mousemove', e => {
      if (!(document.pointerLockElement === canvas || lookFree) || UI.screen || UI.packOpen) return;
      const s = 0.0023 * HK.settings.sens;
      camYaw = HK.wrap(camYaw - e.movementX * s);
      camPitch = clamp(camPitch - e.movementY * s * (HK.settings.invertY ? -1 : 1), -1.25, 1.2);
    });
    canvas.addEventListener('wheel', e => {
      const me = M.me;
      if (UI.logOpen && !UI.screen) UI.logScroll(e.deltaY * (e.deltaMode === 1 ? 30 : 1));      // (the book, while it is open)
      else if (me && me.alive && !UI.screen) me.select((me.sel + (e.deltaY > 0 ? 1 : 3)) % 4);
      e.preventDefault();
    }, { passive: false });
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) lookFree = false;
      // the browser hands the mouse over a moment after it is asked for: if a page with buttons has opened since, give it back
      if (document.pointerLockElement && UI.screen) { document.exitPointerLock(); return; }
      if (!document.pointerLockElement && !HK.isTouch && !lookFree && !UI.screen && !UI.packOpen && M.phase !== 'menu' && M.me && !G.manual) G.pause(true);
    });
    document.addEventListener('pointerlockerror', () => { lookFree = true; });
  }
  G.cycleSpec = cycleSpec;
  function cycleSpec() {
    const alive = UI.standing(M);                                   // in the order of the list shown while watching
    if (!alive.length) return;
    const i = alive.findIndex(c => c.id === M.spec);
    M.spec = alive[(i + 1) % alive.length].id;
  }
  function readInput(me) {
    const inp = me.inp, tc = UI.touch, ui = UI.packOpen || !!UI.screen;
    let mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), mz = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
    if (HK.isTouch) { mx += tc.mx; mz += tc.mz; }
    inp.mx = clamp(mx, -1, 1); inp.mz = clamp(mz, -1, 1);
    // the body faces what the reticle is on, so a thrust or an arrow goes where you aim even though the camera sits
    // over your shoulder (far away this is the same as the camera's direction)
    const ax = aim.x - me.pos.x, az = aim.z - me.pos.z, ad = Math.hypot(ax, az);
    if (ad > 1 && !me.climb) { inp.yaw = Math.atan2(ax, az); inp.pitch = clamp(Math.atan2(aim.y - (me.pos.y + 1.3 - 0.35 * me.crouchK), ad), -1.2, 1.2); }
    else { inp.yaw = camYaw; inp.pitch = camPitch; }
    if ((HK.isTouch || HK.settings.assist) && (tc.atk || tc.blk || mouseL || mouseR || me.act.type === 'attack') && me.item !== 'bow') {
      let best = null, bd = 3.7;
      const scan = l => { for (const o of l) { if (o === me || !o.alive || o.hidden || (o.isAnimal && o.kind === 'deer')) continue; const dx = o.pos.x - me.pos.x, dz = o.pos.z - me.pos.z, d = Math.hypot(dx, dz); if (d < bd && Math.abs(HK.angDiff(Math.atan2(dx, dz), camYaw)) < 1.3) { bd = d; best = o; } } };
      scan(M.chars); scan(M.animals);
      if (best) { const ty = best.isAnimal ? best.J.sh.y : best.J.chest.y; inp.yaw = Math.atan2(best.pos.x - me.pos.x, best.pos.z - me.pos.z); inp.pitch = clamp(Math.atan2(ty - (me.pos.y + 1.3), Math.max(0.6, bd)), -1, 1); }
    }
    // a boar or a wolf right in front stands lower than a level swing: the blow goes down to it, whoever aims it
    if (me.item !== 'bow' && !me.climb && (inp.pitch > -1.1) && (mouseL || tc.atk || edge.attack || edge.heavy || me.act.type === 'attack')) for (const o of M.animals) {
      if (!o.alive || o.hidden || o.kind === 'deer') continue;
      const dx = o.pos.x - me.pos.x, dz = o.pos.z - me.pos.z, d = Math.hypot(dx, dz);
      if (d < 2.3 && Math.abs(HK.angDiff(Math.atan2(dx, dz), inp.yaw)) < 0.9) inp.pitch = Math.min(inp.pitch, clamp(-1.1 + (d - 0.9) * 0.45, -1.1, -0.45) + clamp(o.pos.y - me.pos.y, -0.4, 0.8) * 0.6);
    }
    inp.sprint = (wRun && !!keys.KeyW) || (tc.run && tc.mz > 0.6);
    inp.crouch = !!(keys.KeyC || keys.ControlLeft) || tc.crouch;
    // the guard (a bow: aim) on Shift as well as the right button, so it can be held on a laptop's trackpad
    inp.block = (mouseR || !!(keys.ShiftLeft || keys.ShiftRight) || tc.blk) && !ui;
    inp.attackHeld = (mouseL || tc.atk) && !ui;
    inp.attack = !!(edge.attack || tc.atkEdge) && !ui;
    inp.heavy = !!edge.heavy;
    inp.jump = !!(edge.jump || tc.jump);
    inp.drop = !!(edge.drop || tc.drop); inp.throwIt = !!(edge.throwIt || tc.throwIt); inp.sleep = !!(edge.sleep || tc.sleep); inp.eat = !!(edge.eat || tc.eat);
    if ((edge.use || tc.use) && me.alive) {
      if (me.sleeping) me.wake(); else M.interact(me, target);
    }
    // the match won: held still for the celebration (rig.js's WIN), and facing the way they were while the camera is
    // round in front of them (heroK), or they would turn to where it looks
    if (M.phase === 'end' && M.winner === me.id && me.alive) {
      if (me.winS < 4 && !(me.winT >= HK.Rig.WIN.end)) { inp.mx = inp.mz = 0; inp.sprint = inp.crouch = inp.block = inp.attackHeld = inp.attack = inp.heavy = inp.jump = inp.drop = inp.throwIt = inp.sleep = inp.eat = false; }
      if (heroK > 0.01) { inp.yaw = me.yaw; inp.pitch = 0; }
    }
    me.aimPoint = aim;
    for (const k in edge) edge[k] = false;
    tc.atkEdge = tc.jump = tc.use = tc.eat = tc.sleep = tc.throwIt = tc.drop = false;
  }

  // a step taken standing (a lunge, a turn, catching a shove) is heard like any other
  HK.on('footfall', () => HK.Sfx.play('step'));
  // ------------------------------------------------------------------ the loop
  function sim(dt) {
    simMs += dt * 1000;
    const me = M.me;
    if (me && me.owned) {
      readInput(me);
      // footsteps
      if (me.grounded && !me.climb && me.moveAmt > 0.5 && Math.floor(me.gait / Math.PI - 0.5) !== stepPh) { stepPh = Math.floor(me.gait / Math.PI - 0.5); HK.Sfx.play(W.stepSound(me.pos.x, me.pos.z), null, 0, 0, me.crouch ? 0.5 : 1); }
    }
    M.step(dt);
    HK.FX.step(dt);
    if (M.net) M.net.tick(dt);
  }
  function tick(dt) {
    let scale = 1;
    if (M.stop > 0) { M.stop -= dt; scale = 0.06; }
    const running = M.phase !== 'menu' && !(G.paused && M.mode !== 'online');
    if (running && !G.manual) {
      lastSim = performance.now();
      acc += dt * scale;
      let n = 0;
      // up to 8 steps a frame, so the game keeps real time down to about 8 frames a second before it slows
      while (acc >= STEP && n < 8) { sim(STEP); acc -= STEP; n++; }
      if (n === 8) acc = 0;
    }
    if (G.noDraw) return;
    if (endTimer > 0 && running) { endTimer -= dt; if (endTimer <= 0 && G.endInfo) { G.paused = false; UI.end(G.endInfo[0](), G.endInfo[1](), G.endInfo[2] && M.phase === 'play'); } }
    render(dt, running && !G.manual ? acc / STEP : 1);
  }
  // Online the match doesn't wait for a page that gets no frames (another tab in front, the window covered): the room's
  // own timer (net.js) calls this twice a second, or once a second in the background, and it plays the time that has
  // gone by without drawing it, up to two and a half seconds of it at a go. So you can still be hit, a host's bots still
  // think, and nobody sees you leave.
  G.background = function () {
    const now = performance.now(), gap = now - lastSim;
    if (G.manual || M.mode !== 'online' || M.phase === 'menu' || gap < 700) return;
    lastSim = now; acc = 0; last = now;
    for (let n = Math.min(150, Math.floor(gap / 1000 / STEP)); n > 0 && M.phase !== 'menu'; n--) sim(STEP);
  };
  function frame(now) {
    requestAnimationFrame(frame);
    const ms = now - last, dt = clamp(ms / 1000 || 0, 0, 0.1);
    last = now; frames++;
    if (frames === 2) window.LoadScreen.done();
    if (!G.manual && !HK.params.has('test')) G.watchFrames(ms);
    tick(dt);
  }
  // Watching the frame time for Auto graphics (see autoQ): only on Balanced picked by Auto, only while a match is on
  // screen and nothing covers it. Frames slower than about 40 a second (as a running average) for six seconds, while
  // autores.js already has the resolution at 0.6 or below, mean pixels aren't the problem, so it switches to Fast,
  // says so once, and remembers it in this browser. (Called with made-up frame times by the tests.)
  let qAvg = 16, qSlow = 0;
  G.watchFrames = function (ms) {
    if (HK.settings.quality !== 'auto' || autoQ() !== 'medium') return;
    if (!(ms > 0 && ms < 250) || document.hidden || M.phase === 'menu' || G.paused || UI.screen) return;
    qAvg += (ms - qAvg) * 0.05;
    const res = window.AutoRes ? AutoRes.scale : 0;
    qSlow = qAvg > 25 && res <= 0.61 ? qSlow + ms : Math.max(0, qSlow - ms * 0.5);
    if (qSlow < 6000) return;
    qSlow = 0; qAvg = 16;
    HK.settings.autoFast = true; HK.saveSettings(); G.applyQuality();
    UI.msg(HK.t('The game was running slowly here, so the graphics are now on Fast. You can change that in Settings.'));
    UI.qualNote();
  };

  // ------------------------------------------------------------------ camera
  function subjectOf() {
    const me = M.me;
    if (me && me.alive) return me;
    let s = M.spec != null ? M.byId(M.spec) : null;
    if (!s || !s.alive) { s = M.chars.find(c => c.alive && c.present) || null; M.spec = s ? s.id : null; }
    return s || me;
  }
  function updateCamera(dt, alpha) {
    const s = subjectOf(), tc = UI.touch;
    if (HK.isTouch) {
      const k = 0.0052 * HK.settings.sens;
      camYaw = HK.wrap(camYaw - tc.lx * k); camPitch = clamp(camPitch - tc.ly * k * 0.8 * (HK.settings.invertY ? -1 : 1), -1.25, 1.2);
      tc.lx = tc.ly = 0;
    }
    if (M.phase === 'menu' || !s) {
      const now = performance.now() / 1000, a = now * 0.05;
      // the menu: a slow circle over the arena, or (Your look open) in close on you standing on a start stone
      dressK = M.phase === 'menu' ? damp(dressK, UI.lookOpen ? 1 : 0, 3.4, Math.min(dt, 0.1)) : 0;
      faceK = damp(faceK, UI.lookOpen && UI.lookFace ? 1 : 0, 3, Math.min(dt, 0.1));
      const e = dressK * dressK * (3 - 2 * dressK), fk = faceK * faceK * (3 - 2 * faceK), mix = (a, b) => a + (b - a) * fk;
      if (e < 0.002) {
        camera.position.set(Math.sin(a) * 44, W.CENTER_H + 13, Math.cos(a) * 44);
        camera.lookAt(0, W.CENTER_H + 2.5, 0);
        camera.fov = 58; camera.updateProjectionMatrix();
        return;
      }
      const p = ensurePreview(), fx = Math.sin(p.yaw0), fz = Math.cos(p.yaw0);
      // fit you into the part of the screen the panel leaves free (to its right, or above it on a phone held upright):
      // from the knees up, or from the waist up when that part is small; or (choosing a head, hair or beard: UI.lookFace)
      // the head and shoulders, from nearer eye level
      const sw = window.innerWidth, sh = window.innerHeight, card = document.querySelector('#menu .card').getBoundingClientRect();
      let x0 = 0, y1 = sh;
      if (sw >= sh) x0 = clamp(card.right, 0, sw * 0.62); else y1 = clamp(card.top, sh * 0.3, sh);
      const fw = sw - x0, fh = y1, waist = fh < 420, bh = mix(waist ? 1.1 : 1.62, 0.58), bc = mix(waist ? 1.45 : 1.17, 1.66);
      const ppm = Math.min(0.84 * fh / bh, 0.84 * fw / mix(0.95, 0.62));                // pixels to the metre
      let tn = Math.tan(15 * Math.PI / 180), dist = sh / 2 / (ppm * tn);
      if (dist > 6) { dist = 6; tn = Math.min(Math.tan(25 * Math.PI / 180), sh / 2 / (ppm * dist)); }     // (a wider lens rather than standing off in the trees)
      const fov = Math.atan(tn) * 360 / Math.PI;
      const nx = (x0 + sw) / sw - 1, ny = 1 - y1 / sh;                       // the middle of the free part, -1..1
      const sway = Math.sin(now * 0.37) * 0.05;
      _p.set(p.pos.x + fx * dist + fz * sway, p.pos.y + bc + mix(0.15, 0.05) + Math.sin(now * 0.23) * 0.03, p.pos.z + fz * dist - fx * sway);
      // look past you to one side, so you stand in the middle of the free part (screen right is (fz, 0, -fx))
      const ox = nx * dist * (sw / sh) * tn, oy = ny * dist * tn;
      _v.set(p.pos.x - fz * ox, p.pos.y + bc - oy, p.pos.z + fx * ox);
      // from the circle to there: round the arena rather than straight through it
      const oa = a, ha = Math.atan2(_p.x, _p.z), ang = oa + HK.angDiff(ha, oa) * e, rad = 44 + (Math.hypot(_p.x, _p.z) - 44) * e, hy = W.CENTER_H + 13 + (_p.y - W.CENTER_H - 13) * e;
      camera.position.set(Math.sin(ang) * rad, hy, Math.cos(ang) * rad);
      camera.lookAt(_v.x * e, W.CENTER_H + 2.5 + (_v.y - W.CENTER_H - 2.5) * e, _v.z * e);
      camera.fov = 58 + (fov - 58) * e; camera.updateProjectionMatrix();
      return;
    }
    const me = M.me, mine = s === me;
    const bow = mine && me.item === 'bow' && (me.aiming || me.act.type === 'draw');
    // the match won: the camera swings round in front of the winner for their celebration (rig.js's WIN), from their
    // weapon side, a little lower and closer, looking up at them and slowly moving on round; once they move off it goes
    // back behind them (heroK)
    const hero = M.phase === 'end' && s.alive && s.id === M.winner && !!s.winOk;
    heroK = damp(heroK, hero ? 1 : 0, hero ? 1.8 : 4, dt);
    if (hero) heroT += dt; else if (heroK < 0.01) heroT = 0;
    const hk = heroK * heroK * (3 - 2 * heroK);
    const vy = hk > 0.001 ? HK.wrap(camYaw + HK.angDiff(s.yaw + Math.PI - 0.6 + 0.05 * heroT, camYaw) * hk) : camYaw, vp = camPitch + (0.05 - camPitch) * hk;
    viewYaw = vy;
    const tall = camera.aspect < 0.8;      // (a phone held upright: further back and less to the side, or you stand under the stick and the belt)
    const wantDist = lerp(s.sleeping ? 5.2 : bow ? 1.6 : s.climb ? 3.6 : !s.alive ? 4.2 : (tall ? 4 : 3.3) - 0.7 * s.swimK, 2.7, hk);      // (a swimmer is only a head and arms above the water: closer in)
    const fov = bow ? 46 : s.sprintK > 0.5 ? 67 : 62;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = damp(camera.fov, fov, 8, dt); camera.updateProjectionMatrix(); }
    const cp = Math.cos(vp);
    dir.set(Math.sin(vy) * cp, Math.sin(vp), Math.cos(vy) * cp);
    right.set(-Math.cos(vy), 0, Math.sin(vy));
    const py = lerp(1.8 - 0.42 * s.crouchK - 1.2 * s.lieK + 0.1 * s.swimK + 0.32 * (s.hunkK || 0) - 0.55 * (s.hardDrop || 0), 1.4, hk);      // (hidden in a bush: looking out over the leaves; landing hard, rig.js's LAND, dipping with the hips)
    pivotY = damp(pivotY, py, 10, dt);
    // follow the body where it is drawn: in between the last two simulation steps
    _ip.copy(s.ppos).lerp(s.pos, s.ppos.distanceToSquared(s.pos) < 1 ? alpha : 1);
    pivot.set(_ip.x, _ip.y + pivotY, _ip.z);
    // (going up a step, or on or off a tree, with the body as it is drawn: rig.js's stepUp)
    if (s.drO) pivot.add(s.drP).addScaledVector(s.drO, alpha).addScaledVector(s.drP, -alpha);
    // toe to toe, your own back would hide whoever you are fighting: the camera steps further out to the side while a foe
    // is close in front, and a moment after (closeT), so it doesn't rock in and out as you trade blows
    closeT = mine && s.alive && !bow && !s.sleeping && !s.climb && nearFoe(s, closeT > 0 ? 4 : 3.1) ? 0.9 : Math.max(0, closeT - dt);
    closeK = damp(closeK, closeT > 0 ? 1 : 0, closeT > 0 ? 5 : 2.5, dt);
    // over the right shoulder, pulled in when something is on that side
    const side = (s.sleeping || !s.alive ? 0 : bow ? 0.42 : 0.52 + 0.46 * closeK) * (tall ? 0.62 : 1) * (1 - hk);
    if (side > 0) {
      const ts = W.ray(pivot.x, pivot.y, pivot.z, right.x, 0, right.z, side + 0.3, 0.12, 0.1, true);
      pivot.addScaledVector(right, Math.max(0, Math.min(side, ts - 0.3)));
    }
    let d = W.ray(pivot.x, pivot.y, pivot.z, -dir.x, -dir.y, -dir.z, wantDist, 0.24, 0.1, 2);
    // a tall stone at your back would press the lens against your head: the boom goes through it, and it fades from view
    const see = W.raySee; if (see && (see === seeC || seeK < 0.05)) seeC = see;
    seeK = damp(seeK, see && see === seeC ? 1 : 0, 12, dt); if (seeK < 0.01) { seeK = 0; seeC = null; }
    W.seeThrough(seeC, seeK);
    d = Math.max(0.3, d - 0.1);
    camDist = d < camDist ? d : damp(camDist, d, 5, dt);
    camera.position.copy(pivot).addScaledVector(dir, -camDist);
    W.watch(pivot);      // (no leaves between the lens and whoever it follows)
    // never under water (there is nothing drawn down there): over a pond or a flood the lens stays above the surface
    if (W.waterDepth(camera.position.x, camera.position.z) > 0) camera.position.y = Math.max(camera.position.y, W.levelAt(camera.position.x, camera.position.z) + 0.2);
    // the boom passes through tree trunks, but the lens never sits inside or right against one: it slides round
    const tr = W.nearestTree(camera.position.x, camera.position.z, 0.5);
    if (tr && camera.position.y < tr.y + tr.h * 0.8) {
      const ex = camera.position.x - tr.x, ez = camera.position.z - tr.z, el = Math.hypot(ex, ez) || 1, want = tr.r + 0.5;
      camera.position.x = tr.x + ex / el * want; camera.position.z = tr.z + ez / el * want;
    }
    _v.copy(camera.position).add(dir);
    camera.lookAt(_v);
    // shake: summed sines at unrelated rates (smooth, not a per-frame buzz), scaled by trauma squared; real time, so it
    // keeps draining during a hit freeze instead of sticking off-centre
    if (trauma > 0) {
      trauma = Math.max(0, trauma - 1.5 * dt);
      const k = trauma * trauma * (HK.settings.shake == null ? 1 : HK.settings.shake);
      shakeT += dt * 30;
      camera.position.addScaledVector(right, 0.11 * k * Math.sin(shakeT * 1.7));
      camera.position.y += 0.08 * k * Math.sin(shakeT * 2.3);
      camera.rotation.z += 0.028 * k * Math.sin(shakeT * 1.1);
    }
    if (mine) me.hidden = camDist < 0.65;
    // what the reticle is on: the first solid thing, or a body in the way (used by the bow, throws and name tags)
    _p.copy(camera.position).addScaledVector(dir, camDist + 0.4);
    let t = W.ray(_p.x, _p.y, _p.z, dir.x, dir.y, dir.z, 160, 0, 0.5), hitName = null, hitHead = null;
    for (const c of M.chars) {
      if (c === s || !c.alive || c.hidden) continue;
      _v.subVectors(c.J.chest, _p);
      const along = _v.dot(dir);
      if (along < 0 || along > t) continue;
      const perp = Math.sqrt(Math.max(0, _v.lengthSq() - along * along));
      if (perp < 0.55) { t = along; if (along < (c.concealed ? 3.2 : 42)) { hitName = c.name; hitHead = c.J.head; } }     // no name over someone hidden in a bush
    }
    aim.copy(_p).addScaledVector(dir, t);
    if (hitName) { _v.copy(hitHead); _v.y += 0.35; _v.project(camera); UI.tag(hitName, (_v.x * 0.5 + 0.5) * window.innerWidth, (-_v.y * 0.5 + 0.5) * window.innerHeight); }
    else UI.tag(null);
  }

  // someone (or a beast) that can be seen, within r in front of the camera's way of looking
  function nearFoe(me, r) {
    const near = l => l.some(o => {
      if (o === me || !o.alive || o.hidden || o.concealed || o.kind === 'deer') return false;
      const dx = o.pos.x - me.pos.x, dz = o.pos.z - me.pos.z;
      return dx * dx + dz * dz < r * r && Math.abs(o.pos.y - me.pos.y) < 1.8 && Math.abs(HK.angDiff(Math.atan2(dx, dz), camYaw)) < 1.4;
    });
    return near(M.chars) || near(M.animals);
  }

  // ------------------------------------------------------------------ the menu's Your look: you, on a start stone
  let preview = null, dressK = 0, faceK = 0;
  const NOBODY = [];
  function ensurePreview() {
    if (preview) return preview;
    // You stand on a stone facing out of the ring and a little to one side (so the stone pillar in the middle is not
    // right behind your head), on the stone where that faces a little round from the sun: the light falls across
    // your face.
    const sd = HK.Sky.sunDir, sa = Math.atan2(sd.x, sd.z) + 0.6, TURN = 0.5;
    let best = W.marks[0], bs = -2;
    for (const m of W.marks) { const sc = Math.cos(Math.atan2(m.x, m.z) + TURN - sa); if (sc > bs) { bs = sc; best = m; } }
    const c = new HK.Char('preview', { name: '', color: M.COLORS[0] });
    c.yaw0 = Math.atan2(best.x, best.z) + TURN;          // (and the camera stands in front, that way)
    c.reset(best.x, best.y, best.z, c.yaw0);
    c.key = '';
    return (preview = c);
  }
  function previewChars(dt) {
    if (!preview || dressK < 0.002) return NOBODY;
    const l = HK.settings.look, key = HK.lookStr(l);
    // made again when the look changes, or when the bodies have been cleared away (a match since)
    if (key !== preview.key || (preview.body && HK.Body.list.indexOf(preview.body) < 0)) {
      if (preview.body) HK.Body.drop(preview.body);
      preview.body = null; preview.key = key;
      preview.look = HK.Rig.makeLook(preview.color, l.s, l);
    }
    // (turning to a view the menu asked for, UI.spinTo, the shorter way round, unless you drag it round yourself)
    if (UI.spinTo != null) {
      const s0 = UI.spin || 0, to = UI.spinTo + Math.round((s0 - UI.spinTo) / (2 * Math.PI)) * 2 * Math.PI;
      UI.spin = s0 + (to - s0) * (1 - Math.exp(-4 * Math.min(dt, 0.1)));
      if (Math.abs(to - UI.spin) < 0.003) { UI.spin = to; UI.spinTo = null; }
    }
    preview.yaw = preview.inp.yaw = preview.yaw0 + (UI.spin || 0);
    preview.act.t += dt;
    preview.animate(Math.min(dt, 0.1));
    return [preview];
  }

  function render(dt, alpha) {
    if (alpha == null) alpha = 1;
    updateCamera(dt, alpha);
    if (M.phase === 'menu' || G.freeCam) W.watch(null);
    if (G.freeCam) { const f = G.freeCam; camera.position.set(f[0], f[1], f[2]); camera.lookAt(f[3], f[4], f[5]); camera.fov = f[6] || 40; camera.updateProjectionMatrix(); if (M.me) M.me.hidden = false; }
    const menu = M.phase === 'menu';
    HK.Sky.update(menu ? 45 : Math.max(0, M.time()), camera.position);
    if (!menu && heroK > 0.01) { const w = M.byId(M.winner); if (w) HK.Sky.winner(heroK * heroK * (3 - 2 * heroK), w.pos, camera.position.x - w.pos.x, camera.position.z - w.pos.z); }
    HK.Arena.draw(camera.position, dt);
    HK.FX.fogView(menu ? null : M.zone, camera.position);
    const now = performance.now() / 1000;
    W.stepBushes(dt, now);
    W.update(camera.position, HK.Sky.fogFar, now, camera.quaternion, camera);
    HK.Cover.update(camera.position, now);
    HK.Items.beginDraw();
    HK.Rig.draw(menu ? previewChars(dt) : M.chars, M.animals, camera.position, alpha, dt);
    HK.Items.drawLoose(camera.position, 130);
    HK.Combat.drawArrows();
    HK.Items.endDraw(); HK.Rig.endDraw();
    HK.FX.drawExtras(M.chars, M.animals, camera.position);
    HK.FX.draw(menu ? null : M.zone, performance.now() / 1000);
    HK.Post.render(scene, camera, now);
    const me = M.me;
    if (!menu && me) {
      target = me.alive ? M.target(me, camera.position, dir) : null;
      if (me.alive) UI.prompt(target ? target.text : null, 'E');
      else UI.prompt(M.phase === 'play' ? HK.t(HK.isTouch ? 'Watching {name} · tap for the next' : 'Watching {name} · click for the next', { name: (M.byId(M.spec) || {}).name || '' }) : null, '');
      UI.update(dt, me, viewYaw, camera.position);
    }
    HK.Sfx.listener(camera.position.x, camera.position.y, camera.position.z, viewYaw);
    HK.Sfx.tick(dt, HK.Sky.night, !menu);
    // the music: none on the menu; it tightens over the last half minute before the fog moves and while it does (its own tune for a win)
    const zn = M.zone; HK.Sfx.score(M.phase === 'play' && zn ? (zn.shrinking ? 1 : zn.nextIn > 0 ? clamp(1 - zn.nextIn / 30, 0, 1) : 0) : M.phase === 'count' ? 0 : -1);
  }

  // ------------------------------------------------------------------ test hooks (?test)
  function hooks() {
    window.__HK__ = {
      HK, G,
      manual(on) { G.manual = on; },
      nodraw(on) { G.noDraw = on; },
      aim(x, y, z) { aim.set(x, y, z); },
      step(n) { for (let i = 0; i < (n || 1); i++) sim(STEP); },
      draw() { render(STEP); },
      key(code, down) { keys[code] = down; },
      press(name) { edge[name] = true; },
      mouse(l, r) { mouseL = !!l; mouseR = !!r; if (l) edge.attack = true; },
      look(yaw, pitch) { camYaw = yaw; if (pitch != null) camPitch = pitch; },
      trauma() { return trauma; },
      free(a) { G.freeCam = a || null; },
      cam() { return { yaw: camYaw, pitch: camPitch, dist: camDist, x: camera.position.x, y: camera.position.y, z: camera.position.z }; },
      snapshot() {
        const me = M.me;
        return { phase: M.phase, t: M.time(), alive: M.aliveCount(), items: HK.Items.list.size, animals: M.animals.length,
          me: me && { x: me.pos.x, y: me.pos.y, z: me.pos.z, hp: me.hp, st: me.stamina, hu: me.hunger, re: me.rest, act: me.act.type, item: me.item, alive: me.alive, belt: me.belt.map(s => s && s.type), arrows: me.arrowsN },
          chars: M.chars.map(c => ({ id: c.id, n: c.name, hp: Math.round(c.hp), alive: c.alive, item: c.item, x: Math.round(c.pos.x), z: Math.round(c.pos.z), act: c.act.type, st: c.ai ? c.ai.state : '' })) };
      },
      info() { return HK.Post.on ? HK.Post.stats : renderer.info.render; }
    };
  }

  window.addEventListener('DOMContentLoaded', () => {
    // let the "Growing the forest" line paint before the land is built
    setTimeout(async () => { try { await G.init(); } catch (e) { console.error(e); window.LoadScreen.fail(/WebGL/i.test(e.message) ? HK.t('This browser has 3D graphics switched off, so the game can\'t draw. Try another browser or device.') : HK.t('Something went wrong starting the game: {e}', { e: e.message })); } }, 30);
  });
})();
