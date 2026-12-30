/*
 * HUD (RP.HUD). The middle of the screen is for aiming: only the crosshair, hit feedback and the pointers (a guard noticing you, a
 * grenade, who hit you) go there. Everything else keeps to the edges, shows when it changes and then goes quiet. How it looks and
 * why: assets/screens/STYLE.md.
 *
 *   objective   top left: a line; its hint goes after a few seconds. Under it: H.meter(name, 0..1, warn); H.meter(null) takes them away
 *   map         bottom left (top left on phones), js/map.js draws the city, js/gps.js knows the way. The ring round it is a dial: health
 *               to the left, armour to the right (only when you wear any), breath at the bottom while you spend it. Beside it: the next
 *               turn, then the street and district when they change
 *   patrol      top right: how much City Patrol wants you (an arc of five) and what they know (RP.Police.clues, small pictures);
 *               under it Halcyon's and other guards' alert, then money when it changes
 *   weapon, speed   bottom right · feed: what you picked up · callout: under the crosshair, about what you just did
 *   talk        lower middle, the speaker's name first, on a dark plate; choices over it (js/talk.js runs them)
 *   wheel       Tab: eight slices on a computer; on a phone, every weapon you carry as a card to tap
 *
 *   H.card(kicker, title, place, s) · H.objective(text, sub) · H.interact (what E would do) · H.fade(fn): the picture goes dark, fn, and back
 *   H.dist(m) a distance in words · H.miles() · H.search() where they look for you { x, z, r } or null
 * RP.Police.clues, when there are any: [{ kind: 'car' | 'clothes' | 'face' | 'gun' | 'plate' | 'mask', color: '#hex', sure: true }]; .area { x, z, r }.
 *
 * Phones: the buttons are in index.html (#touch); H.buildTouch gives them their icons, moves the weapon into the weapon button, and shows
 * the one contextual button (#tUse) with what it would do.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, WP = RP.Weapons, TU = RP.TUNING, DEG = 180 / Math.PI;
  var H = RP.HUD = { seen: 1, line: true, choice: true, lastAction: 0, subs: [], calls: [], callT: 0, obj: { text: '', sub: '', hintT: 0, swapT: 0, next: null } };
  var $ = function (id) { return document.getElementById(id); };
  var t = RP.t, again = RP.again;   // words: see core.js. What the HUD is given is English, or a sentence RP.t put together
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // the page is only touched when something changed
  function txt(el, s) { s = String(s); if (el._t !== s) { el._t = s; el.textContent = s; } }
  function cls(el, c, on) { on = !!on; var k = '_c_' + c; if (el[k] !== on) { el[k] = on; el.classList.toggle(c, on); } }
  function css(el, k, v) { if (el['_s_' + k] !== v) { el['_s_' + k] = v; el.style.setProperty(k, v); } }

  H.icon = RP.Icons.svg;

  // ------------------------------------------------------------------ distances and speeds
  H.miles = function () { var u = RP.settings.units; return u === 'mi' || u !== 'km' && !(window.BackRoomLang && BackRoomLang.get && BackRoomLang.get() === 'es'); };
  H.dist = function (m) {
    if (H.miles()) { var ft = m * 3.281; if (ft < 1000) return (ft < 100 ? Math.max(10, Math.round(ft / 10) * 10) : Math.round(ft / 50) * 50) + ' ft'; m /= 1609.3; return (m < 10 ? m.toFixed(1) : Math.round(m)) + ' mi'; }
    if (m < 995) return (m < 100 ? Math.max(5, Math.round(m / 5) * 5) : Math.round(m / 50) * 50) + ' m'; m /= 1000; return (m < 10 ? m.toFixed(1) : Math.round(m)) + ' km';
  };
  H.search = function () { var q = RP.Police, A = RP.Alert; if (q && q.level > 0 && q.area) return q.area; return A.level > 0 && A.searchCentre ? { x: A.searchCentre.x, z: A.searchCentre.z, r: A.searchR } : null; };

  // A weapon's outline, side on, drawn once by the game's own renderer from the real model (with its fitted parts) and
  // kept as a picture. Long guns fill the width; smaller things keep some of their real size next to them.
  var guns = {}, IW = 512, IH = 192, gi = null, LEAST = { melee: 0.5, pistol: 0.46, smg: 0.7, throw: 0.26 };
  H.gunIcon = function (id, mods, soon, fresh) {
    var on = mods ? Object.keys(mods).filter(function (k) { return mods[k]; }).sort() : [], key = id + ':' + on.join('+');
    if (!fresh && guns[key] !== undefined) return guns[key];
    if (id === 'fists') return (guns[key] = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 0 64 24" fill="none" stroke="#eef0ec" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + RP.Icons.L.fist + '"/></svg>'));
    if (gunSheet && !on.length && !fresh) {   // the plain ones were drawn beforehand: tools/screens/guns.js
      if (!gunSheet.ok) return '';   // (on its way)
      if (gunSheet.at[id]) { var q = gunSheet.at[id], sc = document.createElement('canvas'); sc.width = gunSheet.w; sc.height = gunSheet.h; sc.getContext('2d').drawImage(gunSheet.img, -q[0] * gunSheet.w, -q[1] * gunSheet.h); return (guns[key] = sc.toDataURL()); }
    }
    var g = null; try { g = WP.model(id); } catch (e) {}
    if (!g) return (guns[key] = ''); g.userData.icon = id;
    if (on.length) WP.dress(g, mods);
    if (soon && RP.R.renderer.readRenderTargetPixelsAsync) {   // read back without making the page wait for the graphics card
      if (gi && gi.busy) return ''; draw(g); gi.busy = key; RP.R.renderer.readRenderTargetPixelsAsync(gi.rt, 0, 0, IW, IH, gi.px2).then(function () { gi.busy = null; if (guns[key] === undefined) guns[key] = cut(gi.px2); }, function () { gi.busy = null; });
      RP.R.renderer.setRenderTarget(gi.was); return '';
    }
    draw(g); RP.R.renderer.readRenderTargetPixels(gi.rt, 0, 0, IW, IH, gi.px); return (guns[key] = cut(gi.px));
  };
  function draw(g) {
    var id = g.userData.icon, r = RP.R.renderer;
    if (!gi) {
      gi = { rt: new T.WebGLRenderTarget(IW, IH), sc: new T.Scene(), cam: new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10), px: new Uint8Array(IW * IH * 4), px2: new Uint8Array(IW * IH * 4), busy: null, was: null, cc: new T.Color(), cv: document.createElement('canvas') };
      gi.sc.overrideMaterial = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide }); gi.cv.width = IW; gi.cv.height = IH;
    }
    gi.sc.add(g); g.updateMatrixWorld(true);
    var box = new T.Box3().setFromObject(g), s = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
    var wide = Math.max(s.z, s.y * IW / IH, LEAST[WP.DEFS[id].cat] || 0) * 1.05, cam = gi.cam;
    cam.left = -wide / 2; cam.right = wide / 2; cam.top = wide / 2 * IH / IW; cam.bottom = -cam.top; cam.updateProjectionMatrix();
    cam.position.set(c.x - 5, c.y, c.z); cam.lookAt(c.x, c.y, c.z); cam.updateMatrixWorld(true);
    var ca = r.getClearAlpha(), was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate; r.getClearColor(gi.cc); r.shadowMap.autoUpdate = false;
    r.setRenderTarget(gi.rt); r.setClearColor(0, 0); r.clear(); r.render(gi.sc, cam);
    r.setRenderTarget(was); gi.was = was; r.setClearColor(gi.cc, ca); r.shadowMap.autoUpdate = auto; gi.sc.remove(g);
  }
  function cut(px) {   // its alpha, in chalk
    var x = gi.cv.getContext('2d'), im = x.createImageData(IW, IH), d = im.data;
    for (var j = 0; j < IH; j++) for (var i = 0; i < IW; i++) { var o = (j * IW + i) * 4; d[o] = 238; d[o + 1] = 240; d[o + 2] = 236; d[o + 3] = px[((IH - 1 - j) * IW + i) * 4 + 3]; }
    x.putImageData(im, 0, 0);
    // drawn again a little smaller so its edge is smooth
    var cv = document.createElement('canvas'); cv.width = IW / 2; cv.height = IH / 2; var y = cv.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(gi.cv, 0, 0, IW / 2, IH / 2);
    return cv.toDataURL('image/png');
  };
  H.warmIcons = function () {};   // (main.js still asks; the sheet needs no warming)
  var gunSheet = {};
  fetch('assets/screens/guns.json').then(function (r) { return r.json(); }).then(function (o) { var m = new Image(); m.onload = function () { gunSheet.at = o.at; gunSheet.w = o.w; gunSheet.h = o.h; gunSheet.img = m; gunSheet.ok = true; }; m.onerror = function () { gunSheet = null; }; m.src = 'assets/screens/guns.webp'; }, function () { gunSheet = null; });

  // ------------------------------------------------------------------ set-up
  H.init = function () {
    var e = H.el = {};
    ['hud', 'cross', 'hitmark', 'dmgDir', 'aware', 'awS1', 'awS2', 'nades', 'tl', 'objective', 'objMark', 'alert', 'card', 'bl', 'minimap', 'stealthTag', 'feed', 'br', 'wName', 'wIcon', 'wAmmo', 'wMag', 'wRes', 'wThrow', 'wThrowI', 'wThrowN', 'wLoad', 'speed', 'prompt', 'subs', 'callout', 'wheel', 'hurt', 'tUse', 'by', 'way', 'here', 'meters', 'tr', 'patrol', 'clues', 'purse', 'choice', 'dip'].forEach(function (id) { e[id] = $(id); });
    H.mm = e.minimap.getContext('2d'); H.sp = e.speed.getContext('2d');
    window.addEventListener('resize', scale); scale(); prefs(); RP.on('setting', function () { scale(); prefs(); });
    // the hit marker pops (scales in, then fades): white for a hit, gold for a head shot, red for the last one
    RP.on('hitmark', function (k) {
      var hm = e.hitmark; hm.className = ''; void hm.offsetWidth; hm.className = 'on ' + k;
      clearTimeout(H._hm); H._hm = setTimeout(function () { hm.className = ''; }, k === 'kill' ? 340 : 240);
      RP.Audio.ui(k === 'kill' || k === 'head' ? k : 'hit'); RP.haptic(k === 'kill' || k === 'head' ? k : 'hit'); H.lastAction = RP.G.time;
    });
    RP.on('sub', function (text, dur) {
      if (RP.settings.subtitles === false) return; for (var i = 0; i < H.subs.length; i++) if (H.subs[i].text === text) { H.subs[i].t = Math.max(H.subs[i].t, dur || 2.5); return; }   // two guards saying the same line at once show it once
      if (H.lineNow && !/^Radio/.test(text)) return;                               // (somebody of the story is talking: shouts can be heard, not read)
      H.subs.push({ text: text, t: dur || 2.5 }); if (H.subs.length > (RP.touch ? 1 : 2)) H.subs.shift(); renderSubs();
    });
    RP.on('line', function (l) { H.lineNow = l; if (l) H.subs = []; renderSubs(); });
    RP.on('choice', choice);
    RP.on('toast', feed);
    RP.on('callout', callout); H.el.count = document.getElementById('count');
    RP.on('hurt', function (p, info) {
      H.lastAction = RP.G.time; H.hurtK = Math.min(0.75, (H.hurtK || 0) + 0.4);
      if (info && info.from && info.from.pos) { var a = Math.atan2(info.from.pos.x - p.pos.x, info.from.pos.z - p.pos.z) - RP.Cam.yaw; H.dmgArc(a); }
    });
    RP.on('shot', function () { H.lastAction = RP.G.time; });
    RP.on('street', here); RP.on('district', here); RP.on('room', here); RP.on('cash', cash); RP.on('nocash', function () { cash(0); feed('Not enough money'); });
    RP.on('heat', function (l, was) { H.heatT = 3; if (l > (was || 0)) RP.Audio.ui('objective'); });
    buildPatrol(); buildWheel();
    if (RP.touch) H.buildTouch();
    words(); document.addEventListener('backroom:lang', words);
  };
  // the HUD is data-noi18n (much of it is written every frame), so it says its own words again when the language changes
  function words() {
    var e = H.el, o = H.obj, p = RP.G.player;
    txt(e.stealthTag, t('Sneaking')); txt(e.objective.children[0], t(H.obj && H.obj.lead ? 'Next job' : 'New objective')); txt(e.objective.children[1], again(o.text)); txt(e.objective.children[2], H.keyed(o.sub)); snug(); H._rects = null;
    (H.cardWas || []).forEach(function (w, i) { txt(e.card.children[i], again(w)); });
    renderSubs(); if (H.callWas) txt(e.callout, again(H.callWas)); Array.prototype.forEach.call(e.feed.children, function (d) { d.textContent = again(d._k) + (d._n > 1 ? '  x' + d._n : ''); });
    if (H.interact) H.interact = again(H.interact); here(); H._pr = null; H._cl = null; H._spd = null; H._way = null; Object.keys(H.metre || {}).forEach(function (k) { H.metre[k].el.firstChild.textContent = again(k); });
    if (p && RP.G.running) { txt(e.wName, t(RP.Player.def(p).name)); H.update(0, p); }
  }
  // the size of everything: drawn for a window 900 px high, larger on higher ones (js/main.js), times what Settings say
  function scale() { var s = M.clamp(window.innerHeight / 900, 1, 1.6), k = +RP.settings.hudScale || 1; RP.uiScale = RP.touch ? 1 : Math.min(s * k, window.innerWidth / 1100 * 1.25); document.documentElement.style.setProperty('--ui', RP.uiScale.toFixed(3)); measure(); }
  function prefs() { var S = RP.settings, b = document.body; b.setAttribute('data-hud', S.hud || 'full'); b.setAttribute('data-sub', S.subSize || 'm'); b.classList.toggle('bare', S.subBack === false); H._way = H._spd = null; if (H.el.objective) H._rects = null; }
  // the canvases' own pixels, and the corners the goal's marker steps round
  function fit(cv) { var w = parseFloat(getComputedStyle(cv).width) || 160, h = parseFloat(getComputedStyle(cv).height) || 120, k = (RP.uiScale || 1) * Math.min(2, window.devicePixelRatio || 1); w = Math.round(w * k); h = Math.round(h * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return k; }
  function measure() { H._rects = null; snug(); H.mmK = fit(H.el.minimap); H.spK = fit(H.el.speed); H._spd = null; patch.s = 0; next = null; }
  // a mission starts (or starts again): nothing of the last one stays on screen
  H.reset = function () { H.countT = 0; if (H.el.count) H.el.count.classList.remove('on');
    var e = H.el;
    H.subs = []; renderSubs(); e.feed.textContent = ''; e.dmgDir.textContent = '';
    H.obj = { text: '', sub: '', hintT: 0, swapT: 0, next: null }; H.lineNow = null; renderSubs(); H.meter(null); H.hereT = 0; H.cashT = 0; H.heatT = 0; choice(null); cls(e.dip, 'on', false);
    ['on', 'new', 'done', 'calm'].forEach(function (c) { cls(e.objective, c, false); });
    cls(e.card, 'on', false); cls(e.callout, 'on', false); cls(e.alert, 'on', false);
    H.cardT = H.callT = H.lostT = 0; H.calls = []; H._al = 0; H.interact = null; H.hurtK = 0; H._wKey = null; H.lastAction = -99; H.seen = 0; H.hpLag = null; H.span = null;
    H.wheelPick = {}; if (H.wheelOn) H.closeWheel(false);
  };

  // ------------------------------------------------------------------ words
  // A hint can be written once for everyone, or as { keys, pad, touch } when what you press is part of it
  H.say = function (s) { if (!s || typeof s === 'string') return s || ''; return (RP.In.lastDevice === 'touch' || RP.touch && RP.In.lastDevice !== 'pad' ? s.touch : RP.In.lastDevice === 'pad' ? s.pad : s.keys) || s.keys || ''; };
  // the job's words in lines of about one length, and their plate no wider than the longest: once, when the words change or the window does
  var range = document.createRange();
  function snug() {
    var e = H.el.objective, i, j, b, w, L, k; if (!e) return; for (i = 1; i < 3; i++) e.children[i].style.width = '';
    for (i = 1; i < 3; i++) { b = e.children[i]; if (!b.offsetWidth || !b.firstChild) continue; range.selectNodeContents(b); L = range.getClientRects(); k = b.getBoundingClientRect().width / b.offsetWidth || 1; w = 0; for (j = 0; j < L.length; j++) w = Math.max(w, L[j].width); if (L.length > 1) b.style.width = Math.ceil(w / k + 0.5) + 'px'; }
  }
  // '{switch}' in the words under a job is the key or button that does it here, whatever the player has put it on
  H.keyed = function (s) { var pad = RP.In.lastDevice === 'pad'; return again(s || '').replace(/\{(\w+)\}/g, function (m, a) { return pad && a === 'horn' ? RP.In.padName(10) : t(RP.In.label(a, pad)) || m; }); };
  // a low window: the job's title goes under the goal's plate, never behind it (22: the line over a new goal, which may still be sliding open)
  function under() {
    var c = H.el.card, e = H.el.objective, d; c.style.marginTop = ''; if (RP.touch || !e.classList.contains('on')) return;
    d = e.offsetParent.offsetTop + e.offsetTop + e.offsetHeight - parseFloat(getComputedStyle(e).paddingTop) + (e.classList.contains('new') ? 22 : 0) + 20 - c.offsetTop; if (d > 0) c.style.marginTop = d + 'px';
  }
  function setObjective(text, sub, lead) {
    var o = H.obj, e = H.el.objective, raw = sub; sub = H.say(raw); o.lead = !!lead; if (text) txt(e.children[0], t(lead ? 'Next job' : 'New objective'));
    o.text = text; o.raw = raw; o.sub = sub; o.next = null; o.hintT = 9;
    if (text) { txt(e.children[1], again(text)); txt(e.children[2], H.keyed(sub)); }   // (nothing next: the last words fade away as they stand)
    cls(e, 'done', false); if (text) cls(e, 'calm', false); cls(e, 'on', !!text); cls(e, 'new', !!text); if (text) snug(); H._rects = null; if (H.cardT > 0) under();
  }
  H.objective = function (text, sub) {
    var o = H.obj, e = H.el.objective, raw = sub; text = text || ''; sub = H.say(raw);
    if (text === (o.next ? o.next.text : o.text)) {   // the same job, a new count: show the line under it again for a moment
      if (o.next) o.next.sub = raw; else if (sub !== o.sub) { o.raw = raw; o.sub = sub; txt(e.children[2], H.keyed(sub)); o.hintT = Math.max(o.hintT, 5); cls(e, 'calm', false); snug(); }
      return;
    }
    if (o.text && text && !o.lead) { o.next = { text: text, sub: raw }; o.swapT = 1; cls(e, 'done', true); cls(e, 'new', false); cls(e, 'calm', true); }   // tick the old one first
    else setObjective(text, raw);
  };
  // between jobs: what the way on the small map leads to, once, a little after a job (or after coming back to the game)
  function lead(dt) {
    var o = H.obj, R = RP.Marks.route, m; if (RP.Run.cur) { H.leadT = 0; return; }
    if (o.lead && o.text && (o.hintT <= 0 || !R || R.indexOf('job.'))) { o.text = o.sub = o.raw = ''; o.hintT = 0; cls(H.el.objective, 'on', false); return; }
    if (!(H.leadT > 0) || (H.leadT -= dt) > 0) return; m = R && !R.indexOf('job.') && RP.Marks.all[R]; if (!m || o.text) return;
    setObjective(m.name, 'Follow the orange way, or look around first: it will wait.', true);
  }
  // the keyboard put down for a gamepad (or back): a hint that names a button names the new one
  function newDevice() {
    H._dev = RP.In.lastDevice; var o = H.obj; if (!o.raw || typeof o.raw === 'string') return;
    o.sub = H.say(o.raw); txt(H.el.objective.children[2], H.keyed(o.sub)); o.hintT = Math.max(o.hintT, 6); cls(H.el.objective, 'calm', false); snug();
  }
  var ended = ''; RP.on('mission', function (id, what) { ended = what === 'done' ? id : ''; if (what === 'done' || what === 'quit') H.leadT = 11; });
  H.card = function (kicker, title, place, secs) {
    var c = H.el.card; H.cardWas = [kicker || '', title || '', place || '']; H.cardWas.forEach(function (w, i) { txt(c.children[i], again(w)); });
    c.children[3].innerHTML = ended ? RP.Menu.medals(ended) : ''; cls(c, 'done', !!ended); ended = '';   // (a job that is done shows its medals, at the wheel as well)
    cls(c, 'on', true); H.cardT = secs || 5; under();
  };
  function renderSubs() {
    H._rects = null;   // (the arrow over the goal keeps off the subtitles)
    var l = H.lineNow, L = l && RP.settings.subtitles !== false ? [[l.name, l.text, l.via, l.who]] : H.subs.map(function (s) { var i = s.text.indexOf(': '), who = i > 0 && i < 18 ? s.text.slice(0, i) : ''; return [who && again(who), again(who ? s.text.slice(i + 2) : s.text)]; });
    H.el.subs.innerHTML = L.map(function (s) { return '<div' + (s[3] === 'mara' || s[3] === 'jonah' ? ' class="' + s[3] + '"' : '') + '>' + (s[0] ? '<b>' + (s[2] && s[2] !== 'tape' ? RP.Icons.svg(s[2] === 'radio' || s[2] === 'loud' ? 'horn' : 'phone') : '') + esc(s[0]) + '</b> ' : '') + '<span>' + esc(s[1]) + '</span></div>'; }).join('');
  }
  // ---- an answer to give: 1 to 4, the cross of a gamepad, or a tap. js/talk.js counts the time and takes the keys
  var CROSS = ['left', 'up', 'right', 'down'];
  function choice(c) {
    var b = H.el.choice; H.ask = c; cls(b, 'on', !!c); if (!c) return; var pad = RP.In.lastDevice === 'pad';
    b.innerHTML = '<i' + (c.time ? '' : ' hidden') + '><u></u></i>' + c.opts.map(function (t, i) { return '<button type="button" data-no-ad-refresh>' + (RP.touch && !pad ? '' : '<kbd class="' + (pad ? 'pad ' + CROSS[i] : '') + '">' + (pad ? RP.Icons.svg('go') : i + 1) + '</kbd>') + '<span>' + esc(t) + '</span></button>'; }).join('');
    Array.prototype.forEach.call(b.querySelectorAll('button'), function (q, i) { q.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); RP.Talk.pick(i); }); });
  }
  // ---- how much of something there is, or how long is left: a ruler of 24 ticks under the objective
  H.meter = function (name, v, warn) {
    var L = H.metre || (H.metre = {}), m, k; if (name == null) { for (k in L) L[k].el.remove(); H.metre = {}; return; }
    if (v == null) { if (L[name]) { L[name].el.remove(); delete L[name]; } return; }
    m = L[name]; if (!m) { m = L[name] = { el: document.createElement('div') }; m.el.innerHTML = '<span></span><i><u></u></i>'; m.el.firstChild.textContent = again(name); H.el.meters.appendChild(m.el); }
    css(m.el.lastChild.firstChild, 'width', (Math.round(M.clamp(v, 0, 1) * 24) / 24 * 100).toFixed(2) + '%'); cls(m.el, 'warn', warn);
  };
  H.fade = function (fn) {
    var d = H.el.dip; if (RP.test && !RP.live) { if (fn) fn(); return; } cls(d, 'on', true); clearTimeout(H._dip); H._dark = true; H._dip = setTimeout(function () { H._dark = false; try { if (fn) fn(); } finally { H._dip = setTimeout(function () { cls(d, 'on', false); }, 160); } }, 420);
  };
  H.fading = function () { return !!H._dark; };   // it is going dark, and what comes behind the dark hasn't happened yet
  // ---- the start of a race, big and in the middle: RP.HUD.count(3), (2), (1), then (0) for Go!
  H.count = function (n) {
    var e = H.el.count; if (!e) return; n = Math.max(0, Math.round(n)); e.textContent = n ? String(n) : RP.t('Go!'); e.classList.toggle('go', !n); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); H.countT = n ? 1.05 : 0.9; RP.Audio.ui(n ? 'tick' : 'objective');
  };
  // ---- where you are, when it changes; money, when it changes
  var hereWas = '';
  function here() {   // (not in a room: said when you come out of it, if it is another street by then)
    if (RP.Rooms && RP.Rooms.here) { H.hereT = 0; return; } var S = RP.Gps, h = H.el.here, d = S.district ? t(S.district) : '', a = S.nice(S.street); if (!a && !d) return; txt(h.children[0], a || d); txt(h.children[1], a ? d : ''); if (a + d !== hereWas) { hereWas = a + d; H.hereT = 4.5; }
  }
  function money(n) { return (n < 0 ? '\u2212$' : '$') + Math.abs(n).toLocaleString('en-US'); }
  function cash(n) { var b = H.el.purse; txt(b.children[0], money(RP.Cash.n)); H.cashT = 5; H.cashN = (H.cashT0 > 0 ? H.cashN || 0 : 0) + n; H.cashT0 = 3.2; txt(b.children[1], H.cashN ? (H.cashN > 0 ? '+' : '') + money(H.cashN) : ''); cls(b.children[1], 'out', H.cashN < 0); }
  function callout(text) { H.callWas = text; txt(H.el.callout, again(text)); cls(H.el.callout, 'on', true); H.callT = 1.8; }
  function feed(text) {
    if (RP.touch) { if (H.calls.indexOf(text) < 0 && H.calls.length < 4) H.calls.push(text); return; }   // a phone has one place for messages: they take turns there
    var f = H.el.feed, last = f.lastChild, d;
    if (last && last._k === text && !last._out) { last._n++; last.textContent = again(text) + '  x' + last._n; d = last; clearTimeout(d._a); clearTimeout(d._b); }
    else { d = document.createElement('div'); d._k = text; d._n = 1; d.textContent = again(text); f.appendChild(d); while (f.children.length > 4) f.removeChild(f.firstChild); }
    d._a = setTimeout(function () { d._out = true; d.className = 'out'; }, 2600); d._b = setTimeout(function () { d.remove(); }, 3000);
  }
  H.dmgArc = function (a) {
    var d = document.createElement('div'); d.className = 'arc'; d.style.transform = 'rotate(' + (-a * DEG) + 'deg)';
    H.el.dmgDir.appendChild(d); setTimeout(function () { d.remove(); }, 1200);
  };
  // the key or button for an action, as it is set now (js/input.js)
  var KEYS = { fire: 'Click', interact: 'E', enter: 'F', cover: 'Q', jump: 'Space', reload: 'R', phone: 'T' }, PADS = { fire: 'RT', interact: 'Y', enter: 'Y', cover: 'RB', jump: 'A', reload: 'X', phone: '↑' };
  function keyCap(a) { var pad = RP.In.lastDevice === 'pad', n = RP.In.label ? RP.In.label(a, pad) : pad ? PADS[a] : KEYS[a]; return '<kbd' + (pad ? ' class="pad"' : '') + '>' + esc(t(n || '')) + '</kbd>'; }
  H.keyCap = keyCap;
  function touched() { var n = RP.In.now, k; for (k in n) if (n[k]) return true; return false; }

  // ------------------------------------------------------------------ the weapon wheel
  function owned(p, cat) { return WP.byCat(cat).filter(function (id) { return p.inv[id]; }); }
  function rounds(p, id) { var d = WP.DEFS[id], v = p.inv[id]; return !d || d.melee || !v ? '' : d.cat === 'throw' ? 'x' + v.reserve : v.mag + ' / ' + v.reserve; }
  function polar(r, a) { return [(r * Math.cos(a)).toFixed(2), (r * Math.sin(a)).toFixed(2)]; }
  function buildWheel() {
    var w = H.el.wheel; H.wheelPick = {};   // the weapon remembered in each category
    if (RP.touch) {
      w.className = 'cards'; w.innerHTML = '<div class="wtop"><b>Weapons</b><button class="btn" id="wDrop" data-no-ad-refresh></button><button class="btn" id="wClose" data-no-ad-refresh>Close</button></div><div class="wgrid"></div>';
      $('wClose').onclick = function () { H.closeWheel(false); };
      $('wDrop').onclick = function () { var p = RP.G.player; H.closeWheel(false); if (p && p.cur !== 'fists') RP.Items.playerDrop(p, p.cur); };
      return;
    }
    var svg = '', html = '', h = 21.6 / DEG;
    WP.CATS.forEach(function (c, i) {
      var a = (i * 45 - 90) / DEG, p0 = polar(97, a - h), p1 = polar(97, a + h), p2 = polar(47, a + h * 0.97), p3 = polar(47, a - h * 0.97), m = polar(37.5, a);
      svg += '<path data-cat="' + c + '" d="M' + p0 + ' A97 97 0 0 1 ' + p1 + ' L' + p2 + ' A47 47 0 0 0 ' + p3 + ' Z"/>';
      html += '<div class="ws" data-cat="' + c + '" style="left:' + (50 + m[0] * 0.943) + '%;top:' + (50 + m[1] * 0.943) + '%"><img alt=""><span></span><u></u></div>';
    });
    w.innerHTML = '<div class="wring"><svg viewBox="-106 -106 212 212"><circle r="46.2" class="hub"/>' + svg + '<circle class="tk" r="101" pathLength="100" stroke-dasharray=".18 .82" stroke-dashoffset=".09"/><g class="ix"><path d="M0 -99l-3.4 -6.500h6.800z"/></g></svg>' + html + '<div class="wmid"></div></div>';
    H.wPaths = w.querySelectorAll('path'); H.wSlots = w.querySelectorAll('.ws'); H.wMid = w.querySelector('.wmid'); H.wIx = w.querySelector('.ix');
    H.wPaths.forEach(function (b) {   // a mouse that isn't captured can point and click
      b.addEventListener('mouseenter', function () { if (!RP.In.locked) H.wheelSel = b.getAttribute('data-cat'); });
      b.addEventListener('click', function () { H.wheelSel = b.getAttribute('data-cat'); H.closeWheel(true); });
    });
  }
  H.openWheel = function (p) {
    if (H.wheelOn || !p.alive) return;
    H.wheelOn = true; p.wheelOpen = true; H.wheelVec = { x: 0, y: 0 }; H.wheelT = performance.now(); H.wheelCat = null;
    var cat = WP.DEFS[p.cur].cat; H.wheelSel = cat; H.wheelPick[cat] = p.cur; H.wheelPick.throw = p.throwId;
    H.el.wheel.classList.add('on'); RP.G.scale = 0.25; RP.Audio.ui('tick');
    if (RP.touch) cards(p); else H.renderWheel(p);
  };
  H.closeWheel = function (apply) {
    if (!H.wheelOn) return;
    var p = RP.G.player;
    H.wheelOn = false; if (p) p.wheelOpen = false; H.el.wheel.classList.remove('on'); RP.G.scale = 1;
    if (apply && p && H.wheelSel) take(p, H.wheelPick[H.wheelSel] || owned(p, H.wheelSel)[0]);
  };
  function take(p, id) {
    if (!id || !p.inv[id]) return;
    if (WP.DEFS[id].cat === 'throw') { p.throwId = id; feed(t('{w} ready', { w: t(WP.DEFS[id].name) })); } else RP.Player.equip(p, id);
  }
  // phones: everything you carry, one tap each
  function cards(p) {
    var g = H.el.wheel.querySelector('.wgrid'), html = '';
    WP.CATS.forEach(function (c) {
      owned(p, c).forEach(function (id) {
        var on = id === p.cur || id === p.throwId, n = rounds(p, id);
        html += '<button class="wcard' + (on ? ' sel' : '') + (WP.DEFS[id].cat === 'throw' && !p.inv[id].reserve ? ' empty' : '') + '" data-id="' + id + '" data-no-ad-refresh><img alt="" src="' + H.gunIcon(id, p.inv[id].mods) + '"><b>' + esc(t(WP.DEFS[id].name)) + '</b><span>' + n + '</span></button>';
      });
    });
    g.innerHTML = html;
    g.querySelectorAll('.wcard').forEach(function (b) { b.onclick = function () { var q = RP.G.player; H.closeWheel(false); if (q) take(q, b.getAttribute('data-id')); }; });
    var dr = $('wDrop'); dr.hidden = p.cur === 'fists'; dr.textContent = t('Drop the {w}', { w: t(WP.DEFS[p.cur].name) });
  }
  H.stepWheel = function (p) {
    var I = RP.In;
    // (taken, not just read: a press stays on the list until the next simulation step, several frames away in slow motion)
    if (I.take('wheel')) { if (H.wheelOn && RP.touch) H.closeWheel(false); else H.openWheel(p); }
    if (!H.wheelOn) return;
    if (!p.alive) { H.closeWheel(false); return; }
    if (RP.touch) return;
    // let go at once without pointing anywhere: the weapon you had before
    if (I.released('wheel')) { if (performance.now() - H.wheelT < 220 && H.wheelSel === WP.DEFS[p.cur].cat && p.inv[p.prevW]) { H.closeWheel(false); take(p, p.prevW); } else H.closeWheel(true); return; }
    // pick by pointer or stick direction
    var v = H.wheelVec;
    v.x += I.look.x * 18; v.y += I.look.y * 18;
    if (Math.abs(I.move.x) + Math.abs(I.move.y) > 0.5 && I.pad) { v.x = I.move.x; v.y = -I.move.y; }
    var L = Math.hypot(v.x, v.y);
    if (L > 1) { v.x /= L; v.y /= L; }
    if (L > 0.5) {
      var a = (Math.atan2(v.y, v.x) * DEG + 90 + 360 + 22.5) % 360, sel = WP.CATS[Math.floor(a / 45) % 8];
      if (sel !== H.wheelSel) { H.wheelSel = sel; RP.Audio.ui('tick'); }
    }
    // scroll goes through the weapons of the slice
    if (I.wheel) {
      var list = owned(p, H.wheelSel);
      if (list.length > 1) { var i = list.indexOf(H.wheelPick[H.wheelSel]); H.wheelPick[H.wheelSel] = list[(i + (I.wheel > 0 ? 1 : -1) + list.length) % list.length]; RP.Audio.ui('tick'); }
    }
    H.renderWheel(p);
  };
  H.renderWheel = function (p) {
    for (var i = 0; i < H.wSlots.length; i++) {
      var s = H.wSlots[i], cat = s.getAttribute('data-cat'), list = owned(p, cat), sel = cat === H.wheelSel;
      if (!H.wheelPick[cat] || list.indexOf(H.wheelPick[cat]) < 0) H.wheelPick[cat] = list[0];
      var id = H.wheelPick[cat], src = id ? H.gunIcon(id, p.inv[id].mods, true) : '';
      if (s._src !== src) { s._src = src; s.firstChild.style.visibility = src ? '' : 'hidden'; if (src) s.firstChild.src = src; }
      txt(s.children[1], id ? rounds(p, id) : t(WP.CAT_NAMES[cat])); txt(s.lastChild, list.length > 1 ? list.map(function (q) { return q === id ? '\u25cf' : '\u25cb'; }).join('') : '');
      cls(s, 'empty', !id); cls(s, 'sel', sel); cls(H.wPaths[i], 'sel', sel); cls(H.wPaths[i], 'empty', !id); if (sel) css(H.wIx, 'transform', 'rotate(' + i * 45 + 'deg)');
    }
    var pick = H.wheelPick[H.wheelSel], d = pick && (p.inv[pick].mods ? WP.eff(pick, p.inv[pick].mods) : WP.DEFS[pick]), html;
    if (!d) html = '<small>' + esc(t(WP.CAT_NAMES[H.wheelSel])) + '</small><b>' + t('None') + '</b>';
    else {
      var bars = d.melee ? [['Damage', d.dmg / 50], ['Reach', d.reach / 1.8], ['Speed', d.speed / 1.3]] : d.cat === 'throw' ? [['Damage', d.dmg / 160], ['Radius', d.radius / 7]] :
        [['Damage', Math.min(1, d.dmg * (d.pellets || 1) / 120)], ['Fire rate', Math.min(1, d.rpm / 850)], ['Accuracy', 1 - Math.min(1, d.spread[1] / 5)], ['Range', Math.min(1, (d.range[1] || 120) / 250)]];
      html = '<small>' + esc(t(WP.CAT_NAMES[d.cat])) + '</small><b>' + esc(t(d.name)) + '</b>' + bars.map(function (b) { return '<div class="bar"><span>' + t(b[0]) + '</span><i><u style="width:' + Math.round(M.clamp(b[1], 0.05, 1) * 100) + '%"></u></i></div>'; }).join('') + (owned(p, H.wheelSel).length > 1 ? '<em>' + t('Scroll for the next') + '</em>' : '');
    }
    if (H.wMid._h !== html) { H.wMid._h = html; H.wMid.innerHTML = html; }
  };

  // ------------------------------------------------------------------ phone buttons
  // could you change over to the other of the two right now? (RP.Switch says no by itself; this is only for what is offered)
  H.maySwap = function () { var S = RP.Switch, p = RP.G.player, w; if (!S || !S.ask || !p || !p.alive || S.busy || RP.Alert.level > 0) return false; w = p.who === 'mara' ? 'jonah' : 'mara'; return !RP.Run.cur || !!(S.may && (S.mate && S.mate.who === w || RP.Talk.as && RP.Talk.as[w])); };
  H.buildTouch = function () {
    document.querySelectorAll('#touch [data-ic]').forEach(function (b) { b.innerHTML = H.icon(b.getAttribute('data-ic')) + (b.getAttribute('data-word') ? '<i>' + b.getAttribute('data-word') + '</i>' : ''); });
    var e = H.el, w = $('tWheel'); w.appendChild(e.wIcon); w.appendChild(e.wAmmo); w.appendChild(e.wLoad); $('tThrow').appendChild(e.wThrowN);
    $('tl').appendChild(e.by);
    // a tap on the objective brings its hint back (the touch layer lies over it, so the tap is looked for there)
    $('touch').addEventListener('touchstart', function (ev) {
      var t = ev.changedTouches[0], r = e.objective.getBoundingClientRect();
      if (t.clientX > r.left && t.clientX < r.right && t.clientY > r.top - 8 && t.clientY < r.bottom + 8) { H.obj.hintT = 6; cls(e.objective, 'calm', false); }
    }, { passive: true });
    H.tb = {}; ['tReload', 'tCover', 'tStealth', 'tThrow', 'tFire', 'tAim', 'tMelee', 'tWheel', 'tSwitch', 'tHorn'].forEach(function (id) { H.tb[id] = $(id); });
  };
  // the one contextual button: what it would do is written on it
  // (one that has to be kept down says so, and fills up while the thumb is on it)
  function useButton(act, text, hold) {
    var b = H.el.tUse, on = !!text, h = on && hold ? t('Hold') : ''; if (!b) return;
    if (b._hold !== h) { b._hold = h; if (h) b.setAttribute('data-hold', h); else b.removeAttribute('data-hold'); } if (h) css(b, '--h', (RP.Use.held || 0).toFixed(3));
    if (on) { txt(b, text); if (b._act !== act) { b._act = act; b.setAttribute('data-act', act); } }
    if (H._use !== on) { H._use = on; b.classList.toggle('show', on); document.body.classList.toggle('use', on); }
    // (some say so much that they need two lines or three: the talk over it makes room, game.css --uh)
    if (on && (b._said !== text || b._saidH !== h)) { b._said = text; b._saidH = h; document.body.style.setProperty('--uh', b.offsetHeight + 'px'); document.body.style.setProperty('--uw', b.offsetWidth + 'px'); }
  }
  window.addEventListener('resize', function () { if (H.el && H.el.tUse) H.el.tUse._said = null; });

  // ------------------------------------------------------------------ every frame
  var _mz = new T.Vector3(), _md = new T.Vector3(), _om = new T.Vector3();
  H.update = function (dt, p) {
    var e = H.el, d = RP.Player.def(p), inv = p.inv[p.cur], A = RP.Alert, i;
    // ---- the red edge: what is left of the last hit's pulse, or the standing warning under 40 health
    H.hurtK = Math.max(0, (H.hurtK || 0) - dt * 1.6);
    var low = p.alive ? M.clamp((40 - p.hp) / 40, 0, 1) * (0.62 + 0.14 * Math.sin(RP.G.time * 4.2)) : 0.8;
    // with the HDR frame path the edge is drawn in its final pass (darker, redder and drained of colour near death,
    // after Midnight Ops); on Low it is this page's red ring
    if (RP.R.post) { RP.R.hurt = H.hurtK; RP.R.low = low; } else css(e.hurt, 'opacity', Math.max(H.hurtK, low).toFixed(2));
    // ---- crosshair: shown when aiming or firing; the gap is the real cone of fire
    var showX = (p.aiming || p.hipT > 0.6 || (p.cover && p.cover.blind)) && !d.melee && !RP.Cam.scoped && p.alive;
    var spread = d.spread ? RP.Player.spreadOf(p, d) : 1;
    var gap = Math.max(3, (Math.tan(spread * Math.PI / 180) / Math.tan(RP.R.camera.fov * Math.PI / 360) * window.innerHeight * 0.5 + 3) / (RP.uiScale || 1));   // CSS px inside the scaled HUD
    css(e.cross, '--gap', gap.toFixed(1) + 'px');
    cls(e.cross, 'on', showX); cls(e.cross, 'enemy', H.overEnemy); cls(e.cross, 'lock', RP.Cam.lock); cls(e.cross, 'blocked', H.blocked && showX);
    if (H._sc !== !!RP.Cam.scoped) { H._sc = !!RP.Cam.scoped; document.body.classList.toggle('scoped', H._sc); }
    // ---- weapon: its outline and rounds; gone after a few quiet seconds (phones keep it, it is a button)
    var key = p.cur + (inv.mods ? JSON.stringify(inv.mods) : '');
    if (key !== H._wKey) { var had = H._wKey; H._wKey = key; H._wIcon = null; txt(e.wName, t(d.name)); if (had) { H.nameT = 2.5; H.lastAction = RP.G.time; } }   // (not for the one you start with)
    if (H.nameT > 0) H.nameT -= dt; cls(e.wName, 'on', H.nameT > 0 || p.aiming);
    cls(e.wAmmo, 'none', d.melee);
    if (!d.melee) { txt(e.wMag, inv.mag); txt(e.wRes, inv.reserve); cls(e.wAmmo, 'low', inv.mag <= Math.ceil(d.mag * 0.25)); cls(e.wAmmo, 'out', inv.mag === 0); }
    var rl = p.reload && !d.melee ? (p.reload.type === 'shell' ? (inv.mag + p.reload.t / (p.reload.per || 0.5)) / d.mag : p.reload.t / p.reload.dur) : 0;
    css(e.wLoad, 'transform', 'scaleX(' + M.clamp(rl, 0, 1).toFixed(3) + ')');
    var tw = p.inv[p.throwId], tn = tw ? tw.reserve : 0;
    // (a picture may be a moment away: asked for again until it is there. Reading one back at once would wait for everything the card still has to do)
    if (H._wIcon === null) { var ps = H.gunIcon(p.cur, inv.mods, true); if (ps) { H._wIcon = 1; e.wIcon.src = ps; } }
    if (H._tw !== p.throwId) { var ts = H.gunIcon(p.throwId, null, true); if (ts) { H._tw = p.throwId; e.wThrowI.src = ts; } }
    txt(e.wThrowN, tn); cls(e.wThrow, 'none', !tn);
    var active = RP.G.time - H.lastAction < (p.cur === 'fists' ? 0 : 3.5) || p.aiming || H.nameT > 0 || p.reload || (A.level > 0 && !p.vehicle && p.cur !== 'fists');   // only while it matters
    H.seen = M.approach(H.seen, active ? 1 : 0, active ? 6 : 1.2, dt); css(e.br, 'opacity', H.seen.toFixed(2)); if (RP.touch) css(H.tb.tWheel, 'opacity', (0.5 + 0.5 * H.seen).toFixed(2));
    // ---- map and ring; faint while aiming, when your back is over that corner
    if (!RP.touch) css(e.bl, 'opacity', (1 - 0.62 * p.aimW).toFixed(2));
    drawMap(p, dt); beside(p, dt); patrol(dt); cls(e.stealthTag, 'on', p.stealth);
    if (H._drv !== !!p.vehicle) { H._drv = !!p.vehicle; document.body.classList.toggle('driving', H._drv); }
    speed(p.vehicle);
    if (RP.touch) cruise(p, dt);
    if (H.ask && H.ask.time) css(e.choice.firstChild.firstChild, 'width', (M.clamp(H.ask.left / H.ask.time, 0, 1) * 100).toFixed(1) + '%');
    // ---- prompts
    if (RP.touch) {
      cls(document.body, 'held', p.locked); var hs = p.locked && !!RP.Talk && RP.Talk.scene(); if (H._skip !== hs) { H._skip = hs; cls(document.body, 'inscene', hs); if (hs) { H._jump = H.tb.tJump.innerHTML; H.tb.tJump.innerHTML = '<i>' + t('Skip') + '</i>'; } else if (H._jump) H.tb.tJump.innerHTML = H._jump; }   // (a scene holds you: the buttons that would do nothing go; js/talk.js moves it along)
      if (p.locked) useButton('interact', RP.Talk && RP.Talk.scene() ? t('Next') : RP.Rob && RP.Rob.on ? t('Leave') : ''); else if (p.tdTarget) useButton('fire', t('Takedown')); else if (H.interact) useButton('interact', H.interact, RP.Use.best && RP.Use.best.hold); else if (p.vehicle) useButton('enter', t('Get out')); else useButton('', '');   // (while a scene holds you it would do nothing)
      // with bare hands or a bat the big button hits, and shows it; the small one beside it would be the same (keeping low it is a whistle). At the wheel neither does anything
      if (H._fist !== !!d.melee) { H._fist = !!d.melee; H.tb.tFire.innerHTML = H.icon(d.melee ? 'melee' : 'fire') + (d.melee ? '<i>' + t('Hit') + '</i>' : ''); H.tb.tFire.setAttribute('aria-label', t(d.melee ? 'Hit' : 'Fire')); }
      cls(H.tb.tMelee, 'hide', d.melee && !p.stealth && p.state !== 'cover'); cls(H.tb.tFire, 'hide', d.melee && !!p.vehicle); cls(H.tb.tAim, 'hide', d.melee && !!p.vehicle);
      cls(H.tb.tReload, 'hide', d.melee || !p.reload && (inv.mag >= d.mag || inv.reserve <= 0));   // (with nothing to reload it would only do what Hit beside it does)
      cls(H.tb.tThrow, 'hide', !tn); cls(H.tb.tStealth, 'lit', p.stealth); cls(H.tb.tCover, 'lit', p.state === 'cover'); cls(H.tb.tSwitch, 'hide', !H.maySwap()); cls(H.tb.tHorn, 'hide', !p.vehicle || !!(p.vehicle.ty.water || p.vehicle.ty.air));
    } else {
      var pr = '', sc = p.locked && RP.Talk && RP.Talk.scene(); H.heldT = sc ? touched() ? Math.min(H.heldT || 0, 3) : (H.heldT || 0) + dt : 0; cls(e.prompt, 'scene', sc);
      if (p.locked) pr = sc && H.heldT < 6 ? keyCap('interact') + t('Next') + keyCap('jump') + t('Skip') : '';   // (said for a moment at the start of a scene, and again when you touch a key; both go on working)
      else if (p.tdTarget) pr = keyCap('fire') + t('Takedown');
      else if (H.interact) { var hold = RP.Use.best && RP.Use.best.hold; pr = (hold ? '<i class="hold">' + keyCap('interact') + '</i>' : keyCap('interact')) + esc(H.interact); if (hold) css(e.prompt, '--h', (RP.Use.held || 0).toFixed(3));   /* (held is a share already, 0 to 1) */ }
      else if (p.state === 'cover' && p.st < 3.5) pr = keyCap('cover') + t('Leave cover') + (p.cover && p.cover.low ? keyCap('jump') + t('Vault') : '');
      else if (!d.melee && !p.reload && inv.mag === 0 && inv.reserve > 0) pr = keyCap('reload') + t('Reload');
      if (pr && H._pr !== pr) { H._pr = pr; e.prompt.innerHTML = pr; }
      cls(e.prompt, 'on', !!pr);
    }
    // ---- objective, card, callout, subtitles
    var o = H.obj;
    if (H._dev !== RP.In.lastDevice) newDevice();
    if (o.swapT > 0) { o.swapT -= dt; if (o.swapT <= 0 && o.next) setObjective(o.next.text, o.next.sub); }
    else if (o.hintT > 0) { o.hintT -= dt; if (o.hintT <= 4.5 && !o.lead) cls(e.objective, 'new', false); if (o.hintT <= 0 && !o.lead) cls(e.objective, 'calm', true); }
    lead(dt);
    if (H.countT > 0 && (H.countT -= dt) <= 0) cls(e.count, 'on', false);
    if (H.cardT > 0) { H.cardT -= dt; if (H.cardT <= 0) cls(e.card, 'on', false); }
    if (H.callT > 0) H.callT -= dt;
    if (H.calls.length && !(H.callT > 0.7)) callout(H.calls.shift()); else if (H.callT <= 0) cls(e.callout, 'on', false);
    var ch = false;
    for (i = H.subs.length - 1; i >= 0; i--) { H.subs[i].t -= dt; if (H.subs[i].t <= 0) { H.subs.splice(i, 1); ch = true; } }
    if (ch) renderSubs();
    alertRow(A, dt); marker(p, dt); awareness(p, A); grenades(p);
    // ---- what is under the crosshair (for the red one)
    H._xt = (H._xt || 0) + dt;
    if (showX && H._xt > 0.1) {
      H._xt = 0; var r = RP.Cam.aimRay(), hit = RP.Combat.hitEnts(r.o, r.dir, 150, p);
      H.overEnemy = !!(hit && hit.ent.team === 'guard' && hit.ent.alive && RP.W.los(r.o.x, r.o.y, r.o.z, hit.point.x, hit.point.y, hit.point.z));
      // the gun can't see what the camera sees (a wall edge or the step in front of the muzzle): grey it out with an x,
      // since the shot would hit that instead (bullets go from the muzzle to the point under the crosshair)
      H.blocked = false;
      if (p.model && p.model.userData.muzzle && !d.proj) {
        var ap = RP.Cam.aimPoint(r, 300), mz = p.model.userData.muzzle.getWorldPosition(_mz), L = ap.distanceTo(mz);
        if (L > 1.5) { var dv = _md.subVectors(ap, mz).divideScalar(L), wh = RP.W.ray(mz.x, mz.y, mz.z, dv.x, dv.y, dv.z, L - 0.6, { noWater: true, skip: RP.W.SHOT.skip }); H.blocked = !!(wh && wh.t < 40); }
      }
    }
  };
  function alertRow(A, dt) {
    var a = H.el.alert, l = A.level, hunt = l > 0 && A.coolT > 0.8;
    if (H._al > 0 && l === 0) H.lostT = 3; H._al = l; if (H.lostT > 0) H.lostT -= dt;
    cls(a, 'on', l > 0 || H.lostT > 0); cls(a, 'hunt', hunt); cls(a, 'lost', l === 0);
    txt(a.children[0], t(l === 0 ? 'You lost them' : hunt ? 'Guards searching' : 'Guards on you'));
    var pips = a.children[1].children; for (var i = 0; i < 5; i++) cls(pips[i], 'on', i < l);
    css(a.children[2].firstChild, 'transform', 'scaleX(' + (hunt ? M.clamp(1 - A.coolT / (TU.alertCool[l] || 20), 0, 1) : l > 0 ? 1 : 0).toFixed(3) + ')');
  }
  // City Patrol: an arc of five blocks and the number, steady while an officer sees you, breathing while they look; and what they know
  function buildPatrol() { var g = H.el.patrol.querySelector('g'), h = ''; for (var i = 0; i < 5; i++) { var a = Math.PI + (i + 0.07) * Math.PI / 5, b = Math.PI + (i + 0.93) * Math.PI / 5, f = function (r, q) { return (42 + r * Math.cos(q)).toFixed(1) + ' ' + (43 + r * Math.sin(q)).toFixed(1); }; h += '<path d="M' + f(39, a) + 'A39 39 0 0 1 ' + f(39, b) + 'L' + f(28, b) + 'A28 28 0 0 0 ' + f(28, a) + 'Z"/>'; } g.innerHTML = h; }
  var CLUE = { car: 'Your car', clothes: 'Your clothes', face: 'Your face', gun: 'A gun', plate: 'Your plate', mask: 'A mask' };
  function patrol(dt) {
    var q = RP.Police, l = q && q.level || 0, b = H.el.patrol, i, C = q && q.clues || []; if (H.heatT > 0) H.heatT -= dt; cls(b, 'on', l > 0 || H.heatT > 0 || C.length > 0); if (!l && !C.length && !(H.heatT > 0)) return;
    var P = b.querySelectorAll('path'); if (H._heat !== l) { H._heat = l; for (i = 0; i < 5; i++) P[i].classList.toggle('on', i < l); txt(b.children[2], l); } cls(b, 'look', l > 0 && !q.seen); txt(b.children[3], t(!l ? C.length ? 'They remember' : 'You got away' : q.seen ? 'City Patrol sees you' : 'City Patrol is looking'));
    var key = C.map(function (c) { return c.kind + c.color + c.sure; }).join(); if (key !== H._cl) { H._cl = key; H.el.clues.innerHTML = C.map(function (c) { return '<span class="' + (c.sure === false ? 'half' : '') + '" title="' + esc(t(CLUE[c.kind] || '')) + '"' + (/^#[0-9a-f]{6}$/i.test(c.color || '') ? ' style="--c:' + c.color + '"' : '') + '>' + RP.Icons.svg(c.kind) + '</span>'; }).join(''); }
  }
  // beside the map: the next turn and how far, else the street you came into
  function beside(p, dt) {
    var S = RP.Gps, n = p.vehicle && !p.vehicle.ty.water && !p.vehicle.ty.air && S.way && S.next, w = H.el.way, dir, far; if (H.hereT > 0) H.hereT -= dt; if (H.cashT > 0) H.cashT -= dt; if (H.cashT0 > 0) H.cashT0 -= dt; cls(H.el.purse, 'on', H.cashT > 0); cls(H.el.purse.children[1], 'on', H.cashT0 > 0);
    var end = p.vehicle && S.way && !n; if (n || end) { dir = n ? n.d > 900 ? 'straight' : n.dir : 'goal'; far = H.dist(n ? n.d : S.left); var key = dir + far + (n && n.name); if (H._way !== key) { H._way = key; if (w._d !== dir) { w._d = dir; w.children[0].innerHTML = RP.Icons.svg(dir); } txt(w.children[1], far); txt(w.children[2], n ? n.name || '' : ''); } cls(w, 'near', n && n.d < 60); }
    cls(w, 'on', n || end); cls(H.el.here, 'on', H.hereT > 0 && p.alive);
  }
  // Where the objective is: a gold diamond over it with the distance; off screen it waits at the edge with a pointer the
  // way to go, stepping round whatever is in the corners. Hidden once you are there and through a scope, faint while aiming.
  // what the arrow keeps off: x0, y0, x1, y1 of each part that can be seen, one after the other
  var boxT = 0, KEEP = ['objective', 'meters', 'way', 'here', 'place', 'minimap', 'speed', 'br', 'feed', 'alert', 'patrol', 'purse', 'hint', 'subs', 'prompt', 'radioTag', 'radioBtn', 'tUse', 'tMap', 'tTel', 'tSwitch', 'tWheel', 'tPause', 'tel'], keepB = [];
  function boxes(sw, sh) {
    var B = keepB, n = 0; for (var i = 0; i < KEEP.length; i++) {
      var e = $(KEEP[i]); if (!e || !e.offsetWidth || KEEP[i] === 'subs' && !e.firstElementChild || KEEP[i] === 'prompt' && !e.textContent) continue; var st = getComputedStyle(e); if (st.visibility === 'hidden' || +st.opacity < 0.1 && !e.classList.contains('on')) continue;   // (what fades in counts from the start)
      if (KEEP[i] === 'subs') { var a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (var j = 0; j < e.children.length; j++) { var q = e.children[j].getBoundingClientRect(); a = Math.min(a, q.left); b = Math.min(b, q.top); c = Math.max(c, q.right); d = Math.max(d, q.bottom); } B[n++] = a; B[n++] = b; B[n++] = c; B[n++] = sh; continue; }   // (never under them)
      var r = e.getBoundingClientRect(); if (!r.height) continue; B[n++] = r.left; B[n++] = r.top; B[n++] = r.right; B[n++] = r.bottom;
    }
    var N = RP.notch || {}; if (RP.touch) { var bk = 214 * (parseFloat(getComputedStyle(document.body).getPropertyValue('--k')) || 1); B[n++] = sw - bk - (N.r || 0); B[n++] = sh - bk - (N.b || 0); B[n++] = sw; B[n++] = sh; }   // the thumb's buttons
    [[0, 0, N.l, sh], [sw - N.r, 0, sw, sh], [0, 0, sw, N.t], [0, sh - N.b, sw, sh]].forEach(function (q) { if (q[2] > q[0] && q[3] > q[1]) for (var i = 0; i < 4; i++) B[n++] = q[i]; });   // the notch, the home bar
    B.length = n; return B;
  }
  function free(L, x, y, up, dn, sd) { for (var i = 0; i < L.length; i += 4) if (x + sd > L[i] && x - sd < L[i + 2] && y + dn > L[i + 1] && y - up < L[i + 3]) return false; return true; }
  function marker(p, dt) {
    var ob = RP.Gps.goal || RP.G.objPos, om = H.el.objMark, on = false;
    if (ob && p.alive && !RP.G.over && !RP.Cam.scoped) {
      var cam = RP.R.camera, ui = RP.uiScale || 1, sw = window.innerWidth, sh = window.innerHeight, mg = 40 * ui;
      var dist = Math.hypot(ob.x - p.pos.x, ob.y - p.pos.y, ob.z - p.pos.z);
      if (dist > 3) {
        on = true;
        _om.set(ob.x, ob.y + M.clamp(dist * 0.03, 1.6, 5), ob.z).applyMatrix4(cam.matrixWorldInverse);
        var behind = _om.z > -0.2, ox, oy;
        if (behind) { ox = _om.x * 1e4; oy = (Math.abs(_om.z) + 0.5) * 1e4; }   // behind you: on the bottom edge, to the side it lies
        else { _om.applyMatrix4(cam.projectionMatrix); ox = _om.x * 0.5 * sw; oy = -_om.y * 0.5 * sh; }
        var hx = sw / 2 - mg, hy = sh / 2 - mg, edge = behind || Math.abs(ox) > hx || Math.abs(oy) > hy;
        if (edge) { var kk = Math.min(hx / Math.max(1e-3, Math.abs(ox)), hy / Math.max(1e-3, Math.abs(oy))); ox *= kk; oy *= kk; }
        var x = sw / 2 + ox, y = sh / 2 + oy; if (edge && RP.Gps.way && dist > 60) on = false;   // (the way there says it better)
        if (H._veh !== p.vehicle) { H._veh = p.vehicle; boxT = 0.03; }   // (in or out of a car: other buttons, the next picture)
        if ((boxT -= dt || 0.016) <= 0 || !H._rects) { boxT = 0.3; H._rects = boxes(sw, sh); }
        // off the words and buttons: the nearest spot that is free. (up, down, side: how much room the arrow and its distance take)
        var up = (edge ? 26 : 38) * ui, dn = (edge ? 30 : 6) * ui, sd = 32 * ui, L = H._rects, nx = x, ny = y;
        if (!free(L, x, y, up, dn, sd)) {
          var bd = 1e9; for (var a = -2; a < L.length; a += 2) for (var b = -2; b < L.length; b += 2) {   // (each edge of a box, and where two edges meet)
            var X = a < 0 ? x : a & 2 ? L[(a >> 2) * 4 + 2] + sd + 1 : L[(a >> 2) * 4] - sd - 1, Y = b < 0 ? y : b & 2 ? L[(b >> 2) * 4 + 3] + up + 1 : L[(b >> 2) * 4 + 1] - dn - 1, d = Math.abs(X - x) + Math.abs(Y - y);
            if (d < bd && X >= sd && X <= sw - sd && Y >= up && Y <= sh - dn && free(L, X, Y, up, dn, sd)) { bd = d; nx = X; ny = Y; }
          }
        }
        // (it slides there, it doesn't jump)
        var e = H._om ? 1 - Math.exp(-(dt || 0.016) * 14) : 1; H._ox = M.lerp(H._ox || 0, nx - x, e); H._oy = M.lerp(H._oy || 0, ny - y, e); x = M.clamp(x + H._ox, sd, sw - sd); y = M.clamp(y + H._oy, up, sh - dn); H._om = on; if (!free(L, x, y, up, dn, sd)) { x = nx; y = ny; H._ox = nx - (sw / 2 + ox); H._oy = ny - (sh / 2 + oy); }   // (over words it does jump)
        om.style.transform = 'translate(' + (x / ui).toFixed(1) + 'px,' + (y / ui).toFixed(1) + 'px)';
        css(om, '--r', Math.atan2(oy, ox).toFixed(2) + 'rad'); cls(om, 'edge', edge); cls(om, 'dim', p.aiming);
        txt(om.lastChild, H.dist(dist));
      }
    }
    cls(om, 'on', on); if (!on) H._om = false;
  }
  // the guard nearest to noticing you: an eye on a ring round the middle, on the side they are on, filling as they grow sure
  function awareness(p, A) {
    var aw = 0, ag = null, e = H.el; RP.G.guards.forEach(function (g) { if (g.alive && g.state !== 'combat' && g.aware > aw) { aw = g.aware; ag = g; } });
    var on = aw > 0.05 && A.level === 0 && ag;
    css(e.aware, 'opacity', on ? Math.min(1, 0.35 + aw * 1.2).toFixed(2) : '0');
    if (!on) return;
    var k = Math.min(1, aw).toFixed(3), aa = Math.atan2(ag.pos.x - p.pos.x, ag.pos.z - p.pos.z) - RP.Cam.yaw;
    css(e.aware, '--a', (-aa * DEG).toFixed(1) + 'deg');
    if (H._awk !== k) { H._awk = k; e.awS1.setAttribute('offset', k); e.awS2.setAttribute('offset', k); }
    cls(e.aware, 'hot', aw > 0.75);
  }
  // a live grenade near enough to hurt: an icon the way it lies, blinking faster as its fuse runs down
  function grenades(p) {
    var box = H.el.nades, n = 0, L = RP.Combat.projs;
    for (var i = 0; i < L.length && n < 3; i++) {
      var g = L[i]; if (g.owner === p || g.dead || (g.kind !== 'frag' && g.kind !== 'grenade' && g.kind !== 'sticky')) continue;
      var dx = g.p.x - p.pos.x, dz = g.p.z - p.pos.z; if (Math.hypot(dx, dz, g.p.y - p.pos.y) > (g.def.radius || 6) + 1.5) continue;
      var d = box.children[n]; if (!d) { d = document.createElement('div'); d.innerHTML = '<b></b>' + H.icon('throw'); box.appendChild(d); }
      var a = (-(Math.atan2(dx, dz) - RP.Cam.yaw) * DEG).toFixed(0), left = Math.max(0, (g.def.fuse || 3) - g.t);
      css(d, '--a', a + 'deg'); css(d, 'opacity', Math.sin(RP.G.time * (left < 1.2 ? 34 : 14)) > -0.35 ? '1' : '0.25'); n++;
    }
    for (i = n; i < box.children.length; i++) css(box.children[i], 'opacity', '0');
  }
  // on a phone, once you simply drive: the gun and "Get out" step back (they still answer a thumb). Slow down, aim, fire, or have the patrol after you, and they are back
  function cruise(p, dt) {
    var v = p.vehicle, s = v ? Math.abs(v.v || 0) : 0, on = !!v && !RP.Alert.level && !(RP.Police && RP.Police.level) && !p.aiming && RP.G.time - H.lastAction > 3.5 && s > (H._cr ? 5 : 8);
    H._crT = on ? (H._crT || 0) + dt : 0; on = H._crT > 3; if (H._cr !== on) { H._cr = on; document.body.classList.toggle('cruise', on); }
  }
  // the speed: a dial of ticks, lit up to where you are; the car's health is a small car under it once it matters
  function speed(v) {
    var cv = H.el.speed; cls(cv, 'on', !!v); if (!v) return; var mi = H.miles(), kn = v.ty.water, up = v.ty.air ? M.clamp(v.high || 0, 0, 999) : -1, hi = up < 0 ? '' : up < 0.3 ? t('On the ground') : mi ? t('{n} ft up', { n: up < 12 ? Math.round(up * 3.281) : Math.round(up * 0.3281) * 10 }) : t('{n} m up', { n: up < 20 ? Math.round(up) : Math.round(up / 5) * 5 }), n = Math.round(Math.abs(v.v) * (kn ? 1.944 : mi ? 2.237 : 3.6)), hp = M.clamp(v.hp / (v.ty.hp || v.hpMax || 100), 0, 1), bad = hp < 0.35 ? 2 : hp < 0.65 ? 1 : 0, key = n + '|' + bad + (mi ? 'm' : 'k') + (kn ? 'n' : '') + hi; if (H._spd === key) return; H._spd = key;
    var c = H.sp, k = H.spK * cv.width / (H.spK * 168), W = 168, i, top = kn ? 60 : mi ? 120 : 200, N = 48, a0 = Math.PI * 0.86, sw = Math.PI * 1.28; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, 140); var X = 84, Y = 82, on = M.clamp(n / top, 0, 1) * N;
    var gr = c.createRadialGradient(X, Y, 20, X, Y, 82); gr.addColorStop(0, 'rgba(12,17,22,.62)'); gr.addColorStop(0.8, 'rgba(12,17,22,.5)'); gr.addColorStop(1, 'rgba(12,17,22,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, 140);
    for (var pass = 0; pass < 2; pass++) { c.beginPath(); for (i = 0; i <= N; i++) { if ((i <= on && n > 0) !== !!pass) continue; var a = a0 + sw * i / N, r = i % 8 ? 66 : 62; c.moveTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); c.lineTo(X + Math.cos(a) * 73, Y + Math.sin(a) * 73); } c.lineWidth = 2.2; c.strokeStyle = pass ? '#eef0ec' : 'rgba(238,240,236,.34)'; c.stroke(); }
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#eef0ec'; c.font = '600 50px Jost, sans-serif'; c.fillText(n, X, Y + 13); c.font = '500 14px "Hanken Grotesk", sans-serif'; c.fillStyle = 'rgba(238,240,236,.85)'; c.fillText(t(kn ? 'kn' : mi ? 'mph' : 'km/h'), X, Y + 32);
    if (hi) { c.font = '600 15px "Hanken Grotesk", sans-serif'; c.fillStyle = '#ffd9ae'; c.fillText(hi, X, Y + 53); }
    if (bad) { c.save(); c.translate(X - 11 + (hi ? 56 : 0), Y + 34); c.scale(22 / 24, 22 / 24); c.fillStyle = bad > 1 ? '#ff4b45' : '#ff9a3c'; c.fill(new Path2D(RP.Icons.F.car), 'evenodd'); c.restore(); }
  }

  // ------------------------------------------------------------------ the map
  // The city round you is painted north up on a sheet larger than the dial (js/map.js: RP.Plan) and only painted again when you come near
  // its edge or drive so fast that the view widens; each picture turns the sheet under the dial.
  var patch = { cv: document.createElement('canvas'), x: 0, z: 0, s: 0, half: 0, stamp: -1, t: 0 };
  // (a new sheet is 20 to 60 ms of drawing: it is begun before it is needed and drawn on a second canvas in eight strips, one a frame. Only when there is no time for that, after a jump, all at once)
  function sheet(at, s, half, dt) {
    var q = patch, far = Math.max(Math.abs(at.x - q.x), Math.abs(at.z - q.z)), old = q.stamp !== RP.Plan.stamp; q.t += dt;
    var must = !(q.s && far + half * 1.02 < q.half && s / q.s < 1.2 && s / q.s > 0.55);
    if (!must && !next && !(far + half * 1.02 < q.half * 0.95 && s / q.s < 1.12 && s / q.s > 0.6) || !must && !next && old && q.t > 0.7) next = lay(blank, at, s, half);
    if (must) { if (!next || !(Math.max(Math.abs(at.x - next.x), Math.abs(at.z - next.z)) + half * 1.02 < next.half && s / next.s < 1.2)) next = lay(blank, at, s, half); while (next.row < 8) strip(next); }
    else if (next && next.row < 8) strip(next);
    if (next && next.row > 7) { blank = patch; patch = next; next = null; patch.t = 0; } return patch;
  }
  var blank = { cv: document.createElement('canvas'), x: 0, z: 0, s: 0, half: 0, stamp: -1, t: 0 }, next = null;
  function lay(q, at, s, half) { var N = RP.touch ? 512 : 896; if (q.cv.width !== N) q.cv.width = q.cv.height = N; q.s = Math.min(s, N / 2 / (half * 1.3)); q.half = N / 2 / q.s; q.x = at.x; q.z = at.z; q.stamp = RP.Plan.stamp; q.row = 0; return q; }
  function strip(q) {
    var N = q.cv.width, h = N / 8, c = q.cv.getContext('2d'), z = q.z - q.half + q.row * h / q.s; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(0, q.row * h, N, h); c.clip(); c.fillStyle = RP.Plan.INK[0]; c.fillRect(0, q.row * h, N, h);
    c.setTransform(q.s, 0, 0, q.s, N / 2 - q.x * q.s, N / 2 - q.z * q.s); RP.Plan.draw(c, q.x - q.half, z - 2 / q.s, q.x + q.half, z + (h + 2) / q.s, q.s); c.restore(); q.row++;
  }
  // ticks of the ring between two angles: n of them, the first k in one colour, up to l in the second, the rest in the third
  function ticks(c, C, r0, r1, a0, a1, n, k, l, w, A, B, D) {
    for (var pass = 0; pass < 3; pass++) { var any = false; c.beginPath(); for (var i = 0; i < n; i++) { if ((i < k ? 0 : i < l ? 1 : 2) !== pass) continue; any = true; var a = a0 + (a1 - a0) * i / (n - 1), x = Math.cos(a), y = Math.sin(a), q = i % 5 ? r0 : r0 - (r1 - r0) * 0.35; c.moveTo(C + x * q, C + y * q); c.lineTo(C + x * r1, C + y * r1); } if (any) { c.lineWidth = w; c.strokeStyle = pass ? pass > 1 ? D : B : A; c.stroke(); } }
  }
  function drawMap(p, dt) {
    var c = H.mm, S = H.el.minimap.width, k = H.mmK, C = S / 2; if (RP.settings.hud === 'off' || !RP.Plan.base) return;
    var R = C - (RP.touch ? 13 : 17) * k, turn = RP.settings.mapTurn !== false, yaw = turn ? RP.Cam.yaw : Math.PI, cy = Math.cos(yaw), sy = Math.sin(yaw), at = p.rpos || p.pos, car = p.vehicle;
    var want = car ? 190 + Math.min(230, Math.abs(car.v) * 8) : 130; H.span = H.span == null ? want : M.damp(H.span, want, 1.6, dt);
    // in a car you look ahead: you are a little below the middle
    H.low = M.damp(H.low || 0, car && turn ? 0.3 : 0, 2, dt); var s = 2 * R / H.span, half = H.span / 2, by = C + R * H.low, q = sheet(at, s, half * (1 + H.low), dt);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S); c.beginPath(); c.arc(C, C, C, 0, 6.2832); c.fillStyle = 'rgba(12,17,22,.66)'; c.fill(); c.save();
    c.beginPath(); c.arc(C, C, R, 0, 6.2832); c.clip(); c.fillStyle = RP.Plan.INK[0]; c.fillRect(0, 0, S, S);
    // the way you look is up: metres on the ground straight to pixels
    c.setTransform(-cy * s, -sy * s, sy * s, -cy * s, C + (cy * at.x - sy * at.z) * s, by + (sy * at.x + cy * at.z) * s); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'medium'; c.drawImage(q.cv, q.x - q.half, q.z - q.half, q.half * 2, q.half * 2); RP.Plan.way(c, s, 5.5 * k); c.setTransform(1, 0, 0, 1, 0, 0);
    function X(x, z) { return C + (-cy * (x - at.x) + sy * (z - at.z)) * s; } function Y(x, z) { return by - (sy * (x - at.x) + cy * (z - at.z)) * s; }
    // where they are looking for you: guards red, City Patrol blue
    var A = RP.Alert, z = H.search();
    if (z) { var cop = RP.Police && RP.Police.level > 0 && RP.Police.area; c.beginPath(); c.arc(X(z.x, z.z), Y(z.x, z.z), z.r * s, 0, 6.2832); c.fillStyle = cop ? 'rgba(111,182,255,.2)' : 'rgba(255,75,69,.17)'; c.fill(); c.strokeStyle = cop ? '#6fb6ff' : 'rgba(255,110,100,.85)'; c.lineWidth = 1.4 * k; c.stroke(); }
    // first aid, armour and ammunition nearby
    var L = RP.Items.list || [], i; for (i = 0; i < L.length; i++) {
      var it = L[i]; if (it.gone || (it.kind !== 'health' && it.kind !== 'armour' && it.kind !== 'ammo')) continue; var ip = it.g.position, x = X(ip.x, ip.z), y = Y(ip.x, ip.z), u = 3.2 * k; if (Math.hypot(x - C, y - C) > R) continue; c.fillStyle = it.kind === 'health' ? '#eef0ec' : it.kind === 'armour' ? '#8fc3ff' : '#ffcf8f';
      if (it.kind === 'health') { c.fillRect(x - u, y - u / 3, u * 2, u * 2 / 3); c.fillRect(x - u / 3, y - u, u * 2 / 3, u * 2); } else c.fillRect(x - u * 0.7, y - u * 0.7, u * 1.4, u * 1.4);
    }
    // guards' cars, then guards: red once they are after you, pale (with the way they look) while they are calm. An arrow head up or down
    // instead of a dot: on another floor
    L = RP.Vehicles.list; for (i = 0; i < L.length; i++) { var v = L[i]; if (v.ai && !v.dead && !v.traffic) tri(c, X(v.pos.x, v.pos.z), Y(v.pos.x, v.pos.z), 6 * k, -(v.yaw - yaw), v.police ? '#6fb6ff' : '#ff4b45'); }
    L = RP.G.guards; for (i = 0; i < L.length; i++) {
      var g = L[i]; if (!g.alive || g.ghost) continue; var calm = g.state !== 'combat' && g.state !== 'search', gd = g.pos.distanceTo(p.pos); if (calm && gd > 50) continue; x = X(g.pos.x, g.pos.z); y = Y(g.pos.x, g.pos.z);
      var dy = g.pos.y - p.pos.y, col = g.state === 'combat' ? '#ff4b45' : calm && g.state !== 'suspicious' ? '#d8dcd8' : '#ffcf8f';
      if (calm) { var ga = -(g.yaw - yaw) - Math.PI / 2, f = (g.ty.fov || 110) / 2 / DEG, l = 13 * s; c.fillStyle = 'rgba(238,240,236,.2)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, l, ga - f, ga + f); c.closePath(); c.fill(); }
      if (Math.abs(dy) > 3) tri(c, x, y, 4.8 * k, dy > 0 ? 0 : Math.PI, col); else { c.beginPath(); c.arc(x, y, 3.6 * k, 0, 6.2832); c.fillStyle = col; c.fill(); c.lineWidth = k; c.strokeStyle = 'rgba(12,16,20,.85)'; c.stroke(); }
    }
    c.restore();
    // marks: on the map when it reaches them; the goal, your own mark and whatever asks for it wait on the ring
    var K = RP.Marks, id; for (id in K.all) if (id !== K.route) mark(K.all[id], false); if (K.route && K.all[K.route]) mark(K.all[K.route], true); else if (RP.G.objPos) mark({ id: 'obj', icon: 'goal', x: RP.G.objPos.x, z: RP.G.objPos.z }, true);
    function mark(o, goal) {
      var own = RP.Run.cur && RP.Run.cur.marks && RP.Run.cur.marks.indexOf(o.id) >= 0, a = K.where(o); if (!a || o.near && Math.hypot(a.x - at.x, a.z - at.z) > o.near) return; var x = X(a.x, a.z) - C, y = Y(a.x, a.z) - C, d = Math.hypot(x, y), lim = R - 1 * k, out = d > lim - 5 * k; if (out) { if (!goal && !o.edge && !own) return; x *= lim / d; y *= lim / d; } var lk = RP.Map.look(o); if (own && !o.color) lk.back = '#ffcf8f'; RP.Icons.mark(c, o.icon, C + x, C + y, (goal ? 9 : 7.8) * k * (RP.touch ? 0.84 : 1), lk);   // (own: a second place the job talks about)
    }
    tri(c, C, by, (RP.touch ? 7.5 : 8.5) * k, -(p.yaw - yaw), '#fff', true);
    // ---- the dial round it
    var hp = M.clamp(p.hp / TU.maxHealth, 0, 1), ar = M.clamp(p.armour / TU.maxArmour, 0, 1), r0 = C - 11 * k, r1 = C - 4 * k, low = hp < 0.35, was = H._hp; if (was != null && Math.abs(was - hp) > 0.004) H.hpT = 5; H._hp = hp; H.hpT = Math.max(0, (H.hpT || 0) - dt);
    H.hpLag = H.hpLag == null || H.hpLag < hp ? hp : M.approach(H.hpLag, hp, 0.5, dt); var full = hp > 0.995 && !(H.hpT > 0), N = 36; c.lineCap = 'butt';
    ticks(c, C, r0, r1, 104 / DEG, 256 / DEG, N, Math.ceil(hp * N - 0.01), Math.ceil(H.hpLag * N), 2.3 * k, low ? Math.sin(RP.G.time * 8) > 0 ? '#ff4b45' : '#c23530' : full ? 'rgba(238,240,236,.62)' : '#eef0ec', '#ff4b45', 'rgba(238,240,236,.2)');
    if (ar > 0) ticks(c, C, r0, r1, 76 / DEG, -76 / DEG, N, Math.ceil(ar * N), 0, 2.3 * k, '#8fc3ff', '', 'rgba(143,195,255,.18)');
    if (p.stamina < 0.98) { c.lineWidth = 2.6 * k; c.lineCap = 'round'; c.strokeStyle = p.stamina < 0.2 ? '#ff9a3c' : '#eef0ec'; c.beginPath(); c.arc(C, C, R - 4 * k, Math.PI / 2 - 0.85 * p.stamina, Math.PI / 2 + 0.85 * p.stamina); c.stroke(); }
    // north, on the ring
    var na = -Math.PI / 2 - Math.PI + yaw; c.fillStyle = '#0c1116'; c.beginPath(); c.arc(C + Math.cos(na) * (C - 8 * k), C + Math.sin(na) * (C - 8 * k), 7.6 * k, 0, 6.2832); c.fill(); c.fillStyle = '#ff9a3c'; c.font = '600 ' + (13 * k).toFixed(1) + 'px Jost, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', C + Math.cos(na) * (C - 8 * k), C + Math.sin(na) * (C - 8 * k) + 0.8 * k);
  }
  function tri(c, x, y, r, a, col, notch) {   // an arrow head pointing up, turned by a
    c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.75, r * 0.85); if (notch) c.lineTo(0, r * 0.4); c.lineTo(-r * 0.75, r * 0.85); c.closePath();
    c.lineWidth = r * 0.3; c.strokeStyle = 'rgba(12,16,20,.9)'; c.stroke(); c.fillStyle = col; c.fill(); c.restore();
  }
  RP.sys.add('hud', { order: 90, init: function () { H.init(); }, start: function () { txt(H.el.purse.children[0], money(RP.Cash.n)); hereWas = ''; H.hpT = 4; H.leadT = 7; H._hp = null; }, frame: function (dt, sdt, on) { if (!on) H.warmIcons(); else if (sdt && RP.G.player) H.update(dt, RP.G.player); } });
})();
