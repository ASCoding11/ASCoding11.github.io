/* Slickwater: the HUD, the menus and the touch controls. Plain DOM over the 3D view, styled in hud.css.
   SW.hud = { toast(text, secs), prompt(textOrNull), banner(title, sub), say(who, line), hint(textOrNull), toggleMap(),
              mapOpen(), covered(), screen() }
     hint(text)   a tip in the bottom centre, until hint(null) (hints.js decides which and when)
     openSub(name)  pause and show a screen that goes straight back to the game when closed ('garage', 'jobs')
     covered()    true while the "turn your phone" card hides the view; main.js pauses then

   Reads, always defensively (any of these may be missing):
     SW.player   { pos, yaw, camYaw, mode 'foot'|'car', vehicle, health, cash }
     SW.heat     { level, state 'pursuit'|'search', zone {x,z,r}, timer (s left to lose them), bust (0..1), units }
     SW.mission  { active {title}, objective {text,x,z,r}, clock {left}, gauge {label,v,bad}, list }   SW.city (the minimap is drawn from it)
   Listens: state, game:start, respawn, heat:change, heat:lost, heat:spotted, mission:start, mission:objective,
     mission:done, mission:fail, cash, veh:crash.
   DOM is written only when a value changes (txt/show/cls cache the last value on the node). The minimap is
   redrawn at most 10 times a second from a city image drawn once at init. Colours come from SW.PAL through CSS
   variables made here. Words go through SW.T. */
(function () {
  'use strict';
  const SW = window.SW, PAL = SW.PAL, TAU = Math.PI * 2;
  const T = (s, v) => SW.T(s, v);
  const mq = (q) => (window.matchMedia ? window.matchMedia(q) : { matches: false });
  const RM = mq('(prefers-reduced-motion: reduce)');
  const calm = () => RM.matches || !!SW.settings.reduceMotion;

  // ---- tiny DOM helpers: each write is skipped when the value did not change
  function el(tag, c, parent, text) { const e = document.createElement(tag); if (c) e.className = c; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
  function txt(e, v) { v = String(v); if (e.__t !== v) { e.__t = v; e.textContent = v; } }
  function show(e, on) { on = !!on; if (e.__on !== on) { e.__on = on; e.hidden = !on; } }
  function cls(e, c, on) { on = !!on; const k = '__c' + c; if (e[k] !== on) { e[k] = on; e.classList.toggle(c, on); } }
  function sty(e, p, v) { const k = '__s' + p; if (e[k] !== v) { e[k] = v; e.style[p] = v; } }
  const fmtCash = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const fmtDist = (m) => (m < 1000 ? Math.round(m / 5) * 5 + ' m' : (m / 1000).toFixed(1) + ' km');
  const fmtTime = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);

  // ---- colours: CSS variables from SW.PAL, and mixes for the map
  const rgbOf = (hex) => { const h = hex.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
  const mix = (a, b, t) => { const x = rgbOf(PAL[a] || a), y = rgbOf(PAL[b] || b); return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',') + ')'; };
  const rgba = (k, a) => 'rgba(' + rgbOf(PAL[k]).join(',') + ',' + a + ')';
  function cssVars() {
    const s = document.documentElement.style;
    for (const k in PAL) { const v = PAL[k]; s.setProperty('--sw-' + k, v); if (v[0] === '#') s.setProperty('--sw-' + k + '-rgb', rgbOf(v).join(',')); }
  }

  // ---- icons (inline SVG, drawn here; currentColor)
  const ST = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="miter" stroke-linecap="square"';
  const IC = {
    pin: '<path fill="currentColor" d="M12 2l8 10-8 10-8-10z"/><path fill="var(--sw-ink)" d="M12 8l3.2 4L12 16l-3.2-4z"/>',
    map: '<path ' + ST + ' d="M3 6l6-2.5 6 2.5 6-2.5v15L15 21l-6-2.5L3 21z M9 3.5v15 M15 6v15"/>',
    pause: '<path fill="currentColor" d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/>',
    run: '<path ' + ST + ' d="M4 5l6 7-6 7M12 5l6 7-6 7"/>',
    door: '<path ' + ST + ' d="M4 20V10l5-6h11v16z M4 13h16 M15 16h2"/>',
    gas: '<path ' + ST + ' d="M5 13l7-7 7 7 M5 19l7-7 7 7"/>',
    brake: '<path ' + ST + ' d="M5 5l7 7 7-7 M5 11l7 7 7-7"/>',
    hand: '<path ' + ST + ' d="M7 21V4h6.5a4.5 4.5 0 010 9H7"/>',
    horn: '<path ' + ST + ' d="M4 9.5h4l8-5v15l-8-5H4z M19 9a4.5 4.5 0 010 6"/>',
    exit: '<path ' + ST + ' d="M10 4H4v16h6 M9 12h11 M16 8l4 4-4 4"/>',
    car: '<path fill="currentColor" d="M3 12l3-6h12l3 6v6h-3v2h-3v-2H9v2H6v-2H3zM7.5 8l-1.8 4h12.6l-1.8-4z"/>',
    walk: '<path fill="currentColor" d="M12 2h3v3h-3zM10 7h5l3 5-2.5 1.2L14 10.6V14l3 8h-3.2L11 15l-2 7H6l3-9V10l-2.5 3.5L4 12z"/>',
    cross: '<path fill="currentColor" d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    compass: '<path fill="currentColor" d="M12 2l3 10h-6z"/><path ' + ST + ' d="M9 12l3 10 3-10"/>',
    phone: '<path ' + ST + ' d="M7 2h10v20H7z M11 18h2"/>',
    turn: '<path ' + ST + ' d="M20 12a8 8 0 01-14 5.3 M4 12A8 8 0 0118 6.7 M18 2v5h-5 M6 22v-5h5"/>'
  };
  const icon = (n, c) => '<svg class="ic ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + IC[n] + '</svg>';

  // ---- state
  const H = SW.hud = {};
  let built = false, hudRoot, scrRoot, tRoot, clock = 0, pendingPrompt = null;
  const D = {};                                   // HUD nodes
  const S = {};                                   // screens
  const timers = { banner: 0, dist: 0, subs: 0, result: 0, gold: 0, health: 0, cashPop: 0 };
  const toasts = [];                              // { node, t, out }
  const subsQ = [];                               // [who, line]
  let lastDistrict = null, lastHealth = null, cashShown = 0, cashTarget = 0, lastFlash = -9, lastSpotToast = -9;
  let mapOpen = false, subResume = false, slotTab = 'paint', armedItem = '', sub = null, base = null, resultOn = false, resultAt = 0;

  // ---- API
  H.toast = (text, secs) => {
    if (!built) return;
    const n = el('div', 'sw-toast plate', D.toasts, T(String(text)));
    toasts.push({ node: n, t: secs || 2.6, out: 0 });
    while (toasts.length > 3) { const o = toasts.shift(); o.node.remove(); }
  };
  H.prompt = (text) => {
    pendingPrompt = text == null ? null : String(text);
    if (!built) return;
    if (pendingPrompt === null) show(D.prompt, false); else { txt(D.promptT, T(pendingPrompt)); show(D.prompt, true); }
  };
  H.banner = (title, subText, secs) => {
    if (!built || resultOn) return;                // the result card already says it
    txt(D.bannerT, T(String(title || ''))); txt(D.bannerS, subText ? T(String(subText)) : ''); show(D.bannerS, !!subText);
    show(D.banner, true); timers.banner = secs || 3.4; restartAnim(D.banner);
  };
  H.say = (who, line) => { if (!built || !line) return; subsQ.push([who ? T(String(who)) : '', T(String(line))]); if (!timers.subs) nextSub(); };
  H.hush = () => { subsQ.length = 0; if (built && timers.subs) { timers.subs = 0; show(D.subs, false); } };      // a job given up or begun: nothing left over from the last one is said
  H.hint = (text) => { if (!built) return; if (text == null) { show(D.hint, false); return; } txt(D.hintT, T(String(text))); show(D.hint, true); restartAnim(D.hint); };
  H.toggleMap = () => setMap(!mapOpen);
  H.mapOpen = () => mapOpen;
  H.talking = () => timers.subs > 0;
  const PORTRAIT = mq('(orientation: portrait) and (max-width: 760px)');      // the same rule as .sw-rotate in hud.css
  H.covered = () => !!SW.touch && PORTRAIT.matches;
  H.openSub = (name) => { if (!built || !S[name] || SW.state !== 'play') return false; SW.game.pause(); sub = name; subResume = true; renderScreens(); return true; };
  H.screen = () => (sub || base || (resultOn ? 'result' : null));

  function restartAnim(n) { if (calm() || !n.animate) return; n.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
  function nextSub() {
    const s = subsQ.shift();
    if (!s) { timers.subs = 0; show(D.subs, false); return; }
    txt(D.subsWho, s[0]); show(D.subsWho, !!s[0]); txt(D.subsLine, s[1]); show(D.subs, true);
    timers.subs = SW.clamp(1.4 + s[1].length * 0.055, 2.2, 7.5); restartAnim(D.subs);
  }

  // =========================================================================================== HUD
  function buildHud() {
    hudRoot = el('div', 'sw-hud', document.getElementById('hud'));
    const tl = el('div', 'hc hc-tl', hudRoot), tc = el('div', 'hc hc-tc', hudRoot), tr = el('div', 'hc hc-tr', hudRoot);
    const bl = el('div', 'hc hc-bl', hudRoot), bc = el('div', 'hc hc-bc', hudRoot), br = el('div', 'hc hc-br', hudRoot);

    // objective (top left)
    D.obj = el('div', 'sw-obj plate tab', tl); D.obj.setAttribute('data-box', 'objective');
    D.obj.innerHTML = '<div class="obj-head">' + icon('pin', 'ic-acc') + '<span class="obj-title lbl"></span><span class="obj-clock num"></span><span class="obj-dist num"></span></div><div class="obj-text"></div><div class="obj-gauge"><span class="og-l"></span><span class="og-bar"><i></i></span></div>';
    D.objClock = D.obj.querySelector('.obj-clock'); show(D.objClock, false);
    D.objTitle = D.obj.querySelector('.obj-title'); D.objDist = D.obj.querySelector('.obj-dist'); D.objText = D.obj.querySelector('.obj-text');
    D.gauge = D.obj.querySelector('.obj-gauge'); D.gaugeL = D.gauge.querySelector('.og-l'); D.gaugeI = D.gauge.querySelector('i'); show(D.gauge, false);
    show(D.obj, false);

    // minimap (bottom left; top left under the objective on touch screens)
    D.mini = el('div', 'sw-mini plate', SW.touch ? tl : bl); D.mini.setAttribute('data-box', 'minimap');
    D.miniC = el('canvas', 'mini-c', D.mini); D.miniCtx = D.miniC.getContext('2d');
    D.miniDist = el('div', 'mini-dist', D.mini); show(D.miniDist, false);

    // heat (top right)
    D.heat = el('div', 'sw-heat plate', tr); D.heat.setAttribute('data-box', 'heat'); D.heat.setAttribute('role', 'status');
    let chev = '';
    const built = SW.TUNING.heat.built;                    // one flag for each level there is, no empty ones for levels that are not built
    for (let i = 0; i < built; i++) { const x = i * 27; chev += '<polygon class="chev" points="' + [x, 2, x + 15, 2, x + 27, 16, x + 15, 30, x, 30, x + 12, 16].join(',') + '"/>'; }
    D.heat.innerHTML = '<div class="heat-row"><span class="heat-lbl">' + T('HEAT') + '</span><svg class="heat-flags" style="width:' + Math.round((built * 27 + 2) * 1.0625) + 'px" viewBox="-2 0 ' + (built * 27 + 2) + ' 32" aria-hidden="true">' + chev + '</svg></div>' +
      '<div class="heat-foot"><span class="heat-state"></span><span class="heat-bar"><i></i></span></div>';
    D.chevs = Array.prototype.slice.call(D.heat.querySelectorAll('.chev'));
    D.heatState = D.heat.querySelector('.heat-state'); D.heatBar = D.heat.querySelector('.heat-bar'); D.heatBarI = D.heatBar.firstChild;
    show(D.heat, false);

    // status (bottom right; top right under the heat meter on touch screens)
    D.status = el('div', 'sw-status', SW.touch ? tr : br);
    D.speed = el('div', 'sw-speed plate tab tab-teal', D.status); D.speed.setAttribute('data-box', 'speed');
    D.speed.innerHTML = '<div class="spd-row"><span class="spd-n num"></span><span class="spd-u">' + T('km/h') + '</span></div><div class="spd-type">' + icon('car', 'ic-teal') + '<span></span></div><div class="spd-cond" role="img" aria-label="' + T('Condition of the car') + '"><i></i></div>';
    D.speedCond = D.speed.querySelector('.spd-cond'); D.speedCondI = D.speedCond.firstChild;
    D.speedN = D.speed.querySelector('.spd-n'); D.speedType = D.speed.querySelector('.spd-type span');
    show(D.speed, false);
    D.health = el('div', 'sw-health plate', D.status); D.health.setAttribute('data-box', 'health');
    D.health.innerHTML = icon('cross', 'ic-ok') + '<span class="hp-segs">' + '<i></i>'.repeat(10) + '</span>';
    D.hpSegs = Array.prototype.slice.call(D.health.querySelectorAll('.hp-segs i'));
    D.health.setAttribute('aria-label', T('Health')); show(D.health, false);
    D.cashRow = el('div', 'sw-cash plate', SW.touch ? tl : D.status); D.cashRow.setAttribute('data-box', 'cash');
    D.cashRow.innerHTML = '<span class="cash-n num"></span><span class="cash-pop num"></span><span class="cash-sep"></span>' + icon('compass', 'ic-teal') + '<span class="dist-n"></span>';
    D.cashN = D.cashRow.querySelector('.cash-n'); D.cashPop = D.cashRow.querySelector('.cash-pop'); D.distN = D.cashRow.querySelector('.dist-n');
    show(D.cashPop, false);

    // top centre: banner, district tag, toasts
    D.banner = el('div', 'sw-banner', tc); D.banner.setAttribute('data-box', 'banner');
    D.bannerT = el('div', 'bn-t', D.banner); D.bannerS = el('div', 'bn-s', D.banner); show(D.banner, false);
    D.dist = el('div', 'sw-district plate', tc); D.dist.setAttribute('data-box', 'district');
    D.dist.innerHTML = '<span class="lbl">' + T('Now entering') + '</span><span class="dn"></span>'; D.distT = D.dist.querySelector('.dn'); show(D.dist, false);
    D.toasts = el('div', 'sw-toasts', tc); D.toasts.setAttribute('aria-live', 'polite');

    // bottom centre: tip, caught bar, prompt, subtitles
    D.hint = el('div', 'sw-hint plate', bc); D.hint.setAttribute('data-box', 'hint'); D.hint.setAttribute('role', 'status'); D.hint.innerHTML = '<span class="hint-k">' + T('Tip') + '</span><span class="hint-t"></span>'; D.hintT = D.hint.lastChild; show(D.hint, false);
    D.caught = el('div', 'sw-caught plate', bc); D.caught.setAttribute('data-box', 'caught');
    D.caught.innerHTML = '<span class="ct-l">' + T('CAUGHT') + '</span><span class="ct-bar"><i></i></span>';
    D.caughtL = D.caught.firstChild; D.caughtI = D.caught.querySelector('i'); show(D.caught, false);
    D.prompt = el('div', 'sw-prompt plate', bc); D.prompt.setAttribute('data-box', 'prompt'); D.promptT = el('span', '', D.prompt); show(D.prompt, false);
    D.subs = el('div', 'sw-subs plate', bc); D.subs.setAttribute('data-box', 'subs'); D.subs.setAttribute('aria-live', 'polite');
    D.subsWho = el('span', 'sub-who', D.subs); D.subsLine = el('span', 'sub-line', D.subs); show(D.subs, false);

    // feedback layers
    D.vig = el('div', 'sw-vig', hudRoot); D.flash = el('div', 'sw-flash', hudRoot);
    if (pendingPrompt !== null) H.prompt(pendingPrompt);
  }

  // =========================================================================================== screens
  const btn = (act, label, primary) => '<button type="button" class="btn' + (primary ? ' primary' : '') + '" data-act="' + act + '"><span class="face">' + T(label) + '</span></button>';
  const home = '<a class="btn" href="/e63334287a3deaa3/"><span class="face">' + T('Back Room') + '</span></a>';
  const kc = (k, wide) => '<kbd class="key' + (wide ? ' wide' : '') + '">' + k + '</kbd>';
  function buildScreens() {
    scrRoot = el('div', 'sw-screens', document.getElementById('screens'));
    const mk = (name, html, extra) => { const s = el('section', 'scr scr-' + name + (extra ? ' ' + extra : ''), scrRoot); s.innerHTML = html; s.hidden = true; s.setAttribute('data-s', name); S[name] = s; return s; };

    mk('title', '<div class="title-band"><div class="title-in">' +
      (window.SW_PREVIEW ? '<span class="tag">' + T('Preview build') + '</span>' : '') +
      '<h1 class="wordmark"><span class="wm-a">' + T('Grand') + ' </span><span class="wm-b">' + T('Burglary') + '</span></h1>' +
      '<div class="wake" aria-hidden="true"><i></i><i></i><i></i></div>' +
      '<p class="pitch">' + T('A sunlit harbor town, a ring of borrowed keys, and a Harbor Patrol that never takes the afternoon off.') + '</p><p class="left-note" hidden></p>' +
      '<div class="menu">' + btn('play', 'Play', true) + btn('jobs', 'Jobs') + btn('howto', 'How to play') + btn('settings', 'Settings') + home + '</div>' +
      '</div></div>');

    const touchHow = '<div class="how-touch">' +
      '<svg class="touch-pic" viewBox="0 0 320 160" aria-hidden="true">' +
      '<path class="tp-phone" d="M14 6h292l8 8v132l-8 8H14l-8-8V14z"/>' +
      '<path class="tp-zone" d="M18 60h120v86H18z"/><circle class="tp-stick" cx="70" cy="112" r="26"/><circle class="tp-knob" cx="78" cy="104" r="10"/>' +
      '<path class="tp-zone2" d="M150 18h150v74H150z"/><path class="tp-arrow" d="M200 55h52 M244 47l8 8-8 8 M208 47l-8 8 8 8"/>' +
      '<path class="tp-btn" d="M236 104h28v28h-28z M270 98h32v34h-32z"/><path class="tp-btn2" d="M262 18h18v18h-18z M284 18h18v18h-18z"/>' +
      '</svg><ul class="legend">' +
      '<li><b>' + T('Left thumb') + '</b> ' + T('Drag anywhere on the left to walk or steer.') + '</li>' +
      '<li><b>' + T('Right thumb') + '</b> ' + T('Drag on the right half to look around.') + '</li>' +
      '<li><b>' + T('Buttons') + '</b> ' + T('Run and Drive on foot; Gas, Brake, Handbrake, Horn and Exit in a car.') + '</li>' +
      '<li><b>' + T('Top') + '</b> ' + T('Map and Pause.') + '</li></ul></div>';
    const keysHow = '<div class="how-keys">' +
      '<div class="krow"><span class="kset">' + kc('W') + kc('A') + kc('S') + kc('D') + '</span><span>' + T('Walk, or drive and steer') + '</span></div>' +
      '<div class="krow"><span class="kset">' + kc(T('Mouse'), true) + '</span><span>' + T('Look around (click the view first)') + '</span></div>' +
      '<div class="krow"><span class="kset">' + kc(T('Shift'), true) + '</span><span>' + T('Run') + '</span></div>' +
      '<div class="krow"><span class="kset">' + kc('E') + '</span><span>' + T('Get in or out of a car') + '</span></div>' +
      '<div class="krow"><span class="kset">' + kc(T('Space'), true) + '</span><span>' + T('Handbrake') + '</span></div>' +
      '<div class="krow"><span class="kset">' + kc('H') + kc('C') + kc('R') + '</span><span>' + T('Horn, camera, radio') + '</span></div>' +
      '<div class="krow"><span class="kset">' + kc('M') + kc(T('Esc'), true) + '</span><span>' + T('City map, pause') + '</span></div></div>';
    mk('howto', '<div class="panel wide"><h2>' + T('How to play') + '</h2><div class="how-grid">' + (SW.touch ? touchHow : keysHow) +
      '<ul class="basics">' +
      '<li>' + T('Walk up to any car and get in. Parked ones are quieter to take.') + '</li>' +
      '<li>' + T('Coral diamonds on the map start jobs. Finish them for cash.') + '</li>' +
      '<li>' + T("Spend it in the teal bay at Odell's Garage: resprays, wheels, horns and cars. The first car is free.") + '</li>' +
      '<li>' + T('If someone sees you break the rules and calls it in, your HEAT goes up and the Harbor Patrol comes looking.') + '</li>' +
      '<li>' + T('To lose them, get out of the red ring and stay out of sight until the HEAT meter empties.') + '</li>' +
      '</ul></div><div class="menu row">' + btn('back', 'Back', true) + '</div></div>', 'sub');

    const seg = (k, opts) => '<div class="seg" role="radiogroup" data-set="' + k + '">' + opts.map((o) => '<button type="button" role="radio" class="seg-b" data-v="' + o[0] + '"><span class="face">' + T(o[1]) + '</span></button>').join('') + '</div>';
    mk('settings', '<div class="panel"><h2>' + T('Settings') + '</h2><div class="set-list">' +
      '<div class="set-row"><span class="set-l">' + T('Graphics quality') + '</span>' + seg('quality', [['auto', 'Auto'], ['low', 'Low'], ['high', 'High']]) + '</div>' +
      '<p class="set-note" hidden>' + T('Quality changes apply when you reload the page.') + '</p>' +
      (window.BackRoomLang ? '<div class="set-row"><span class="set-l">' + T('Language') + '</span><div class="seg" role="radiogroup" data-set="lang"><button type="button" role="radio" class="seg-b" data-v="en"><span class="face">English</span></button><button type="button" role="radio" class="seg-b" data-v="es"><span class="face">Español</span></button></div></div>' +
      '<p class="set-note lang-note" hidden>' + T('The new language applies when you reload the page.') + '</p>' : '') +
      '<label class="set-row"><span class="set-l">' + T('Look sensitivity') + '</span><span class="set-c"><input type="range" min="0.3" max="2.5" step="0.1" data-set="sens"><output class="num"></output></span></label>' +
      '<label class="set-row"><span class="set-l">' + T('Volume') + '</span><span class="set-c"><input type="range" min="0" max="1" step="0.05" data-set="vol"><output class="num"></output></span></label>' +
      '<label class="set-row"><span class="set-l">' + T('Music') + '</span><span class="set-c"><input type="range" min="0" max="1" step="0.05" data-set="music"><output class="num"></output></span></label>' +
      '<div class="set-row"><span class="set-l">' + T('Radio') + '</span>' + seg('radio', [['brine', 'Brine'], ['bilge', 'Bilge'], ['ferry', 'Ferry'], ['off', 'Off']]) + '</div>' +
      '<div class="set-row"><span class="set-l">' + T('Invert look up and down') + '</span><button type="button" class="tog" data-set="invertY" aria-pressed="false"><span class="face"></span></button></div>' +
      '<div class="set-row"><span class="set-l">' + T('Camera further back') + '</span><button type="button" class="tog" data-set="farCam" aria-pressed="false"><span class="face"></span></button></div>' +
      '<div class="set-row"><span class="set-l">' + T('Reduce motion and flashes') + '</span><button type="button" class="tog" data-set="reduceMotion" aria-pressed="false"><span class="face"></span></button></div>' +
      '</div><div class="menu row">' + btn('back', 'Done', true) + '</div></div>', 'sub');

    mk('pause', '<div class="panel"><h2>' + T('Paused') + '</h2><div class="menu">' + btn('resume', 'Resume', true) + btn('jobs', 'Jobs') + btn('giveup', 'Give up this job') + btn('howto', 'How to play') + btn('settings', 'Settings') + btn('quit', 'Quit to title') + home + '</div></div>');
    mk('jobs', '<div class="panel wide"><h2>' + T('Jobs') + '</h2><div class="jobs-list"></div><div class="menu row">' + btn('back', 'Back', true) + '</div></div>', 'sub');
    mk('garage', '<div class="panel wide"><div class="gar-head"><h2>' + T("Odell's Garage") + '</h2><span class="gar-cash num"></span></div><div class="seg gar-tabs" role="tablist"></div><div class="gar-list"></div><p class="gar-note"></p><div class="menu row">' + btn('back', 'Drive off', true) + '</div></div>', 'sub');
    mk('caught', '<div class="panel alert"><span class="kicker">' + T('Run to ground') + '</span><h2>' + T('Caught by the Harbor Patrol') + '</h2>' +
      '<p>' + T('They write you a fine, take it out of your cash and let you go from the Patrol Depot with a warning.') + '</p><p class="lost-note"></p>' +
      '<div class="menu row">' + btn('again', 'Try again', true) + btn('respawn', 'Continue', true) + '</div></div>');
    mk('down', '<div class="panel alert"><span class="kicker">' + T('Out cold') + '</span><h2>' + T('Knocked out') + '</h2>' +
      '<p>' + T('You come round on a bench by the pier with a sore head and a fuzzy memory of the last few minutes.') + '</p><p class="lost-note"></p>' +
      '<div class="menu row">' + btn('again', 'Try again', true) + btn('respawn', 'Continue', true) + '</div></div>');

    // mission result card: not a game state; shows over play, closes itself
    S.result = el('section', 'scr-result', scrRoot); S.result.hidden = true; S.result.setAttribute('data-box', 'result');
    S.result.innerHTML = '<div class="panel card" data-act="closeresult"><span class="kicker"></span><h2></h2><p class="res-d"></p><p class="res-t"></p><p class="res-m"></p></div>';      // a tap or any key closes it

    // the big map
    S.map = el('section', 'sw-bigmap', scrRoot); S.map.hidden = true;
    S.map.innerHTML = '<div class="panel map-panel"><div class="map-head"><h2>' + T('Slickwater') + '</h2><span class="map-hint">' + (SW.touch ? T('Tap to close') : T('M or Esc to close')) + '</span></div><canvas class="big-c"></canvas>' +
      '<div class="map-key"><span><i class="k-you"></i>' + T('You') + '</span><span><i class="k-obj"></i>' + T('Objective') + '</span><span><i class="k-job"></i>' + T('Job') + '</span><span><i class="k-place"></i>' + T('Place') + '</span><span><i class="k-bay"></i>' + T('Your garage') + '</span><span><i class="k-heat"></i>' + T('Patrol search') + '</span></div></div>';
    S.bigC = S.map.querySelector('canvas');
    let down = false;      // the finger that opened the map (a touch button acts as it goes down) lifts over it: only a tap that began on the map closes it
    S.map.addEventListener('pointerdown', () => { down = true; }); S.map.addEventListener('click', () => { if (down) setMap(false); down = false; });

    // rotate card (portrait phones)
    S.rotate = el('section', 'sw-rotate', scrRoot);
    S.rotate.innerHTML = '<div class="rot-in">' + icon('phone', 'rot-ph') + icon('turn', 'rot-turn') + '<h2>' + T('Turn your phone sideways') + '</h2><p>' + T('Grand Burglary plays in landscape.') + '</p><div class="menu row">' + home + '</div></div>';

    scrRoot.addEventListener('click', onScreenClick);
    scrRoot.addEventListener('input', onSetting);
    syncSettings();
  }

  function onScreenClick(e) {
    const b = e.target.closest('[data-act], [data-job], .seg-b, .tog'); if (!b) return;
    if (b.hasAttribute('data-slot')) { slotTab = b.getAttribute('data-slot'); armedItem = ''; drawGarage(); return; }
    if (b.hasAttribute('data-item')) { pickItem(b.getAttribute('data-item') | 0); return; }
    if (b.hasAttribute('data-job')) { playJob(b.getAttribute('data-job'), b.hasAttribute('data-hot')); return; }
    const a = b.getAttribute('data-act'), G = SW.game;
    if (a === 'play') { G.start(); }
    else if (a === 'giveup') { G.resume(); if (SW.mission && SW.mission.abandon) SW.mission.abandon(); }
    else if (a === 'howto' || a === 'settings' || a === 'jobs') { sub = a; renderScreens(); }
    else if (a === 'back') { closeSub(); }
    else if (a === 'resume') { G.resume(); }
    else if (a === 'quit') { G.quit(); }
    else if (a === 'respawn') { G.respawn(); }
    else if (a === 'again') { const o = SW.mission.lost; G.respawn(); SW.mission.retry(o); }                 // the fine is still paid
    else if (a === 'left') { const o = SW.save.left; G.start(); SW.mission.retry(o); }
    else if (a === 'closeresult') { closeResult(); }
    else if (b.classList.contains('seg-b')) { setSetting(b.parentNode.getAttribute('data-set'), b.getAttribute('data-v')); }
    else if (b.classList.contains('tog')) { const k = b.getAttribute('data-set'); setSetting(k, !SW.settings[k]); }
  }
  function onSetting(e) { const k = e.target.getAttribute('data-set'); if (k && e.target.type === 'range') setSetting(k, parseFloat(e.target.value)); }
  const loadedQuality = SW.settings.quality;
  const loadedLang = window.BackRoomLang ? BackRoomLang.get() : 'en';
  function setSetting(k, v) {
    if (k === 'lang') { BackRoomLang.set(v); if (SW.state === 'title' && v !== loadedLang) { location.reload(); return; } syncSettings(); return; }      // the whole Back Room's setting (lang.js), not this game's: words are put in place as the page is built
    SW.settings[k] = v; SW.store(); syncSettings(); calmClass(); SW.emit('settings', k, v);
  }
  function calmClass() { document.documentElement.classList.toggle('sw-calm', !!SW.settings.reduceMotion); }
  function syncSettings() {
    const st = SW.settings, s = S.settings; if (!s) return;
    s.querySelectorAll('.seg-b').forEach((b) => { const k = b.parentNode.getAttribute('data-set'), on = b.getAttribute('data-v') === (k === 'lang' ? BackRoomLang.get() : String(st[k])); b.setAttribute('aria-checked', on); b.classList.toggle('on', on); });
    s.querySelectorAll('input[type=range]').forEach((r) => { const k = r.getAttribute('data-set'), loud = k === 'vol' || k === 'music', v = num(st[k], loud ? 0.8 : 1); r.value = v; r.nextSibling.textContent = loud ? Math.round(v * 100) + '%' : v.toFixed(1) + '×'; });
    s.querySelectorAll('.tog').forEach((b) => { const on = !!st[b.getAttribute('data-set')]; b.setAttribute('aria-pressed', on); b.firstChild.textContent = on ? T('On') : T('Off'); });
    s.querySelector('.set-note').hidden = st.quality === loadedQuality; const ln = s.querySelector('.lang-note'); if (ln) ln.hidden = BackRoomLang.get() === loadedLang;
  }
  // ---- the Jobs list: what there is, what is open, best times, and any finished job again
  /* A medal: a word and a number (1 gold, 2 silver, 3 bronze) in its own shape, so the colour is never the only sign. */
  const MEDAL = ['', 'Bronze', 'Silver', 'Gold'];
  function medal(box, n) { const b = el('span', 'medal m' + n, box); el('i', '', b, String(4 - n)); el('span', '', b, T(MEDAL[n])); }
  function nextMedal(box, d) {
    const x = SW.mission && SW.mission.next ? SW.mission.next(d) : null; if (!x) return;
    el('span', 'med-n', box, x.prize ? T('{m} at {t}: +{c}', { m: T(MEDAL[x.medal]), t: fmtTime(x.time), c: fmtCash(x.prize) }) : T('{m} at {t}', { m: T(MEDAL[x.medal]), t: fmtTime(x.time) }));
  }
  function drawJobs() {
    const box = S.jobs.querySelector('.jobs-list'), ms = SW.mission, L = ms ? ms.list : []; box.textContent = '';
    for (let i = 0; i < L.length; i++) {
      const d = L[i], st = ms.status(d), hot = !ms.canHot(d) ? 0 : ms.best(d, true) || -1, row = el('div', 'job ' + st + (ms.active === d ? ' now' : ''), box), tx = el('div', 'job-t', row);
      el('b', '', tx, st === 'locked' ? '???' : T(d.title)); el('span', '', tx, st === 'locked' ? T('Do {t} first.', { t: ms.missing(d).map((n) => T(n)).join(', ') })
        : d.repeat ? (SW.save.orders.n ? T('For {g}. Delivered {n}, best pay {c}.', { g: T(d.giver), n: SW.save.orders.n, c: fmtCash(SW.save.orders.best) }) : T('For {g}. As many as you like, and the pay goes up.', { g: T(d.giver) }))
        : ms.active === d ? T('For {g}. You are on it.', { g: T(d.giver) }) : st === 'done' ? T('For {g}. Best time {t}.', { g: T(d.giver), t: fmtTime(ms.best(d)) }) + (hot > 0 ? ' ' + T('Hot: {t}.', { t: fmtTime(hot) }) : '') + (d.again != null ? ' ' + T('Again: {a}, or {b} unseen.', { a: fmtCash(d.again), b: fmtCash(d.again + d.unseen) }) : '') : T('For {g}. Its ring is on the map.', { g: T(d.giver) }));
      if (st === 'done' && (d.medals || d.noMedal)) { const m = el('div', 'job-m', tx), h = ms.held(d); if (h) medal(m, h); if (d.noMedal) el('span', 'med-n', m, T(d.noMedal)); else nextMedal(m, d); }
      const now = ms.active === d, go = (label, h) => { const b = el('button', 'btn small' + (h ? ' hot' : ''), box2); b.type = 'button'; b.setAttribute('data-job', d.id); if (h) b.setAttribute('data-hot', '1'); el('span', 'face', b, label); }, box2 = ms.canReplay(d) ? el('div', 'job-go', row) : null;
      if (box2) { go(now && !ms.hot ? T('Start over') : st === 'done' ? T('Play again') : T('Try again')); if (hot) go(now && ms.hot ? T('Start over') : T('Play hot'), 1); }
    }
    el('p', 'job-note', box, T('Playing a finished job again pays half, plus any bonus. A burglary pays less: its line says how much.'));
    if (L.some((d) => d.medals && ms.status(d) === 'done')) el('p', 'job-note', box, T('Medals are for time alone, on ordinary runs. The first gold on a job pays a prize once; bonuses for care are paid as always.'));
    if (L.some(ms.canHot)) box.insertBefore(el('p', 'job-note hot', null, T('Play hot: the Patrol is looking for you from the start. Full pay, and its own best time.')), box.firstChild);
  }
  function playJob(id, hot) {
    const G = SW.game; subResume = false;
    if (SW.state === 'title') G.start(); else if (SW.state === 'pause') G.resume();
    if (SW.state === 'play' && SW.mission) SW.mission.replay(id, hot);
  }
  // ---- the garage: one tab a slot, one button an item; an item that costs something takes a second press
  function drawGarage() {
    const G = SW.garage, s = S.garage; if (!G) return; const P = SW.player, cash = P ? P.cash | 0 : 0;
    s.querySelector('.gar-cash').textContent = fmtCash(cash);
    const tabs = s.querySelector('.gar-tabs'), list = s.querySelector('.gar-list'), had = document.activeElement && s.contains(document.activeElement) ? document.activeElement.getAttribute('data-item') : null; tabs.textContent = ''; list.textContent = '';
    G.slots.filter((q) => !q.hidden).forEach((q) => { const b = el('button', 'seg-b' + (q.id === slotTab ? ' on' : ''), tabs); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', q.id === slotTab); b.setAttribute('data-slot', q.id); el('span', 'face', b, T(q.name)); });
    const worn = G.worn(slotTab), items = G.items(slotTab).filter((it) => it.n < 100); if (slotTab !== 'car') items.unshift({ n: 0, name: slotTab === 'horn' ? 'Its own horn' : 'As it came' });
    items.forEach((it) => {
      const own = G.owned(slotTab, it.n), on = worn === it.n, dear = !own && it.cost > cash, arm = armedItem === slotTab + it.n, b = el('button', 'gar-it' + (on ? ' on' : '') + (own ? ' own' : '') + (dear ? ' dear' : ''), list);
      b.type = 'button'; b.setAttribute('data-act', 'item'); b.setAttribute('data-item', it.n);
      if (it.key) el('i', 'sw', b).style.background = 'var(--sw-' + it.key + ')';
      el('b', '', b, T(it.name)); el('span', 'num', b, on ? T('On your car') : own ? T('Yours') : arm ? T('Press again to buy') : fmtCash(it.cost));
      if (String(it.n) === had) b.focus({ preventScroll: true });
    });
    s.querySelector('.gar-note').textContent = SW.Locker && SW.Locker.instead(slotTab) || T(slotTab === 'car' ? 'The car you pick waits for you at Pier 4, and wears everything you have bought.' : slotTab === 'horn' ? 'Press one to hear it.' : 'It shows on your own car, whichever one that is.');
  }
  function pickItem(n) {
    const G = SW.garage; if (!G) return; const id = slotTab + n, it = G.item(slotTab, n), own = G.owned(slotTab, n), snd = SW.audio && SW.audio.play;
    if (it && it.seq && snd) SW.audio.play('horn', { seq: it.seq, preview: true, src: it });
    if (own) { armedItem = ''; G.wear(slotTab, n); } else if (armedItem !== id && it && it.cost <= (SW.player ? SW.player.cash : 0)) armedItem = id;
    else { armedItem = ''; if (G.buy(slotTab, n) === 'cash') { drawGarage(); S.garage.querySelector('.gar-note').textContent = T('Not enough cash. Car orders pay well.'); return; } }
    drawGarage();
  }
  function closeSub() { if (!sub) return; if (subResume) { subResume = false; sub = null; SW.game.resume(); return; } const was = sub; sub = null; renderScreens(); const back = base && S[base] && S[base].querySelector('[data-act="' + was + '"]'); if (back) back.focus(); }
  function renderScreens() {
    if (sub === 'jobs') drawJobs(); else if (sub === 'garage') { armedItem = ''; drawGarage(); }
    S.pause.querySelector('[data-act="giveup"]').hidden = !(SW.mission && SW.mission.active);
    ['title', 'pause', 'caught', 'down', 'howto', 'settings', 'jobs', 'garage'].forEach((n) => { S[n].hidden = !(sub ? n === sub : n === base); });
    cls(scrRoot, 'dim', !!(sub || (base && base !== 'title')));
    cls(scrRoot, 'under-title', base === 'title');
    if (base === 'title') drawLeft(); else if (base === 'caught' || base === 'down') drawLost(S[base]);
    const cur = sub || base;
    if (cur) { const p = S[cur].querySelector('.btn.primary'); if (p) p.focus({ preventScroll: true }); }
  }
  /* Caught or knocked out in the middle of a job: "Try again" comes first and starts it over at once. With no job going, only Continue. */
  function drawLost(s) {
    const ms = SW.mission, o = ms && ms.lost, d = o && ms.known(o), a = s.querySelector('[data-act=again]'), p = s.querySelector('.lost-note');
    a.hidden = p.hidden = !d; s.querySelector('[data-act=respawn]').classList.toggle('primary', !d); a.classList.toggle('primary', !!d);
    if (d) p.textContent = T(o.hot ? 'Your hot run of {t} is over. You can start it over right away.' : 'That is the end of {t}. You can start it over right away.', { t: T(d.title) });
  }
  /* The page was closed, or the game left, in the middle of a job: the title says so and offers it again. */
  function drawLeft() {
    const s = S.title, o = SW.save.left, d = SW.mission && o ? SW.mission.known(o) : null, p = s.querySelector('.left-note'), b = s.querySelector('[data-act=left]');
    if (d && !b) s.querySelector('[data-act=play]').insertAdjacentHTML('afterend', btn('left', 'Try again')); else if (!d && b) b.remove();
    p.hidden = !d; s.querySelector('.pitch').hidden = !!d; cls(s, 'has-left', !!d);
    if (d) p.textContent = T(o.hot ? 'You left your hot run of {t} unfinished. You can start it over.' : 'You left {t} unfinished. You can start it over.', { t: T(d.title) });
  }
  function openResult(m, ok, detail) {
    const card = S.result, title = (m && (m.title || m.id)) || T('Job');
    card.querySelector('.kicker').textContent = ok ? (detail && detail.hot ? T('Done hot, full pay') : detail && detail.replay ? T(m && m.again != null ? 'Done again, less pay' : 'Done again, half pay') : T('Job done')) : T('Job failed');
    card.querySelector('h2').textContent = T(String(title));
    let d = '';
    let t = '';
    if (ok) {
      const r = num(detail && detail.reward, num(m && m.reward, 0)), b = num(detail && detail.bonus, 0);        // reward already holds the bonus
      d = !r ? T('Nicely done.') : b ? T('You earned {cash}, with a {bonus} bonus.', { cash: fmtCash(r), bonus: fmtCash(b) }) : T('You earned {cash}.', { cash: fmtCash(r) });
      if (detail && detail.note) d += ' ' + detail.note;
      if (detail && detail.time) t = detail.best ? T('Time {t}. Your best yet!', { t: fmtTime(detail.time) }) : T('Time {t}. Best {b}.', { t: fmtTime(detail.time), b: fmtTime(num(detail.bestTime, detail.time)) });
    }
    else d = typeof detail === 'string' && detail ? T(detail) : T('Try it again from its marker on the map.');
    card.querySelector('.res-d').textContent = d; card.querySelector('.res-t').textContent = t; card.querySelector('.res-t').hidden = !t;
    const rm = card.querySelector('.res-m'), prize = ok ? num(detail && detail.prize, 0) : 0; rm.textContent = ''; rm.hidden = !(ok && m && m.medals && detail && !detail.hot);
    if (!rm.hidden) { if (detail.medal) medal(rm, detail.medal); if (prize) { el('span', 'med-n', rm, T('First gold here: +{c}', { c: fmtCash(prize) })); timers.gold = 0.9; } else nextMedal(rm, m); }
    cls(card, 'fail', !ok); card.hidden = false; resultOn = true; resultAt = clock; show(D.banner, false); cls(hudRoot, 'result-on', true); timers.result = prize ? 6 : ok ? 4.5 : 4; restartAnim(card.firstChild);
    if (ok && SW.Locker) SW.Locker.won(card.querySelector('.res-d'));                      // now and then one small note: a look earned
  }
  function closeResult() { resultOn = false; cls(hudRoot, 'result-on', false); if (S.result) S.result.hidden = true; timers.result = 0; const v = document.getElementById('view'); if (v && SW.state === 'play') v.focus({ preventScroll: true }); }

  // keyboard: Esc closes the map or a sub-screen before main.js sees it; M toggles the map; arrows move menu focus
  function onKey(e) {
    if (SW.Locker && SW.Locker.isOpen()) return;                                            // the Locker has its own keys
    if (resultOn && !e.repeat && clock - resultAt > 0.6) closeResult();                    // any fresh key press; the key still does its own job
    if (e.code === 'Escape' && (mapOpen || sub)) { e.stopPropagation(); e.preventDefault(); if (mapOpen) setMap(false); else closeSub(); return; }
    if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey) { if (SW.state === 'play' || mapOpen) setMap(!mapOpen); return; }
    const cur = sub || base;
    if (cur && (e.code === 'ArrowDown' || e.code === 'ArrowUp')) {
      const list = Array.prototype.slice.call(S[cur].querySelectorAll('button,input')); if (!list.length) return;
      const i = list.indexOf(document.activeElement), d = e.code === 'ArrowDown' ? 1 : -1;
      list[(i + d + list.length) % list.length].focus(); e.preventDefault();
    }
  }

  // =========================================================================================== touch controls
  const tc = { stick: null, look: null, gas: 0, brk: 0, car: false, sx: 0, sz: 0, ox: 0, oy: 0, lx: 0, ly: 0 };
  function buildTouch() {
    tRoot = el('div', 'sw-tc', document.getElementById('touch'));
    const zl = el('div', 'tz tz-l', tRoot), zr = el('div', 'tz tz-r', tRoot);
    D.stick = el('div', 'stick', tRoot); D.stick.setAttribute('data-box', 'stick'); D.knob = el('div', 'knob', D.stick);
    const mkb = (c, label, ic, down, up, parent) => {
      const b = el('button', 'tb ' + c, parent); b.type = 'button'; b.setAttribute('data-no-ad-refresh', ''); b.setAttribute('data-box', 'btn-' + c); b.setAttribute('aria-label', T(label));
      b.innerHTML = icon(ic) + '<span>' + T(label) + '</span>';
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (x) {} b.classList.add('down'); down(); });
      const rel = (e) => { if (!b.classList.contains('down')) return; b.classList.remove('down'); up(); };
      b.addEventListener('pointerup', rel); b.addEventListener('pointercancel', rel); b.addEventListener('lostpointercapture', rel);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      return b;
    };
    const I = SW.input, nop = () => {};
    const foot = el('div', 'tset t-foot', tRoot), car = el('div', 'tset t-car', tRoot), sys = el('div', 'tset t-sys', tRoot);
    mkb('b-run', 'Run', 'run', () => I.set('sprint', 1), () => I.set('sprint', 0), foot);
    mkb('b-use', 'Drive', 'door', () => I.set('use', 1), () => I.set('use', 0), foot);
    mkb('b-exit', 'Exit', 'exit', () => I.set('use', 1), () => I.set('use', 0), car);
    mkb('b-hb', 'Handbrake', 'hand', () => I.set('brake', 1), () => I.set('brake', 0), car);
    mkb('b-brake', 'Brake', 'brake', () => { tc.brk = 1; pedals(); }, () => { tc.brk = 0; pedals(); }, car);
    mkb('b-gas', 'Gas', 'gas', () => { tc.gas = 1; pedals(); }, () => { tc.gas = 0; pedals(); }, car);
    mkb('b-map', 'Map', 'map', () => setMap(!mapOpen), nop, sys);
    mkb('b-pause', 'Pause', 'pause', () => SW.game.pause(), nop, sys);
    mkb('b-horn', 'Horn', 'horn', () => I.set('horn', 1), () => I.set('horn', 0), sys);      // shown only in a car
    D.tFoot = foot; D.tCar = car;

    const R = 52;
    zl.addEventListener('pointerdown', (e) => {
      if (tc.stick !== null) return; tc.stick = e.pointerId; try { zl.setPointerCapture(e.pointerId); } catch (x) {}
      const r = D.stick.getBoundingClientRect(); tc.ox = e.clientX; tc.oy = e.clientY;      // the stick is at rest here, so r is its home
      sty(D.stick, 'transform', 'translate(' + Math.round(e.clientX - (r.left + r.width / 2)) + 'px,' + Math.round(e.clientY - (r.top + r.height / 2)) + 'px)');
      D.stick.classList.add('live'); stickMove(0, 0);
    });
    zl.addEventListener('pointermove', (e) => { if (e.pointerId === tc.stick) stickMove(e.clientX - tc.ox, e.clientY - tc.oy); });
    const stickEnd = (e) => { if (e.pointerId !== tc.stick) return; tc.stick = null; sty(D.stick, 'transform', 'none'); D.stick.classList.remove('live'); stickMove(0, 0); };
    zl.addEventListener('pointerup', stickEnd); zl.addEventListener('pointercancel', stickEnd);
    function stickMove(dx, dy) {
      const d = Math.hypot(dx, dy), k = d > R ? R / d : 1; dx *= k; dy *= k;
      sty(D.knob, 'transform', 'translate(' + Math.round(dx) + 'px,' + Math.round(dy) + 'px)');
      let x = dx / R, z = -dy / R; const m = Math.hypot(x, z);
      if (m < 0.14) { x = 0; z = 0; } else { const s = (m - 0.14) / 0.86 / m; x *= s; z *= s; }
      tc.sx = x; tc.sz = z; I.set('moveX', x); if (!tc.car) I.set('moveZ', z);
    }
    zr.addEventListener('pointerdown', (e) => { if (tc.look !== null) return; tc.look = e.pointerId; tc.lx = e.clientX; tc.ly = e.clientY; try { zr.setPointerCapture(e.pointerId); } catch (x) {} });
    zr.addEventListener('pointermove', (e) => { if (e.pointerId !== tc.look) return; I.addLook((e.clientX - tc.lx) * 1.4, (e.clientY - tc.ly) * 1.4); tc.lx = e.clientX; tc.ly = e.clientY; });
    const lookEnd = (e) => { if (e.pointerId === tc.look) tc.look = null; };
    zr.addEventListener('pointerup', lookEnd); zr.addEventListener('pointercancel', lookEnd);
    tRoot.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  function pedals() { if (tc.car) SW.input.set('moveZ', tc.gas - tc.brk); }
  function touchRelease() {
    if (!tRoot) return;
    tc.gas = tc.brk = 0; tc.stick = tc.look = null; tc.sx = tc.sz = 0;
    ['moveX', 'moveZ', 'sprint', 'brake', 'use', 'horn'].forEach((a) => SW.input.set(a, 0));
    tRoot.querySelectorAll('.tb.down').forEach((b) => b.classList.remove('down'));
    if (D.stick) { sty(D.stick, 'transform', 'none'); sty(D.knob, 'transform', 'none'); D.stick.classList.remove('live'); }
  }

  // =========================================================================================== maps
  const M = 64;                                    // m of sea drawn round the world
  let city = null;                                 // { img, ppm, size }
  const MC = {};                                   // map colours
  function mapColours() {
    MC.sea = mix('seaDeep', 'ink', 0.25); MC.seaLine = mix('sea', 'paper', 0.25); MC.walk = mix('ink', 'walk', 0.42); MC.road = mix('ink', 'paper', 0.7);
    MC.park = mix('ink', 'grass', 0.5); MC.tree = mix('ink', 'grass', 0.85); MC.sand = mix('ink', 'sand', 0.6);
    const tint = { docks: 'steel', downtown: 'wallE', oldtown: 'wallD', heights: 'sand', park: 'grass' };
    MC.lot = {}; MC.bld = {};
    for (const k in tint) { MC.lot[k] = mix('ink', tint[k], 0.26); MC.bld[k] = mix('ink', tint[k], 0.6); }
    MC.accent = PAL.accent; MC.danger = PAL.danger; MC.paper = PAL.paper; MC.ink = PAL.ink; MC.teal = PAL.sea;
    MC.zone = rgba('danger', 0.12); MC.zoneLine = rgba('danger', 0.85); MC.shade = rgba('ink', 0.55);
  }
  function buildCityImage() {
    const C = SW.city; if (!C) return;
    const W = C.W, CH = C.CH, N = C.N, RD = SW.TUNING.world.road, wk = SW.TUNING.world.walk;
    const ppm = SW.touch ? 1.6 : 2, size = Math.ceil((W + 2 * M) * ppm);
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d');
    g.fillStyle = MC.sea; g.fillRect(0, 0, size, size);
    // world (x, z) -> pixels ((W + M - x) ppm, (W + M - z) ppm): +z (north) up and the view not mirrored
    g.setTransform(-ppm, 0, 0, -ppm, (W + M) * ppm, (W + M) * ppm);
    g.fillStyle = MC.sand; g.fillRect(-3, -3, W + 6, W + 6);
    g.fillStyle = MC.walk; g.fillRect(0, 0, W, W);
    g.fillStyle = MC.road;
    for (let i = 0; i <= N; i++) { g.fillRect(i * CH + wk, 0, RD - 2 * wk, W); g.fillRect(0, i * CH + wk, W, RD - 2 * wk); }
    for (let k = 0; k < C.chunks.length; k++) {
      const ch = C.chunks[k]; if (!ch.hasLot) continue;
      const lx = ch.x + RD, lz = ch.z + RD, L = CH - RD;
      g.fillStyle = ch.district === 'park' ? MC.park : MC.lot[ch.district] || MC.lot.heights; g.fillRect(lx, lz, L, L);
      g.fillStyle = MC.bld[ch.district] || MC.bld.heights;
      for (let b = 0; b < ch.buildings.length; b++) { const B = ch.buildings[b]; g.fillRect(B.x0, B.z0, B.x1 - B.x0, B.z1 - B.z0); }
      g.fillStyle = MC.tree;
      for (let p = 0; p < ch.props.length; p++) { const P = ch.props[p]; if (P.type === 'tree') g.fillRect(P.x - 1.6, P.z - 1.6, 3.2, 3.2); }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    city = { img: cv, ppm: ppm, size: size, W: W };
    // district label groups: flood-fill neighbouring lots of the same district
    const seen = {}, groups = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (seen[i + ',' + j]) continue; const id = C.district(i, j), q = [[i, j]], g2 = { id: id, n: 0, x: 0, z: 0 }; seen[i + ',' + j] = 1;
      while (q.length) { const c = q.pop(); g2.n++; g2.x += c[0] * CH + RD + (CH - RD) / 2; g2.z += c[1] * CH + RD + (CH - RD) / 2;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach((d) => { const a = c[0] + d[0], b = c[1] + d[1]; if (a >= 0 && b >= 0 && a < N && b < N && !seen[a + ',' + b] && C.district(a, b) === id) { seen[a + ',' + b] = 1; q.push([a, b]); } }); }
      g2.x /= g2.n; g2.z /= g2.n; groups.push(g2);
    }
    const best = {}; groups.forEach((g2) => { if (!best[g2.id] || g2.n > best[g2.id].n) best[g2.id] = g2; });
    city.labels = groups.filter((g2) => g2 === best[g2.id] || g2.n >= 3).sort((a, b) => a.n - b.n).map((g2) => ({ x: g2.x, z: g2.z, name: T((SW.DISTRICTS[g2.id] || {}).name || g2.id) }));
  }

  function missionMarks() {
    const out = [], ms = SW.mission, list = (ms && typeof ms.available === 'function' && ms.available()) || (ms && ms.list) || (SW.missions && SW.missions.list);
    if (!list || (ms && ms.active)) return out;
    const arr = Array.isArray(list) ? list : Object.keys(list).map((k) => list[k]);
    for (let i = 0; i < arr.length; i++) {
      const m = arr[i]; if (!m) continue;
      let x = num(m.x, NaN), z = num(m.z, NaN);
      if (isNaN(x) && m.pos) { x = m.pos.x; z = m.pos.z; }
      if (isNaN(x) && hasXZ(m.start)) { x = m.start.x; z = m.start.z; }
      if (isNaN(x) && m.start && SW.city.places[m.start]) { x = SW.city.places[m.start].x; z = SW.city.places[m.start].z; }
      if (!isNaN(x)) out.push({ x: x, z: z, done: !!(SW.save.missions[m.id] && SW.save.missions[m.id].done) });
    }
    return out;
  }
  const unitPos = (u) => (u && (u.pos || (u.veh && u.veh.pos) || (u.vehicle && u.vehicle.pos) || u));
  const unitSees = (u) => !!(u && (u.sees || u.seesPlayer || u.canSee || u.seeing || u.spotted));

  const hasXZ = (o) => !!o && typeof o.x === 'number' && typeof o.z === 'number' && isFinite(o.x) && isFinite(o.z);      // an objective with no place has x = null, and isFinite(null) is true

  // shapes, drawn in pixel space
  function diamond(g, x, y, r, fill, stroke, lw) { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } }
  function arrow(g, x, y, a, r, fill, stroke, lw) {
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.78, r * 0.85); g.lineTo(0, r * 0.4); g.lineTo(-r * 0.78, r * 0.85); g.closePath();
    g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.lineJoin = 'miter'; g.stroke(); } g.restore();
  }
  function carMark(g, x, y, a, dp) {                // a patrol car: a small block, nose marked, never an arrow like the player's
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = MC.danger; g.fillRect(-4.5 * dp, -7 * dp, 9 * dp, 14 * dp);
    g.lineWidth = 1.5 * dp; g.strokeStyle = MC.paper; g.strokeRect(-4.5 * dp, -7 * dp, 9 * dp, 14 * dp); g.fillStyle = MC.paper; g.fillRect(-4.5 * dp, -7 * dp, 9 * dp, 3 * dp); g.restore();
  }
  function square(g, x, y, r, fill, stroke, lw) { g.fillStyle = fill; g.fillRect(x - r, y - r, 2 * r, 2 * r); if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.strokeRect(x - r, y - r, 2 * r, 2 * r); } }

  const mini = { size: 0, dpr: 1, last: -1, R: 95 };
  function measureMini() {
    const w = D.mini.clientWidth; if (!w) return;
    mini.dpr = Math.min(2, window.devicePixelRatio || 1); mini.size = Math.round(w * mini.dpr);
    if (D.miniC.width !== mini.size) { D.miniC.width = D.miniC.height = mini.size; }
  }
  function playerView() {
    const P = SW.player; let x = SW.city.start.x, z = SW.city.start.z, yaw = SW.city.start.yaw, cam = yaw;
    if (P && P.pos) { x = num(P.pos.x, x); z = num(P.pos.z, z); yaw = num(P.yaw, yaw); cam = num(P.camYaw, yaw); }
    if (P && P.mode === 'car' && P.vehicle) yaw = num(P.vehicle.yaw, yaw);
    return { x: x, z: z, yaw: yaw, cam: cam };
  }
  const PV = { x: 0, z: 0, yaw: 0, cam: 0 };
  function drawMini(dt) {
    if (!city || !mini.size) return;
    const g = D.miniCtx, Sz = mini.size, dp = mini.dpr, v = playerView(), P = SW.player;
    PV.x = v.x; PV.z = v.z; PV.yaw = v.yaw; PV.cam = v.cam;
    const spd = P && P.mode === 'car' && P.vehicle ? Math.abs(num(P.vehicle.speed, 0)) : 0;
    mini.R = SW.damp(mini.R, 85 + Math.min(110, spd * 3.2), 3, dt);
    const k = (Sz / 2) / mini.R, cx = Sz / 2, cy = Sz * 0.58, rot = v.cam, cs = Math.cos(rot), sn = Math.sin(rot);
    // world -> screen: rel = (px - x, pz - z) rotated by rot, scaled by k
    const sx = (x, z) => cx + ((v.x - x) * cs - (v.z - z) * sn) * k, sy = (x, z) => cy + ((v.x - x) * sn + (v.z - z) * cs) * k;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = MC.sea; g.fillRect(0, 0, Sz, Sz);
    g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(k, k);
    const E = mini.R * 1.9, pp = city.ppm, up = (city.W + M - v.x) * pp, vp = (city.W + M - v.z) * pp;
    const u0 = Math.max(0, up - E * pp), v0 = Math.max(0, vp - E * pp), u1 = Math.min(city.size, up + E * pp), v1 = Math.min(city.size, vp + E * pp);
    if (u1 > u0 && v1 > v0) g.drawImage(city.img, u0, v0, u1 - u0, v1 - v0, (u0 - up) / pp, (v0 - vp) / pp, (u1 - u0) / pp, (v1 - v0) / pp);
    g.restore();
    const Hh = SW.heat, lvl = Hh ? num(Hh.level, 0) : 0;
    if (lvl > 0 && Hh.zone && num(Hh.zone.r, 0) > 0) {
      g.beginPath(); g.arc(sx(Hh.zone.x, Hh.zone.z), sy(Hh.zone.x, Hh.zone.z), Hh.zone.r * k, 0, TAU); g.fillStyle = MC.zone; g.fill();
      g.lineWidth = 2 * dp; g.setLineDash([6 * dp, 4 * dp]); g.strokeStyle = MC.zoneLine; g.stroke(); g.setLineDash([]);
    }
    const pl = SW.city.places; for (const n in pl) square(g, sx(pl[n].x, pl[n].z), sy(pl[n].x, pl[n].z), 3.5 * dp, MC.paper, MC.ink, 1.5 * dp);
    const by = SW.garage && SW.garage.bay(); if (by) square(g, sx(by.x, by.z), sy(by.x, by.z), 5 * dp, MC.teal, MC.paper, 2 * dp);
    if (SW.finds) SW.finds.marks(g, sx, sy, dp);
    const mm = missionMarks(); for (let i = 0; i < mm.length; i++) diamond(g, sx(mm[i].x, mm[i].z), sy(mm[i].x, mm[i].z), 7 * dp, mm[i].done ? null : MC.accent, mm[i].done ? MC.accent : MC.ink, 2 * dp);
    if (lvl > 0 && Hh.units && Hh.units.length) {
      const all = Hh.state === 'pursuit';
      for (let i = 0; i < Hh.units.length; i++) {
        const u = Hh.units[i], p = unitPos(u); if (!p || !(all || unitSees(u))) continue;
        const ux = sx(p.x, p.z), uy = sy(p.x, p.z); if (ux < -10 || uy < -10 || ux > Sz + 10 || uy > Sz + 10) continue;
        const uy2 = num(u.yaw, u.veh ? num(u.veh.yaw, NaN) : NaN);
        carMark(g, ux, uy, isNaN(uy2) ? 0 : rot - uy2, dp);
      }
    }
    const of = SW.officer; if (of && of.chasing) { g.beginPath(); g.arc(sx(of.x, of.z), sy(of.x, of.z), 4 * dp, 0, TAU); g.fillStyle = MC.danger; g.fill(); g.lineWidth = 1.5 * dp; g.strokeStyle = MC.paper; g.stroke(); }      // the one on foot
    const ob = SW.mission && SW.mission.objective;
    let off = false;
    if (hasXZ(ob)) {
      const ox = sx(ob.x, ob.z), oy = sy(ob.x, ob.z), m = 14 * dp;
      if (ox < m || oy < m || ox > Sz - m || oy > Sz - m) {
        off = true; const dx = ox - cx, dy = oy - cy, t = Math.min((dx > 0 ? Sz - m - cx : cx - m) / Math.abs(dx || 1e-6), (dy > 0 ? Sz - m - cy : cy - m) / Math.abs(dy || 1e-6));
        arrow(g, cx + dx * t, cy + dy * t, Math.atan2(dx, -dy), 10 * dp, MC.accent, MC.ink, 2 * dp);
      } else {
        if (ob.r) { g.beginPath(); g.arc(ox, oy, Math.max(6 * dp, ob.r * k), 0, TAU); g.lineWidth = 2 * dp; g.strokeStyle = MC.accent; g.stroke(); }
        diamond(g, ox, oy, 8 * dp, MC.accent, MC.ink, 2 * dp);
      }
    }
    show(D.miniDist, off);
    // north tick on the rim
    const nx = Math.sin(rot), ny = -Math.cos(rot), tn = Math.min((Sz / 2 - 11 * dp) / Math.abs(nx || 1e-6), (Sz / 2 - 11 * dp) / Math.abs(ny || 1e-6));
    const Nx = Sz / 2 + nx * tn, Ny = Sz / 2 + ny * tn;
    g.fillStyle = MC.shade; g.fillRect(Nx - 9 * dp, Ny - 9 * dp, 18 * dp, 18 * dp);
    g.fillStyle = MC.paper; g.font = (13 * dp) + "px 'Archivo Black','Arial Black',Impact,sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', Nx, Ny + dp);
    arrow(g, cx, cy, rot - v.yaw, 9 * dp, MC.accent, MC.ink, 2 * dp);
  }

  function setMap(on) {
    if (!built || on === mapOpen) return;
    if (on && SW.state !== 'play') return;
    mapOpen = on; S.map.hidden = !on; cls(hudRoot, 'map-open', on);
    if (on) { big.size = 0; drawBig(); }
  }
  const big = { size: 0, dpr: 1 };
  function drawBig() {
    if (!city || !mapOpen) return;
    if (!big.size) {
      const r = S.bigC.getBoundingClientRect(); big.dpr = Math.min(2, window.devicePixelRatio || 1); big.size = Math.round(r.width * big.dpr);
      if (!big.size) return; S.bigC.width = S.bigC.height = big.size;
    }
    const g = S.bigC.getContext('2d'), Sz = big.size, dp = big.dpr, f = Sz / city.size, pp = city.ppm * f;
    const sx = (x) => (city.W + M - x) * pp, sy = (z) => (city.W + M - z) * pp;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(city.img, 0, 0, Sz, Sz);
    const Hh = SW.heat;
    if (Hh && num(Hh.level, 0) > 0 && Hh.zone && Hh.zone.r) { g.beginPath(); g.arc(sx(Hh.zone.x), sy(Hh.zone.z), Hh.zone.r * pp, 0, TAU); g.fillStyle = MC.zone; g.fill(); g.lineWidth = 2 * dp; g.strokeStyle = MC.zoneLine; g.stroke(); }
    g.textBaseline = 'middle'; g.lineJoin = 'round';
    const fs = Math.max(14, Math.min(22, Sz / dp / 34)) * dp, fp = Math.round(fs * 0.72), placed = [];
    const hits = (r) => placed.some((q) => r.x0 < q.x1 && q.x0 < r.x1 && r.y0 < q.y1 && q.y0 < r.y1);
    const label = (s, x, y, align, font, lw) => { g.font = font; g.textAlign = align; g.lineWidth = lw; g.strokeStyle = MC.ink; g.strokeText(s, x, y); g.fillStyle = MC.paper; g.fillText(s, x, y); };
    // places first (they are tied to their markers), on whichever side of the marker has room
    const pl = SW.city.places, pFont = '600 ' + Math.max(14 * dp, fp) + "px 'Archivo','Segoe UI',system-ui,Arial,sans-serif";
    g.font = pFont;
    for (const n in pl) {
      const x = sx(pl[n].x), y = sy(pl[n].z), s = T(pl[n].name), w = g.measureText(s).width, left = x + 9 * dp + w > Sz - 6 * dp;
      square(g, x, y, 4.5 * dp, MC.paper, MC.ink, 2 * dp);
      const tx = left ? x - 9 * dp : x + 9 * dp; label(s, tx, y, left ? 'right' : 'left', pFont, 3.5 * dp);
      placed.push({ x0: left ? tx - w : x - 6 * dp, x1: left ? x + 6 * dp : tx + w, y0: y - fp * 0.7, y1: y + fp * 0.7 });
    }
    // district names: nudged up or down until they clear every label already drawn, or split over two lines
    const dFont = fs + "px 'Archivo Black','Arial Black',Impact,sans-serif";
    g.font = dFont;
    city.labels.forEach((l) => {
      const s = l.name.toUpperCase(), cut = s.lastIndexOf(' '), ways = cut > 0 ? [[s], [s.slice(0, cut), s.slice(cut + 1)]] : [[s]]; let r = null, best = null, use = ways[0], x = 0, y = 0;
      for (let q = 0; q < ways.length && !best; q++) {             // on one line; if there is no room anywhere near, on two
        const w = Math.max.apply(null, ways[q].map((t) => g.measureText(t).width)), h = fs * (ways[q].length > 1 ? 1.15 : 0.6), cx = SW.clamp(sx(l.x), w / 2 + 6 * dp, Sz - w / 2 - 6 * dp);
        for (let k = 0; k < 9; k++) {
          const cy = SW.clamp(sy(l.z) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * fs * 1.05, h, Sz - h), o = { x0: cx - w / 2, x1: cx + w / 2, y0: cy - h, y1: cy + h };
          if (!r) { r = o; x = cx; y = cy; }
          if (!hits(o)) { best = r = o; use = ways[q]; x = cx; y = cy; break; }
        }
      }
      placed.push(r); use.forEach((t, i) => label(t, x, y + (i - (use.length - 1) / 2) * fs * 1.1, 'center', dFont, 4 * dp));
    });
    const by = SW.garage && SW.garage.bay(); if (by) square(g, sx(by.x), sy(by.z), 5.5 * dp, MC.teal, MC.paper, 2 * dp);
    if (SW.finds) SW.finds.marks(g, sx, (x, z) => sy(z), dp, true);
    missionMarks().forEach((m) => diamond(g, sx(m.x), sy(m.z), 8 * dp, m.done ? null : MC.accent, m.done ? MC.accent : MC.ink, 2 * dp));
    const ob = SW.mission && SW.mission.objective;
    if (hasXZ(ob)) diamond(g, sx(ob.x), sy(ob.z), 10 * dp, MC.accent, MC.ink, 2.5 * dp);
    const v = playerView(); arrow(g, sx(v.x), sy(v.z), -v.yaw, 11 * dp, MC.accent, MC.paper, 2.5 * dp);
    // north
    g.fillStyle = MC.shade; g.fillRect(Sz - 40 * dp, 10 * dp, 30 * dp, 30 * dp); arrow(g, Sz - 25 * dp, 25 * dp, 0, 9 * dp, MC.paper);
  }

  // =========================================================================================== per-frame HUD update
  let lastHeat = { lvl: -1, state: '' };
  function updateHeat() {
    const Hh = SW.heat, lvl = Hh ? SW.clamp(Math.round(num(Hh.level, 0)), 0, 5) : 0, st = Hh && lvl > 0 ? String(Hh.state || 'pursuit') : '';
    show(D.heat, lvl > 0);
    if (lvl !== lastHeat.lvl) { D.chevs.forEach((c, i) => c.classList.toggle('on', i < lvl)); D.heat.setAttribute('aria-label', T('Heat level {n} of {m}', { n: lvl, m: D.chevs.length })); lastHeat.lvl = lvl; }
    if (st !== lastHeat.state) { D.heat.setAttribute('data-state', st); txt(D.heatState, st === 'search' ? T('SEARCHING') : st === 'pursuit' ? T('PURSUIT') : T(st.toUpperCase())); lastHeat.state = st; }
    const lose = SW.TUNING.heat.lose || 6, tm = st === 'search' && Hh ? SW.sat(num(Hh.timer, 0) / lose) : 0;
    show(D.heatBar, st === 'search');
    sty(D.heatBarI, 'transform', 'scaleX(' + tm.toFixed(2) + ')');
    let bust = Hh ? num(Hh.bust, 0) : 0; if (bust > 1) bust = bust / (SW.TUNING.heat.bustTime || 2.5);
    bust = SW.sat(bust);
    show(D.caught, bust > 0.005 && lvl > 0); txt(D.caughtL, bust >= 1 ? T('CAUGHT') : SW.player && SW.player.mode === 'car' ? T('Hemmed in! Go') : T('Cornered! Run'));
    sty(D.caughtI, 'transform', 'scaleX(' + bust.toFixed(2) + ')');
  }
  function updateObjective(v) {
    const ms = SW.mission, ob = ms && ms.objective, ck = ms && ms.clock;
    show(D.objClock, !!ck); if (ck) { txt(D.objClock, fmtTime(ck.left)); cls(D.objClock, 'late', ck.left <= 10); }
    const gg = ms && ms.gauge; show(D.gauge, !!gg); if (gg) { txt(D.gaugeL, T(gg.label)); sty(D.gaugeI, 'transform', 'scaleX(' + gg.v.toFixed(2) + ')'); cls(D.gauge, 'bad', gg.bad); cls(D.gauge, 'hot', gg.bad && gg.v > 0.5); }
    const has = !!(ob && ob.text);
    show(D.obj, has);
    if (!has) return;
    txt(D.objText, T(String(ob.text)));
    const title = ms.active && (ms.active.title || ms.active.id); txt(D.objTitle, title ? T(String(title)) : T('Objective'));
    if (hasXZ(ob)) { const d = Math.hypot(ob.x - v.x, ob.z - v.z); txt(D.objDist, fmtDist(d)); txt(D.miniDist, fmtDist(d)); show(D.objDist, true); } else show(D.objDist, false);
  }
  function vehName(veh) {
    if (veh.spec && veh.spec.name) return veh.spec.name;
    const ty = SW.vehicles && SW.vehicles.TYPES && SW.vehicles.TYPES[veh.type]; if (ty && ty.name) return ty.name;
    const t = String(veh.type || T('Car')); return t.charAt(0).toUpperCase() + t.slice(1);
  }
  let wreckCar = null;          // the last car the player was told is wrecked
  function updateStatus(v, dt) {
    const P = SW.player, veh = P && P.mode === 'car' && P.vehicle;
    show(D.speed, !!veh);
    if (veh) { txt(D.speedN, Math.round(Math.abs(num(veh.speed, 0)) * 3.6)); const bad = num(veh.health, 100) < 1; txt(D.speedType, bad ? T('Wrecked') : T(vehName(veh))); cls(D.speed, 'wreck', bad);
      if (bad && wreckCar !== veh) { wreckCar = veh; H.toast(T('This car is wrecked and barely pulls. Take another one.'), 5); }
      const h = SW.sat(num(veh.health, 100) / 100); sty(D.speedCondI, 'transform', 'scaleX(' + h.toFixed(2) + ')'); cls(D.speedCond, 'low', h < 0.3); }
    // health: only while below full or for a moment after it changes
    const max = SW.TUNING.player.health || 100, hp = P ? num(P.health, max) : max;
    if (lastHealth !== null && hp !== lastHealth) { timers.health = 2.5; if (hp < lastHealth - 0.5) flash(SW.sat((lastHealth - hp) / 40) * 0.6 + 0.4); }
    lastHealth = hp;
    if (timers.health > 0) timers.health -= dt;
    show(D.health, P && (hp < max - 0.01 || timers.health > 0));
    const segs = Math.ceil(SW.sat(hp / max) * 10 - 1e-6);
    if (D.health.__segs !== segs) { D.health.__segs = segs; for (let i = 0; i < 10; i++) D.hpSegs[i].classList.toggle('on', i < segs); cls(D.health, 'low', segs <= 3); }
    // cash counts up toward the total
    const pc = P ? num(P.cash, NaN) : NaN; if (!isNaN(pc) && pc !== cashTarget && !timers.cashPop) cashTarget = pc;
    if (cashShown !== cashTarget) { const d = cashTarget - cashShown, st = Math.max(1, Math.abs(d) * 4 * dt); cashShown = Math.abs(d) <= st ? cashTarget : cashShown + Math.sign(d) * st; }
    txt(D.cashN, fmtCash(cashShown));
    if (timers.cashPop > 0) { timers.cashPop -= dt; if (timers.cashPop <= 0) { timers.cashPop = 0; show(D.cashPop, false); } }
    // district
    const ch = SW.city.chunkAt(v.x, v.z), id = ch ? ch.district : null;
    if (id && id !== lastDistrict) {
      const nm = T((SW.DISTRICTS[id] || {}).name || id); txt(D.distN, nm); txt(D.distT, nm);
      show(D.dist, true); timers.dist = 2.6; restartAnim(D.dist); lastDistrict = id;
    }
    // speed vignette above 25 m/s
    const sp = veh ? Math.abs(num(veh.speed, 0)) : 0, vg = calm() ? 0 : Math.round(SW.sat((sp - 25) / 15) * 20) / 20;
    sty(D.vig, 'opacity', String(vg));
  }
  function flash(strength) {
    if (calm() || clock - lastFlash < 0.35 || !D.flash.animate) return;
    lastFlash = clock;
    D.flash.animate([{ opacity: strength }, { opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.2,.7,.3,1)' });
  }
  function tickTimers(dt) {
    if (timers.banner > 0 && (timers.banner -= dt) <= 0) show(D.banner, false);
    if (timers.dist > 0 && (timers.dist -= dt) <= 0) show(D.dist, false);
    if (timers.subs > 0 && (timers.subs -= dt) <= 0) nextSub();
    if (timers.gold > 0 && (timers.gold -= dt) <= 0 && SW.audio && SW.audio.play) SW.audio.play('objective');       // a second small chime for a first gold
    if (timers.result > 0 && (timers.result -= dt) <= 0) closeResult();
    for (let i = toasts.length - 1; i >= 0; i--) {
      const t = toasts[i]; t.t -= dt;
      if (t.t <= 0 && !t.out) { t.out = 1; t.node.classList.add('out'); t.t = calm() ? 0 : 0.22; }
      else if (t.t <= 0 && t.out) { t.node.remove(); toasts.splice(i, 1); }
    }
  }

  let lastState = '', lastCar = null, resized = true;
  function frame(dt) {
    if (!built) return;
    const st = SW.state, play = st === 'play';
    if (st !== lastState) { lastState = st; cls(hudRoot, 'on', play); if (tRoot) cls(tRoot, 'on', play); }
    if (!play) return;
    clock += dt;
    if (resized) { resized = false; measureMini(); big.size = 0; }
    tickTimers(dt);
    const v = playerView();
    updateHeat(); updateObjective(v); updateStatus(v, dt);
    if (clock - mini.last >= 0.1) { drawMini(clock - mini.last > 1 ? 0.1 : clock - mini.last); mini.last = clock; }
    if (mapOpen && clock - (big.last || 0) >= 0.2) { big.last = clock; drawBig(); }
    if (tRoot) {
      const car = !!(SW.player && SW.player.mode === 'car');
      if (car !== lastCar) { lastCar = car; touchRelease(); tc.car = car; cls(tRoot, 'is-car', car); show(D.tFoot, !car); show(D.tCar, car); }
    }
  }
  function reset() {
    if (!built) return;
    for (const k in timers) timers[k] = 0;
    toasts.forEach((t) => t.node.remove()); toasts.length = 0; subsQ.length = 0;
    show(D.hint, false); show(D.subs, false); show(D.banner, false); show(D.dist, false); show(D.cashPop, false); H.prompt(null); closeResult(); setMap(false);
    lastDistrict = null; lastHealth = null; lastHeat = { lvl: -1, state: '' };
    const P = SW.player; cashTarget = cashShown = P ? num(P.cash, SW.save.cash || 0) : (SW.save.cash || 0);
    mini.last = -1; touchRelease(); lastCar = null;
  }

  function init() {
    cssVars(); mapColours();
    document.documentElement.classList.toggle('sw-is-touch', !!SW.touch); calmClass();
    buildHud(); buildScreens(); if (SW.touch) buildTouch();
    built = true; buildCityImage();
    cls(hudRoot, 'touch', SW.touch);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', () => { resized = true; });
    const view = document.getElementById('view'); if (view) view.style.touchAction = 'none';
    reset();

    SW.on('state', (s) => {
      sub = null; if (s !== 'pause') subResume = false; base = s === 'title' || s === 'pause' || s === 'caught' || s === 'down' ? s : null;
      if (s !== 'play') { setMap(false); touchRelease(); if (resultOn) closeResult(); }
      renderScreens();
      if (s === 'play') { resized = true; const v = document.getElementById('view'); if (v) v.focus({ preventScroll: true }); }
    });
    SW.on('garage:worn', () => { if (sub === 'garage') drawGarage(); });
    SW.on('respawn', () => { timers.health = 0; lastHealth = null; });
    SW.on('heat:change', (lvl, old) => { if (lvl > (old || 0) && !calm() && D.heat.animate) D.heat.animate([{ transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
    SW.on('heat:lost', () => SW.mission && SW.mission.active && SW.mission.hot ? H.toast(T('You lost them. It still counts as a hot run'), 5) : H.toast(T('You lost them'), 3));
    SW.on('officer:quit', () => { if (SW.heat && SW.heat.level > 0) H.toast(T('The officer gave up'), 2.2); });
    SW.on('heat:spotted', () => { if (clock - lastSpotToast > 5) { lastSpotToast = clock; H.toast(T('Spotted by the Harbor Patrol'), 2.4); } });
    SW.on('mission:start', () => { closeResult(); toasts.forEach((t) => t.node.remove()); toasts.length = 0; });      // a new job: nothing left over from the last one
    SW.on('mission:start', (m) => H.banner((m && (m.title || m.id)) || T('New job'), m && m.giver ? T('Job from {who}', { who: m.giver }) : T('New job')));
    SW.on('mission:objective', () => { if (!calm() && D.obj.animate) D.obj.animate([{ transform: 'translateX(-10px)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
    SW.on('mission:done', (m, detail) => openResult(m, true, detail));
    SW.on('mission:fail', (m, why) => openResult(m, false, why));
    SW.on('cash', (amount, total) => {
      const a = num(amount, 0); cashTarget = num(total, cashTarget + a);
      if (a) { txt(D.cashPop, (a > 0 ? '+' : '−') + fmtCash(Math.abs(a))); cls(D.cashPop, 'neg', a < 0); show(D.cashPop, true); timers.cashPop = 2.2; restartAnim(D.cashPop); }
    });
    SW.on('veh:crash', (veh, other, speed) => { const P = SW.player; if (veh && P && (veh === P.vehicle || veh.driver === 'player') && num(speed, 0) > 8) flash(SW.sat((speed - 8) / 14) * 0.5 + 0.45); });
  }

  SW.system({ name: 'hud', order: 80, init: init, reset: reset, frame: frame });
})();
