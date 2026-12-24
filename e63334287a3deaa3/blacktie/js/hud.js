/*
 * HUD (RP.HUD), rebuilt December 2026. The middle of the screen is for aiming: only the crosshair, hit feedback and the
 * pointers (a guard noticing you, a grenade, who hit you) go there. Everything else keeps to the edges, sits on a soft
 * shadow instead of in a box, shows when it changes and then goes quiet:
 *
 *   objective   top left: the line stays, its hint goes after a few seconds (tap the line on a phone, or pause, to read
 *               it again); a finished one is ticked before the next slides in
 *   card        the mission's name and place, lower left, for the first few seconds
 *   map         bottom left (top left on phones), drawn as shapes so it stays sharp and turning with the view; the ring
 *               round it is health on the left (the notch is how far it comes back by itself) and armour on the right,
 *               with stamina inside
 *   weapon      bottom right: the gun's outline, drawn from the real model with its fitted parts, rounds, throwables
 *   alert       top right: pips while they are after you; once nobody can see you they blink, over a line that runs out
 *               as they give up
 *   feed        above the weapon: what you picked up (RP.emit('toast', text)); RP.emit('callout', text) goes under the
 *               crosshair instead, for things about what you just did. On a phone both take turns in that one place
 *   prompt, subtitles   lower middle
 *   wheel       Tab: eight slices on a computer; on a phone, every weapon you carry as a card to tap
 *
 * Phones: the buttons are in index.html (#touch) and laid out there; H.buildTouch gives them their icons, moves the
 * weapon's outline and rounds into the weapon button, and shows the one contextual button (#tUse) with what it would do.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, WP = RP.Weapons, TU = RP.TUNING, DEG = 180 / Math.PI;
  var H = RP.HUD = { fade: 1, lastAction: 0, subs: [], calls: [], callT: 0, obj: { text: '', sub: '', hintT: 0, swapT: 0, next: null } };
  var $ = function (id) { return document.getElementById(id); };
  var t = RP.t, again = RP.again;   // words: see core.js. What the HUD is given is English, or a sentence RP.t put together
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // the page is only touched when something changed
  function txt(el, s) { s = String(s); if (el._t !== s) { el._t = s; el.textContent = s; } }
  function cls(el, c, on) { on = !!on; var k = '_c_' + c; if (el[k] !== on) { el[k] = on; el.classList.toggle(c, on); } }
  function css(el, k, v) { if (el['_s_' + k] !== v) { el['_s_' + k] = v; el.style.setProperty(k, v); } }

  // ------------------------------------------------------------------ icons
  // line icons for the phone buttons (24 x 24)
  var ICON = {
    fire: '<path d="M8.5 20.5h7V10c0-3.4-1.6-5.9-3.5-7-1.9 1.1-3.5 3.6-3.5 7z"/><path d="M8.5 16.5h7"/>',
    aim: '<circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/>',
    jump: '<path d="M6 12.5l6-6 6 6M6 18.5l6-6 6 6"/>',
    cover: '<path d="M3.5 20.5V5.5h7v15z"/><circle cx="16.7" cy="8.7" r="2.3"/><path d="M13.7 20.5v-4.7a3 3 0 0 1 6 0v4.7"/>',
    reload: '<path d="M19 12a7 7 0 1 1-2.3-5.2"/><path d="M19.3 3.3v4.2h-4.2"/>',
    melee: '<path d="M5.5 12V9.2a1.65 1.65 0 0 1 3.3 0V8.1a1.65 1.65 0 0 1 3.3 0v-.3a1.65 1.65 0 0 1 3.3 0v1.1a1.65 1.65 0 0 1 3.3 0v5.3c0 3-2.2 5.3-5.3 5.3h-2.5c-3.2 0-5.4-2.1-5.4-5.3V12h5.6a1.7 1.7 0 0 1 0 3.4H8.7"/>',
    throw: '<circle cx="11.5" cy="15" r="5.7"/><path d="M9.6 9.5V6h3.8v3.5M13.4 7l3.4-2.4 1.9 4"/>',
    sneak: '<path d="M3 12s3.3-5.8 9-5.8S21 12 21 12s-3.3 5.8-9 5.8S3 12 3 12z"/><circle cx="12" cy="12" r="2.5"/><path d="M4.5 19.5l15-15"/>',
    go: '<path d="M6 15.5l6-7 6 7"/>',
    stop: '<path d="M6 8.5l6 7 6-7"/>',
    hand: '<circle cx="12" cy="12" r="8.5"/><path d="M10 16.5v-9h2.7a2.7 2.7 0 0 1 0 5.4H10"/>',
    map: '<path d="M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2zM9 4.5v13M15 6.5v13"/>',
    pause: '<path d="M9 6v12M15 6v12" stroke-width="2.6"/>',
    fist: '<path d="M5.5 12V9.2a1.65 1.65 0 0 1 3.3 0V8.1a1.65 1.65 0 0 1 3.3 0v-.3a1.65 1.65 0 0 1 3.3 0v1.1a1.65 1.65 0 0 1 3.3 0v5.3c0 3-2.2 5.3-5.3 5.3h-2.5c-3.2 0-5.4-2.1-5.4-5.3V12h5.6a1.7 1.7 0 0 1 0 3.4H8.7"/>'
  };
  H.icon = function (n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICON[n] || '') + '</svg>'; };

  // A weapon's outline, side on, drawn once by the game's own renderer from the real model (with its fitted parts) and
  // kept as a picture. Long guns fill the width; smaller things keep some of their real size next to them.
  var guns = {}, IW = 512, IH = 192, gi = null, LEAST = { melee: 0.5, pistol: 0.46, smg: 0.7, throw: 0.26 };
  H.gunIcon = function (id, mods) {
    var on = mods ? Object.keys(mods).filter(function (k) { return mods[k]; }).sort() : [], key = id + ':' + on.join('+');
    if (guns[key] !== undefined) return guns[key];
    if (id === 'fists') return (guns[key] = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 0 64 24" fill="none" stroke="#f6f1e7" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">' + ICON.fist + '</svg>'));
    var g = null; try { g = WP.model(id); } catch (e) {}
    if (!g) return (guns[key] = '');
    if (on.length) WP.dress(g, mods);
    var r = RP.R.renderer;
    if (!gi) {
      gi = { rt: new T.WebGLRenderTarget(IW, IH), sc: new T.Scene(), cam: new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10), px: new Uint8Array(IW * IH * 4), cc: new T.Color(), cv: document.createElement('canvas') };
      gi.sc.overrideMaterial = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide }); gi.cv.width = IW; gi.cv.height = IH;
    }
    gi.sc.add(g); g.updateMatrixWorld(true);
    var box = new T.Box3().setFromObject(g), s = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
    var wide = Math.max(s.z, s.y * IW / IH, LEAST[WP.DEFS[id].cat] || 0) * 1.05, cam = gi.cam;
    cam.left = -wide / 2; cam.right = wide / 2; cam.top = wide / 2 * IH / IW; cam.bottom = -cam.top; cam.updateProjectionMatrix();
    cam.position.set(c.x - 5, c.y, c.z); cam.lookAt(c.x, c.y, c.z); cam.updateMatrixWorld(true);
    var ca = r.getClearAlpha(), was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate; r.getClearColor(gi.cc); r.shadowMap.autoUpdate = false;
    r.setRenderTarget(gi.rt); r.setClearColor(0, 0); r.clear(); r.render(gi.sc, cam);
    r.readRenderTargetPixels(gi.rt, 0, 0, IW, IH, gi.px);
    r.setRenderTarget(was); r.setClearColor(gi.cc, ca); r.shadowMap.autoUpdate = auto; gi.sc.remove(g);
    var x = gi.cv.getContext('2d'), im = x.createImageData(IW, IH), d = im.data;
    for (var j = 0; j < IH; j++) for (var i = 0; i < IW; i++) { var o = (j * IW + i) * 4; d[o] = 246; d[o + 1] = 241; d[o + 2] = 231; d[o + 3] = gi.px[((IH - 1 - j) * IW + i) * 4 + 3]; }
    x.putImageData(im, 0, 0);
    // drawn again a little smaller so its edge is smooth
    var cv = document.createElement('canvas'); cv.width = IW / 2; cv.height = IH / 2; var y = cv.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(gi.cv, 0, 0, IW / 2, IH / 2);
    return (guns[key] = cv.toDataURL('image/png'));
  };
  // one outline a frame while the title shows, so the first wheel of a game opens without a hitch
  H.warmIcons = function () { for (var k in WP.DEFS) if (guns[k + ':'] === undefined) { H.gunIcon(k); return; } };

  // ------------------------------------------------------------------ set-up
  H.init = function () {
    var e = H.el = {};
    ['hud', 'cross', 'hitmark', 'dmgDir', 'aware', 'heads', 'nades', 'tl', 'objective', 'objMark', 'alert', 'tail', 'card', 'bl', 'minimap', 'stealthTag', 'feed', 'br', 'wName', 'wIcon', 'wAmmo', 'wMag', 'wRes', 'wThrow', 'wThrowI', 'wThrowN', 'wLoad', 'speed', 'prompt', 'subs', 'callout', 'wheel', 'hurt', 'tUse'].forEach(function (id) { e[id] = $(id); });
    H.mm = e.minimap.getContext('2d');
    window.addEventListener('resize', measure); measure();
    // the hit marker pops (scales in, then fades): white for a hit, gold for a head shot, red for the last one
    RP.on('hitmark', function (k) {
      var hm = e.hitmark; hm.className = ''; void hm.offsetWidth; hm.className = 'on ' + k;
      clearTimeout(H._hm); H._hm = setTimeout(function () { hm.className = ''; }, k === 'kill' ? 340 : 240);
      RP.Audio.ui(k === 'kill' || k === 'head' ? k : 'hit'); RP.haptic(k === 'kill' || k === 'head' ? k : 'hit'); H.lastAction = RP.G.time;
    });
    RP.on('sub', function (text, dur, must) {
      if (RP.settings.subtitles === false && !must) return;   // (must: words the mission can't be played without, which nobody says out loud)
      // two guards saying the same line at once show it once
      for (var i = 0; i < H.subs.length; i++) if (H.subs[i].text === text) { H.subs[i].t = Math.max(H.subs[i].t, dur || 2.5); return; }
      // two lines at a time; a phone has room for one, and there the radio isn't cut off by a shout
      if (RP.touch && !must && H.subs.length && /^Radio/.test(H.subs[0].text) && !/^Radio/.test(text)) return;
      H.subs.push({ text: text, t: dur || 2.5 }); if (H.subs.length > (RP.touch ? 1 : 2)) H.subs.shift(); renderSubs();
    });
    RP.on('toast', feed);
    RP.on('callout', callout);
    RP.on('hurt', function (p, info) {
      H.lastAction = RP.G.time; H.hurtK = Math.min(0.75, (H.hurtK || 0) + 0.4);
      if (info && info.from && info.from.pos) { var a = Math.atan2(info.from.pos.x - p.pos.x, info.from.pos.z - p.pos.z) - RP.Cam.yaw; H.dmgArc(a); }
    });
    RP.on('shot', function () { H.lastAction = RP.G.time; });
    buildWheel();
    if (RP.touch) H.buildTouch();
    words(); document.addEventListener('backroom:lang', words);
  };
  // the HUD is data-noi18n (much of it is written every frame), so it says its own words again when the language changes
  function words() {
    var e = H.el, o = H.obj, p = RP.G.player;
    txt(e.stealthTag, t('Sneaking')); txt(e.objective.children[0], t('New objective')); txt(e.objective.children[1], again(o.text)); txt(e.objective.children[2], again(o.sub)); H._rects = null;
    (H.cardWas || []).forEach(function (w, i) { txt(e.card.children[i], again(w)); });
    renderSubs(); if (H.callWas) txt(e.callout, again(H.callWas)); Array.prototype.forEach.call(e.feed.children, function (d) { d.textContent = again(d._k) + (d._n > 1 ? '  x' + d._n : ''); });
    if (H.interact) H.interact = again(H.interact);
    if (p && RP.G.running) { txt(e.wName, t(RP.Player.def(p).name)); H.update(0, p); }
  }
  // canvas size for the map, and the corners the objective marker steps round
  function measure() {
    H._rects = H._subRect = null;
    var cv = H.el.minimap, c = parseFloat(getComputedStyle(cv).width) || 160, k = (RP.uiScale || 1) * Math.min(2, window.devicePixelRatio || 1), S = Math.round(c * k);
    if (cv.width !== S) cv.width = cv.height = S;
    H.mmK = S / c;
  }
  // a mission starts (or starts again): nothing of the last one stays on screen
  H.reset = function () {
    var e = H.el;
    H.subs = []; renderSubs(); e.feed.textContent = ''; e.dmgDir.textContent = '';
    H.obj = { text: '', sub: '', hintT: 0, swapT: 0, next: null };
    ['on', 'new', 'done', 'calm'].forEach(function (c) { cls(e.objective, c, false); });
    cls(e.card, 'on', false); cls(e.callout, 'on', false); cls(e.alert, 'on', false);
    H.cardT = H.callT = H.lostT = 0; H.calls = []; H._al = 0; H.interact = null; H.hurtK = 0; H._wKey = null; H.lastAction = 0; H.hpLag = null; H.span = null; H.awT = -9;
    H.wheelPick = {}; H.quick = null; if (H.wheelOn) H.closeWheel(false);
  };

  // ------------------------------------------------------------------ words
  // A hint can be written once for everyone, or as { keys, pad, touch } when what you press is part of it
  H.say = function (s) { if (!s || typeof s === 'string') return s || ''; return (RP.In.lastDevice === 'touch' || RP.touch && RP.In.lastDevice !== 'pad' ? s.touch : RP.In.lastDevice === 'pad' ? s.pad : s.keys) || s.keys || ''; };
  function setObjective(text, sub) {
    var o = H.obj, e = H.el.objective, raw = sub; sub = H.say(raw);
    o.text = text; o.raw = raw; o.sub = sub; o.next = null; o.hintT = 9;
    txt(e.children[1], again(text)); txt(e.children[2], again(sub));
    cls(e, 'done', false); cls(e, 'calm', false); cls(e, 'on', !!text); cls(e, 'new', !!text); H._rects = null;
  }
  H.objective = function (text, sub) {
    var o = H.obj, e = H.el.objective, raw = sub; text = text || ''; sub = H.say(raw);
    if (text === (o.next ? o.next.text : o.text)) {   // the same job, a new count: show the line under it again for a moment
      if (o.next) o.next.sub = raw; else if (sub !== o.sub) { o.raw = raw; o.sub = sub; txt(e.children[2], again(sub)); o.hintT = Math.max(o.hintT, 5); cls(e, 'calm', false); }
      return;
    }
    if (o.text && text) { o.next = { text: text, sub: raw }; o.swapT = 1; cls(e, 'done', true); cls(e, 'new', false); cls(e, 'calm', true); }   // tick the old one first
    else setObjective(text, raw);
  };
  // the keyboard put down for a gamepad (or back): a hint that names a button names the new one
  function newDevice() {
    H._dev = RP.In.lastDevice; var o = H.obj; if (!o.raw || typeof o.raw === 'string') return;
    o.sub = H.say(o.raw); txt(H.el.objective.children[2], again(o.sub)); o.hintT = Math.max(o.hintT, 6); cls(H.el.objective, 'calm', false);
  }
  H.card = function (kicker, title, place, secs) {
    var c = H.el.card; H.cardWas = [kicker || '', title || '', place || '']; H.cardWas.forEach(function (w, i) { txt(c.children[i], again(w)); });
    cls(c, 'on', true); H.cardT = secs || 5;
  };
  function renderSubs() {
    H._subRect = null;
    H.el.subs.innerHTML = H.subs.map(function (s) {
      var i = s.text.indexOf(': '), who = i > 0 && i < 18 ? s.text.slice(0, i) : '';
      return '<div>' + (who ? '<b>' + esc(again(who)) + '</b>' + esc(again(s.text.slice(i + 2))) : esc(again(s.text))) + '</div>';
    }).join('');
    Array.prototype.forEach.call(H.el.subs.children, H.hug);
  }
  // a subtitle's box, made as wide as its longest line: lines broken evenly are all shorter than the box they were broken in
  H.hug = function (d) {
    var r = document.createRange(), cs = getComputedStyle(d), w; d.style.width = ''; r.selectNodeContents(d); w = r.getBoundingClientRect().width;
    if (w > 0) d.style.width = Math.ceil(w + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) + 1 + 'px';
  };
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
  var KEYS = { fire: 'Click', interact: 'E', enter: 'F', cover: 'Q', jump: 'Space', reload: 'R' }, PADS = { fire: 'RT', interact: 'Y', enter: 'Y', cover: 'RB', jump: 'A', reload: 'X' };
  function keyCap(a) { return RP.In.lastDevice === 'pad' ? '<kbd class="pad">' + (PADS[a] || '') + '</kbd>' : '<kbd>' + t(KEYS[a] || '') + '</kbd>'; }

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
      html += '<div class="ws" data-cat="' + c + '" style="left:' + (50 + +m[0]) + '%;top:' + (50 + +m[1]) + '%"><img alt=""><span></span><u></u><b>' + (i + 1) + '</b></div>';
    });
    w.innerHTML = '<div class="wring"><svg viewBox="-100 -100 200 200"><circle r="46.2" fill="rgba(10,15,28,.62)"/>' + svg + '</svg>' + html + '<div class="wmid"></div></div>';
    H.wPaths = w.querySelectorAll('path'); H.wSlots = w.querySelectorAll('.ws'); H.wMid = w.querySelector('.wmid');
    H.wPaths.forEach(function (b) {   // a mouse that isn't captured can point and click
      b.addEventListener('mouseenter', function () { if (!RP.In.locked) H.wheelSel = b.getAttribute('data-cat'); });
      b.addEventListener('click', function () { H.wheelSel = b.getAttribute('data-cat'); H.closeWheel(true); });
    });
  }
  H.openWheel = function (p) {
    if (H.wheelOn || !p.alive) return;
    H.wheelOn = true; p.wheelOpen = true; H.wheelVec = { x: 0, y: 0 };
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
    if (p.vehicle && WP.DEFS[id].cat !== 'throw' && !RP.Vehicles.fits(id)) { RP.emit('callout', 'You need both hands for that one'); return; }
    if (WP.DEFS[id].cat === 'throw') { p.throwId = id; feed(t('{w} ready', { w: t(WP.DEFS[id].name) })); } else RP.Player.equip(p, id);
  }
  // phones: everything you carry, one tap each
  function cards(p) {
    var g = H.el.wheel.querySelector('.wgrid'), html = '';
    WP.CATS.forEach(function (c) {
      owned(p, c).forEach(function (id) {
        var on = id === p.cur || id === p.throwId, n = rounds(p, id);
        html += '<button class="wcard' + (on ? ' sel' : '') + (WP.DEFS[id].cat === 'throw' && !p.inv[id].reserve ? ' empty' : '') + '" data-id="' + id + '" data-no-ad-refresh><img alt="" src="' + H.gunIcon(id, p.inv[id].mods) + '"><b>' + esc(WP.DEFS[id].name) + '</b><span>' + n + '</span></button>';
      });
    });
    g.innerHTML = html;
    g.querySelectorAll('.wcard').forEach(function (b) { b.onclick = function () { var q = RP.G.player; H.closeWheel(false); if (q) take(q, b.getAttribute('data-id')); }; });
    var dr = $('wDrop'); dr.hidden = p.cur === 'fists'; dr.textContent = t('Drop the {w}', { w: t(WP.DEFS[p.cur].name) });
  }
  // Without the wheel: the mouse wheel goes through what you carry (bare hands only when that is a single weapon), and the
  // number keys are the wheel's slices, 1 at the top and on clockwise; the same number again is the next thing in that slice.
  // The hands follow a moment after the last notch, so going past a gun doesn't draw it. H.quick: what is chosen, {id, t}
  function carried(p) {
    var L = []; WP.CATS.forEach(function (c) { if (c !== 'throw') owned(p, c).forEach(function (id) { if (id !== 'fists' && (!p.vehicle || RP.Vehicles.fits(id))) L.push(id); }); });
    if (L.length < 2) L.push('fists'); return L;
  }
  function quick(p, dt) {
    var I = RP.In, q = H.quick, from = q ? q.id : p.swap && !p.swap.drawn ? p.swap.to : p.cur, id = null, wait = 0, L, n;
    for (n = 1; n <= 8; n++) if (I.take('slot' + n)) {
      L = owned(p, WP.CATS[n - 1]).filter(function (k) { return WP.DEFS[k].cat !== 'throw' || p.inv[k].reserve > 0; });
      if (n === 1) L.push(L.shift());   // (a blade or a bat first, then bare hands)
      if (WP.CATS[n - 1] === 'throw') from = L.length > 1 ? p.throwId : ''; id = L[(L.indexOf(from) + 1) % L.length];
      if (H.wheelOn) { H.wheelSel = WP.CATS[n - 1]; if (id && from === H.wheelPick[H.wheelSel]) H.wheelPick[H.wheelSel] = id; id = null; }
    }
    if (I.wheel && !H.wheelOn) { L = carried(p); n = L.indexOf(from); id = L[I.wheel > 0 ? (n + 1) % L.length : (Math.max(n, 0) + L.length - 1) % L.length]; wait = 0.18; }
    if (id) q = H.quick = { id: id, t: wait };
    if (!q) return;
    if (!p.alive || H.wheelOn) H.quick = null; else if ((q.t -= dt) <= 0) { H.quick = null; take(p, q.id); }
  }
  H.stepWheel = function (p, dt) {
    var I = RP.In;
    if (!RP.touch) quick(p, dt || 0);
    // (taken, not just read: a press stays on the list until the next simulation step, several frames away in slow motion)
    if (I.take('wheel')) { if (H.wheelOn && RP.touch) H.closeWheel(false); else H.openWheel(p); }
    if (!H.wheelOn) return;
    if (!p.alive) { H.closeWheel(false); return; }
    if (RP.touch) return;
    if (I.released('wheel')) { H.closeWheel(true); return; }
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
      var id = H.wheelPick[cat], src = id ? H.gunIcon(id, p.inv[id].mods) : '';
      if (s._src !== src) { s._src = src; s.firstChild.style.visibility = src ? '' : 'hidden'; if (src) s.firstChild.src = src; }
      txt(s.children[1], id ? rounds(p, id) : WP.CAT_NAMES[cat]); txt(s.children[2], list.length > 1 ? list.map(function (q) { return q === id ? '\u25cf' : '\u25cb'; }).join('') : '');
      cls(s, 'empty', !id); cls(s, 'sel', sel); cls(H.wPaths[i], 'sel', sel); cls(H.wPaths[i], 'empty', !id);
    }
    var pick = H.wheelPick[H.wheelSel], d = pick && (p.inv[pick].mods ? WP.eff(pick, p.inv[pick].mods) : WP.DEFS[pick]), html;
    if (!d) html = '<small>' + esc(WP.CAT_NAMES[H.wheelSel]) + '</small><b>None</b>';
    else {
      var bars = d.melee ? [['Damage', d.dmg / 50], ['Reach', d.reach / 1.8], ['Speed', d.speed / 1.3]] : d.cat === 'throw' ? [['Damage', d.dmg / 160], ['Radius', d.radius / 7]] :
        [['Damage', Math.min(1, d.dmg * (d.pellets || 1) / 120)], ['Fire rate', Math.min(1, d.rpm / 850)], ['Accuracy', 1 - Math.min(1, d.spread[1] / 5)], ['Range', Math.min(1, (d.range[1] || 120) / 250)]];
      html = '<small>' + esc(WP.CAT_NAMES[d.cat]) + '</small><b>' + esc(d.name) + '</b>' + bars.map(function (b) { return '<div class="bar"><span>' + b[0] + '</span><i><u style="width:' + Math.round(M.clamp(b[1], 0.05, 1) * 100) + '%"></u></i></div>'; }).join('') + (owned(p, H.wheelSel).length > 1 ? '<em>Scroll for the next</em>' : '');
    }
    if (H.wMid._h !== html) { H.wMid._h = html; H.wMid.innerHTML = html; }
  };

  // ------------------------------------------------------------------ phone buttons
  H.buildTouch = function () {
    document.querySelectorAll('#touch [data-ic]').forEach(function (b) { b.innerHTML = H.icon(b.getAttribute('data-ic')) + (b.getAttribute('data-word') ? '<i>' + b.getAttribute('data-word') + '</i>' : ''); });
    var e = H.el, w = $('tWheel'); w.appendChild(e.wIcon); w.appendChild(e.wAmmo); w.appendChild(e.wLoad); $('tThrow').appendChild(e.wThrowN);
    e.tl.appendChild(e.alert);
    // a tap on the objective brings its hint back (the touch layer lies over it, so the tap is looked for there)
    $('touch').addEventListener('touchstart', function (ev) {
      var t = ev.changedTouches[0], r = e.objective.getBoundingClientRect();
      if (t.clientX > r.left && t.clientX < r.right && t.clientY > r.top - 8 && t.clientY < r.bottom + 8) { H.obj.hintT = 6; cls(e.objective, 'calm', false); }
    }, { passive: true });
    H.tb = {}; ['tReload', 'tCover', 'tStealth', 'tThrow', 'tFire', 'tJump'].forEach(function (id) { H.tb[id] = $(id); });
  };
  // the big button shows a fist while nothing in the hands shoots, and in a fist fight Jump is the way to dodge
  function fightButtons(melee, brawl) {
    var f = H.tb.tFire, j = H.tb.tJump;
    if (f && H._tm !== melee) { H._tm = melee; f.innerHTML = H.icon(melee ? 'melee' : 'fire'); f.setAttribute('aria-label', melee ? 'Strike' : 'Fire'); }
    if (j && H._tj !== brawl) { H._tj = brawl; j.lastChild.textContent = brawl ? 'Dodge' : 'Jump'; j.setAttribute('aria-label', brawl ? 'Dodge' : 'Jump'); }
  }
  // the one contextual button: what it would do is written on it
  function useButton(act, text) {
    var b = H.el.tUse, on = !!text; if (!b) return;
    if (on) { txt(b, text); if (b._act !== act) { b._act = act; b.setAttribute('data-act', act); } }
    if (H._use !== on) { H._use = on; b.classList.toggle('show', on); document.body.classList.toggle('use', on); }
  }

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
    // (about to throw: only its dot)
    var lob = RP.Player.lobbing(p), showX = (p.aiming || p.hipT > 0.6 || (p.cover && p.cover.blind)) && !d.melee && !lob && !RP.Cam.scoped && p.alive;
    var spread = d.spread ? RP.Player.spreadOf(p, d) : 1;
    var gap = Math.max(3, (Math.tan(spread * Math.PI / 180) / Math.tan(RP.R.camera.fov * Math.PI / 360) * window.innerHeight * 0.5 + 3) / (RP.uiScale || 1));   // CSS px inside the scaled HUD
    css(e.cross, '--gap', gap.toFixed(1) + 'px');
    cls(e.cross, 'on', showX || lob); cls(e.cross, 'dot', lob); cls(e.cross, 'enemy', H.overEnemy && !lob); cls(e.cross, 'lock', RP.Cam.lock); cls(e.cross, 'blocked', H.blocked && showX);
    if (H._sc !== !!RP.Cam.scoped) { H._sc = !!RP.Cam.scoped; document.body.classList.toggle('scoped', H._sc); }
    // ---- weapon: its outline and rounds; gone after a few quiet seconds (phones keep it, it is a button)
    // (while you change over, the one you are changing to)
    var sid = H.quick && WP.DEFS[H.quick.id].cat !== 'throw' ? H.quick.id : p.swap ? p.swap.to : p.cur; if (!p.inv[sid]) sid = p.cur;
    var si = p.inv[sid], sd = sid === p.cur ? d : si.mods ? WP.eff(sid, si.mods) : WP.DEFS[sid], key = sid + (si.mods ? JSON.stringify(si.mods) : '');
    if (key !== H._wKey) { H._wKey = key; e.wIcon.src = H.gunIcon(sid, si.mods); txt(e.wName, t(sd.name)); H.nameT = 3; H.lastAction = RP.G.time; }
    if (H.nameT > 0) H.nameT -= dt; cls(e.wName, 'on', H.nameT > 0 || p.aiming);
    cls(e.wAmmo, 'none', sd.melee);
    if (!sd.melee) { txt(e.wMag, si.mag); txt(e.wRes, si.reserve); cls(e.wAmmo, 'low', si.mag <= Math.ceil(sd.mag * 0.25)); cls(e.wAmmo, 'out', si.mag === 0); }
    var rl = p.reload && !d.melee ? (p.reload.type === 'shell' ? (inv.mag + p.reload.t / (p.reload.per || 0.5)) / d.mag : p.reload.t / p.reload.dur) : 0;
    css(e.wLoad, 'transform', 'scaleX(' + M.clamp(rl, 0, 1).toFixed(3) + ')');
    var tw = p.inv[p.throwId], tn = tw ? tw.reserve : 0;
    if (H._tw !== p.throwId) { H._tw = p.throwId; e.wThrowI.src = H.gunIcon(p.throwId); }
    txt(e.wThrowN, tn); cls(e.wThrow, 'none', !tn);
    var active = RP.G.time - H.lastAction < 6 || p.aiming || A.level > 0 || H.nameT > 0 || p.reload;
    H.fade = M.approach(H.fade, active ? 1 : 0, active ? 6 : 1.2, dt); css(e.br, 'opacity', H.fade.toFixed(2));
    var brawl = !!(d.melee && RP.AI.squad.brawl); if (H._bw !== brawl) { H._bw = brawl; document.body.classList.toggle('brawl', brawl); }
    if (RP.touch) fightButtons(!!d.melee, brawl);
    // ---- map and ring; faint while aiming, when your back is over that corner
    if (!RP.touch) css(e.bl, 'opacity', (1 - 0.62 * p.aimW).toFixed(2));
    drawMap(p, dt); cls(e.stealthTag, 'on', p.stealth);
    if (H._drv !== !!p.vehicle) { H._drv = !!p.vehicle; document.body.classList.toggle('driving', H._drv); }
    speed(p.vehicle);
    // ---- prompts
    if (RP.touch) {
      if (lob) useButton('reload', t('Put it away')); else if (p.tdTarget) useButton('fire', t('Takedown')); else if (H.interact) useButton('interact', H.interact); else if (p.vehicle) useButton('enter', t('Get out')); else useButton('', '');
      cls(H.tb.tReload, 'hide', d.melee); cls(H.tb.tThrow, 'hide', !tn); cls(H.tb.tStealth, 'lit', p.stealth); cls(H.tb.tCover, 'lit', p.state === 'cover');
    } else {
      var pr = '';
      if (lob) pr = t(p.lob.me ? 'Too close to you' : 'Let go to throw') + keyCap('reload') + t('Put it away');
      else if (p.tdTarget) pr = keyCap('fire') + t('Takedown');
      else if (H.interact) pr = keyCap('interact') + esc(H.interact);
      else if (brawl && RP.G.time - RP.AI.squad.brawl < 5) pr = keyCap('fire') + t('Strike') + keyCap('jump') + t('Dodge');
      else if (p.state === 'cover' && p.st < 3.5) pr = keyCap('cover') + t('Leave cover') + (p.cover && p.cover.low ? keyCap('jump') + t('Vault') : '');
      else if (!d.melee && !p.reload && inv.mag === 0 && inv.reserve > 0) pr = keyCap('reload') + t('Reload');
      if (pr && H._pr !== pr) { H._pr = pr; e.prompt.innerHTML = pr; }
      cls(e.prompt, 'on', !!pr);
    }
    // ---- objective, card, callout, subtitles
    var o = H.obj;
    if (H._dev !== RP.In.lastDevice) newDevice();
    if (o.swapT > 0) { o.swapT -= dt; if (o.swapT <= 0 && o.next) setObjective(o.next.text, o.next.sub); }
    else if (o.hintT > 0) { o.hintT -= dt; if (o.hintT <= 4.5) cls(e.objective, 'new', false); if (o.hintT <= 0) cls(e.objective, 'calm', true); }
    if (H.cardT > 0.01 && (p.aiming || p.hipT > 0 || RP.AI.squad.brawl)) H.cardT = 0.01;   // the mission's title gets out of the way of a fight
    if (H.cardT > 0) { H.cardT -= dt; if (H.cardT <= 0) cls(e.card, 'on', false); }
    if (H.callT > 0) H.callT -= dt;
    if (H.calls.length && !(H.callT > 0.7)) callout(H.calls.shift()); else if (H.callT <= 0) cls(e.callout, 'on', false);
    var ch = false;
    for (i = H.subs.length - 1; i >= 0; i--) { H.subs[i].t -= dt; if (H.subs[i].t <= 0) { H.subs.splice(i, 1); ch = true; } }
    if (ch) renderSubs();
    alertRow(A, dt); tailRow(); marker(p); awareness(p); heads(p); grenades(p);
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
        if (L > 1.5) { var dv = _md.subVectors(ap, mz).divideScalar(L), wh = RP.W.ray(mz.x, mz.y, mz.z, dv.x, dv.y, dv.z, L - 0.6, RP.Combat.yours); H.blocked = !!(wh && wh.t < 40); }
      }
    }
  };
  function alertRow(A, dt) {
    var a = H.el.alert, l = A.level, hunt = l > 0 && A.coolT > 0.8;
    if (H._al > 0 && l === 0) H.lostT = 3; H._al = l; if (H.lostT > 0) H.lostT -= dt;
    cls(a, 'on', l > 0 || H.lostT > 0); cls(a, 'hunt', hunt); cls(a, 'lost', l === 0);
    txt(a.children[0], t(l === 0 ? 'You lost them' : hunt ? 'Searching' : 'Alert'));
    var pips = a.children[1].children; for (var i = 0; i < 5; i++) cls(pips[i], 'on', i < l);
    css(a.children[2].firstChild, 'transform', 'scaleX(' + (hunt ? M.clamp(1 - A.coolT / (TU.alertCool[l] || 20), 0, 1) : l > 0 ? 1 : 0).toFixed(3) + ')');
  }
  // following somebody (tail.js): how sure they are, and why
  function tailRow() {
    var e = H.el.tail, m = RP.G.mission, s = m && m.tl, on = !!(s && s.line && m.step > 0 && s.bye == null && !RP.Cam.scoped); if (on !== H._tail) { H._tail = on; H._rects = null; } cls(e, 'on', on); if (!on) return;
    css(e.children[1].firstChild, 'transform', 'scaleX(' + s.meter.toFixed(3) + ')'); txt(e.children[2], again(s.line));
    var w = s.w || 0, box = e.children[3].children, full = w ? RP.TailBeats.full() : 3; cls(e, 'marks', w > 0); for (var i = 0; i < 4; i++) { cls(box[i], 'x', i < w); cls(box[i], 'no', i >= full); }   // (mistakes: a cross for each, an empty box for each still to spare)
    cls(e, 'hot', s.meter > 0.66); cls(e, 'good', s.good); cls(e, 'up', !!s.rise); cls(e, 'half', s.eye === 1); cls(e, 'open', s.eye === 2);
  }
  // Where the objective is: a gold diamond over it with the distance; off screen it waits at the edge with a pointer the
  // way to go, stepping round whatever is in the corners. Hidden once you are there and through a scope, faint while aiming.
  function room(r) { var ui = RP.uiScale || 1; return [r.left - 22 * ui, r.top - 30 * ui, r.right + 22 * ui, r.bottom + 16 * ui]; }   // the diamond has its distance under it
  function marker(p) {
    var ob = RP.G.objPos, om = H.el.objMark, on = false;
    if (ob && p.alive && !RP.G.over && !RP.Cam.scoped && !(H.cardT > 0)) {   // (not through the title while that is up)
      var cam = RP.R.camera, ui = RP.uiScale || 1, sw = window.innerWidth, sh = window.innerHeight, mg = 40 * ui;
      var dist = Math.hypot(ob.x - p.pos.x, ob.y - p.pos.y, ob.z - p.pos.z);
      if (dist > 3) {
        on = true;
        _om.set(ob.x, ob.y + 1.6, ob.z).applyMatrix4(cam.matrixWorldInverse);
        var behind = _om.z > -0.2, ox, oy;
        if (behind) { ox = _om.x * 1e4; oy = (Math.abs(_om.z) + 0.5) * 1e4; }   // behind you: on the bottom edge, to the side it lies
        else { _om.applyMatrix4(cam.projectionMatrix); ox = _om.x * 0.5 * sw; oy = -_om.y * 0.5 * sh; }
        var hx = sw / 2 - mg, hy = sh / 2 - mg, edge = behind || Math.abs(ox) > hx || Math.abs(oy) > hy;
        if (edge) { var kk = Math.min(hx / Math.max(1e-3, Math.abs(ox)), hy / Math.max(1e-3, Math.abs(oy))); ox *= kk; oy *= kk; }
        var x = sw / 2 + ox, y = sh / 2 + oy;
        if (H._inCar !== !!p.vehicle) { H._inCar = !!p.vehicle; H._rects = null; }
        if (!H._rects) {   // measured once per window size and objective
          H._rects = (RP.touch ? ['tl', 'bl', 'tWheel', 'tPause'] : ['tl', 'bl', 'br', 'alert']).concat(p.vehicle ? 'speed' : [], H._tail ? 'tail' : []).map(function (id) { var r = $(id).getBoundingClientRect(); return room(r); });
          if (RP.touch) { var bk = 246 * (parseFloat(getComputedStyle(document.body).getPropertyValue('--k')) || 1); H._rects.push([sw - bk, sh - bk, sw + 99, sh + 99]); }   // the thumb's buttons
        }
        // and round the words somebody is saying, whenever they change
        if (!H._subRect) { var sb = H.el.subs, s0 = sb.firstChild, u = [1e9, 0, 0, 0]; for (; s0; s0 = s0.nextSibling) { var sr = s0.getBoundingClientRect(); u = [Math.min(u[0], sr.left), u[1] || sr.top, Math.max(u[2], sr.right), sr.bottom]; } H._subRect = room({ left: u[0], top: u[1], right: u[2], bottom: u[3] }); }
        for (var i = 0; i <= H._rects.length; i++) {
          var q = H._rects[i] || H._subRect; if (x < q[0] || x > q[2] || y < q[1] || y > q[3]) continue;
          var up = y - q[1], dn = q[3] - y, lf = x - q[0], rt = q[2] - x; if (q[1] < mg) up = 1e9; if (q[3] > sh - mg) dn = 1e9; if (q[0] < mg) lf = 1e9; if (q[2] > sw - mg) rt = 1e9;
          var m = Math.min(up, dn, lf, rt); if (m === up) y = q[1]; else if (m === dn) y = q[3]; else if (m === lf) x = q[0]; else x = q[2];
        }
        om.style.transform = 'translate(' + (x / ui).toFixed(1) + 'px,' + (y / ui).toFixed(1) + 'px)';
        css(om, '--r', Math.atan2(oy, ox).toFixed(2) + 'rad'); cls(om, 'edge', edge); cls(om, 'dim', p.aiming);
        txt(om.lastChild, Math.round(dist) + ' m');
      }
    }
    cls(om, 'on', on);
  }
  // those nearest to noticing you, three at most: an eye on a ring round the middle, on the side each is on, filling as he grows
  // sure. (Somebody already out looking for you starts from sure enough: his eye fills from there.)
  // On a phone they stand in a row above the crosshair, make way for a line shown there, and a small screen puts the goal's
  // small print away meanwhile (class noticed): the two would lie on top of each other.
  var _aw = [], _at = [];
  function apart(v, gap) { for (var k = 0; k < 2; k++) for (var i = 0; i < _at.length; i++) if (Math.abs(v - _at[i]) < gap) v = _at[i] + (v < _at[i] ? -gap : gap); _at.push(v); return v; }   // (two eyes never on top of each other)
  function awareness(p) {
    var box = H.el.aware, n = 0; _aw.length = _at.length = 0;
    if (p.alive && !RP.G.over && !(RP.touch && H.callT > 0)) RP.G.guards.forEach(function (g) { if (!g.alive || g.down || g.ghost || g.state === 'combat') return; g._k = g.state === 'search' ? (g.aware - 0.3) / 0.7 : g.aware; if (g._k > 0.05) _aw.push(g); });
    if (_aw.length > 1) _aw.sort(function (a, b) { return b._k - a._k; });
    for (; n < 3 && n < _aw.length; n++) {
      var g = _aw[n], d = box.children[n], k = Math.min(1, g._k).toFixed(2);
      if (!d) {
        d = document.createElement('div'); box.appendChild(d);
        d.innerHTML = '<b></b><svg viewBox="0 0 44 28" width="44" height="28"><defs><linearGradient id="awG' + n + '" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e8c547"/><stop offset="0" stop-color="rgba(16,22,36,.6)"/></linearGradient></defs><path d="M3 14 Q22 -4 41 14 Q22 32 3 14 Z" fill="url(#awG' + n + ')" stroke="#fff" stroke-width="2.2"/><circle cx="22" cy="14" r="4.4" fill="#fff"/></svg>';
        d._s = d.getElementsByTagName('stop');
      }
      css(d, 'opacity', (Math.min(1, 0.35 + g._k * 1.2) * (n ? 0.8 : 1)).toFixed(2)); 
      var a = -M.wrap(Math.atan2(g.pos.x - p.pos.x, g.pos.z - p.pos.z) - RP.Cam.yaw);
      if (RP.touch) { css(d, '--x', apart(Math.sin(a) * 84, 44).toFixed(0) + 'px'); css(d, '--p', (a * DEG).toFixed(1) + 'deg'); } else css(d, '--a', apart(a * DEG, 22).toFixed(1) + 'deg');
      if (d._k !== k) { d._k = k; d._s[0].setAttribute('offset', k); d._s[1].setAttribute('offset', k); }
      cls(d, 'hot', g._k > 0.75);
    }
    if (n) H.awT = RP.G.time; cls(H.el.hud, 'noticed', H.awT >= 0 && Math.abs(RP.G.time - H.awT) < 0.8);
    for (; n < box.children.length; n++) css(box.children[n], 'opacity', '0');
  }
  // over the head of a guard in view: what he is about to do that you can still do something about
  function heads(p) {
    var box = H.el.heads, n = 0, cam = RP.R.camera, ui = RP.uiScale || 1, L = RP.G.guards;
    if (p.alive && !RP.G.over && !RP.Cam.scoped) for (var i = 0; i < L.length && n < 5; i++) {
      var g = L[i]; if (!g.alive || g.down || g.ghost) continue;
      var blow = g.blow && !g.blow.done ? g.blow.k : -1, call = g.callT > 0, ask = g.state === 'suspicious';
      if ((blow < 0 && !call && !ask) || g.pos.distanceTo(p.pos) > 45) continue;
      g.actor.head(_om); _om.y += blow < 0 ? 0.3 : 0.05; _om.applyMatrix4(cam.matrixWorldInverse); var vx = _om.x, out = _om.z > -0.3;
      if (!out) { _om.applyMatrix4(cam.projectionMatrix); out = Math.abs(_om.x) > (blow < 0 ? 1 : 0.94) || Math.abs(_om.y) > 0.96; }
      if (out) { if (blow < 0) continue; _om.x = vx < 0 ? -0.86 : 0.86; _om.y = 0; }   // a blow coming from outside the view: at the edge, on his side
      var d = box.children[n]; if (!d) { d = document.createElement('div'); d.innerHTML = '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18"/><circle cx="22" cy="22" r="18"/></svg><b></b>'; box.appendChild(d); }
      n++; css(d, 'transform', 'translate(' + ((_om.x * 0.5 + 0.5) * window.innerWidth / ui).toFixed(1) + 'px,' + ((0.5 - _om.y * 0.5) * window.innerHeight / ui).toFixed(1) + 'px)');
      cls(d, 'blow', blow >= 0); cls(d, 'call', blow < 0 && call); css(d, 'opacity', '1');
      if (blow >= 0) css(d.firstChild, 'transform', 'scale(' + (1.7 - blow * 0.95).toFixed(2) + ')');
      else { css(d.firstChild, 'transform', 'rotate(-90deg)'); txt(d.lastChild, call ? '!' : '?'); if (call) css(d.firstChild.lastChild, 'stroke-dashoffset', (113.1 * (1 - M.clamp(g.callT / (g.callT0 || 1.6), 0, 1))).toFixed(1)); }
    }
    for (; n < box.children.length; n++) css(box.children[n], 'opacity', '0');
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
  function speed(v) {
    var s = H.el.speed; cls(s, 'on', !!v); if (!v) return;
    txt(s.children[0], v.ty.water ? Math.round(Math.abs(v.v) * 1.944) : Math.round(Math.abs(v.v) * 3.6)); txt(s.children[1], t(v.ty.water ? 'kn' : 'km/h'));
    var hp = M.clamp(v.hp / (v.ty.hp || v.hpMax || 100), 0, 1); css(s.children[2].firstChild, 'transform', 'scaleX(' + (hp || 0).toFixed(2) + ')'); cls(s, 'bad', hp < 0.35);
  }

  // ------------------------------------------------------------------ the map
  // Ground and sea are a small picture (mapkit.js, K.minimap); roads, squares and buildings are shapes in metres drawn
  // over it each frame, so their edges are sharp at any size. The view widens in a car.
  function arc(c, x, r, a0, a1, w, col, back) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(x, x, r, a0, a1, !!back); c.stroke(); }
  function drawMap(p, dt) {
    var c = H.mm, S = H.el.minimap.width, k = H.mmK, C = S / 2, mm = RP.map && RP.map.minimap; if (!mm) return;
    var R = C - 9 * k, yaw = RP.Cam.yaw, cy = Math.cos(yaw), sy = Math.sin(yaw), at = p.rpos || p.pos;
    var want = p.vehicle ? 150 + Math.min(110, Math.abs(p.vehicle.v) * 4) : 100; H.span = H.span == null ? want : M.damp(H.span, want, 2, dt);
    var s = 2 * R / H.span, half = H.span / 2;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S); c.save();
    c.beginPath(); c.arc(C, C, R, 0, 6.2832); c.clip(); c.fillStyle = '#14304a'; c.fillRect(0, 0, S, S);
    // the way you look is up: metres on the ground straight to pixels
    c.setTransform(-cy * s, -sy * s, sy * s, -cy * s, C + (cy * at.x - sy * at.z) * s, C + (sy * at.x + cy * at.z) * s);
    c.imageSmoothingEnabled = true; c.drawImage(mm.canvas, mm.x0, mm.z0, mm.w, mm.h);
    c.lineCap = 'round'; c.lineJoin = 'round';
    var i, j, r, x0 = at.x - half, x1 = at.x + half, z0 = at.z - half, z1 = at.z + half;
    for (i = 0; i < mm.roads.length; i++) { r = mm.roads[i]; if (r.x1 < x0 || r.x0 > x1 || r.z1 < z0 || r.z0 > z1) continue; c.lineWidth = Math.max(r.w, 3); c.strokeStyle = r.main ? '#a9afb9' : '#8d95a3'; c.stroke(r.path); }
    c.fillStyle = '#8d95a3'; mm.squares.forEach(function (q) { c.fillRect(q[0], q[1], q[2] - q[0], q[3] - q[1]); });
    c.lineWidth = 1 / s;
    for (i = Math.floor(x0 / mm.cell); i <= Math.floor(x1 / mm.cell); i++) for (j = Math.floor(z0 / mm.cell); j <= Math.floor(z1 / mm.cell); j++) {
      var q = mm.cells[i + ',' + j]; if (!q) continue;
      if (q.house) { c.fillStyle = '#4c566b'; c.fill(q.house); } if (q.mark) { c.fillStyle = '#b3965a'; c.fill(q.mark); }
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    function X(x, z) { return C + (-cy * (x - at.x) + sy * (z - at.z)) * s; } function Y(x, z) { return C - (sy * (x - at.x) + cy * (z - at.z)) * s; }
    // where they are looking for you
    var A = RP.Alert;
    if (A.level > 0 && A.searchCentre) {
      c.beginPath(); c.arc(X(A.searchCentre.x, A.searchCentre.z), Y(A.searchCentre.x, A.searchCentre.z), A.searchR * s, 0, 6.2832);
      c.fillStyle = 'rgba(224,74,60,0.17)'; c.fill(); c.strokeStyle = 'rgba(240,110,96,0.75)'; c.lineWidth = 1.2 * k; c.stroke();
    }
    // first aid, armour and ammunition nearby
    (RP.Items.list || []).forEach(function (it) {
      if (it.gone || (it.kind !== 'health' && it.kind !== 'armour' && it.kind !== 'ammo')) return; var ip = it.g.position, x = X(ip.x, ip.z), y = Y(ip.x, ip.z), u = 3.1 * k;
      if (Math.hypot(x - C, y - C) > R) return;
      c.fillStyle = it.kind === 'health' ? '#8fd6a0' : it.kind === 'armour' ? '#7fb4ee' : '#e9dcb6';
      if (it.kind === 'health') { c.fillRect(x - u, y - u / 3, u * 2, u * 2 / 3); c.fillRect(x - u / 3, y - u, u * 2 / 3, u * 2); } else c.fillRect(x - u * 0.7, y - u * 0.7, u * 1.4, u * 1.4);
    });
    // Halcyon's cars, then their men: red once they are after you, pale (with the way they look) while they are calm. An
    // arrow head up or down instead of a dot: on another floor
    RP.Vehicles.list.forEach(function (v) { if (!v.crew || v.dead) return; tri(c, X(v.pos.x, v.pos.z), Y(v.pos.x, v.pos.z), 6 * k, -(v.yaw - yaw), '#ea5546'); });
    RP.G.guards.forEach(function (g) {
      if (!g.alive || g.ghost || g.seat) return; var calm = g.state !== 'combat' && g.state !== 'search', gd = g.pos.distanceTo(p.pos); if (calm && gd > 50) return;
      var x = X(g.pos.x, g.pos.z), y = Y(g.pos.x, g.pos.z), dy = g.pos.y - p.pos.y, col = g.state === 'combat' ? '#ea5546' : calm && g.state !== 'suspicious' ? '#ece6d8' : '#f0c94e';
      if (calm) {
        var ga = -(g.yaw - yaw) - Math.PI / 2, f = (g.ty.fov || 110) / 2 / DEG, l = 13 * s, gr = c.createRadialGradient(x, y, 0, x, y, l);
        gr.addColorStop(0, 'rgba(240,232,210,0.42)'); gr.addColorStop(1, 'rgba(240,232,210,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(x, y); c.arc(x, y, l, ga - f, ga + f); c.closePath(); c.fill();
      }
      if (Math.abs(dy) > 3) tri(c, x, y, 4.6 * k, dy > 0 ? 0 : Math.PI, col); else { c.beginPath(); c.arc(x, y, 3.5 * k, 0, 6.2832); c.fillStyle = col; c.fill(); c.lineWidth = 1 * k; c.strokeStyle = 'rgba(8,12,22,0.8)'; c.stroke(); }
    });
    // the objective, held at the edge when it is further than the map reaches
    var ob = RP.G.objPos;
    if (ob) {
      var ox = X(ob.x, ob.z) - C, oy = Y(ob.x, ob.z) - C, L = Math.hypot(ox, oy), lim = R - 8 * k; if (L > lim) { ox *= lim / L; oy *= lim / L; }
      c.save(); c.translate(C + ox, C + oy); c.rotate(Math.PI / 4); c.fillStyle = '#f2c14e'; c.strokeStyle = '#10131c'; c.lineWidth = 1.5 * k; c.beginPath(); c.rect(-4.4 * k, -4.4 * k, 8.8 * k, 8.8 * k); c.stroke(); c.fill(); c.restore();
    }
    tri(c, C, C, 7 * k, -(p.yaw - yaw), '#ffffff', true);
    // north
    var nx = -sy * (R - 9 * k), nz = -cy * (R - 9 * k);   // north is -z
    c.fillStyle = 'rgba(246,241,231,0.85)'; c.font = '600 ' + (10 * k).toFixed(1) + 'px Barlow, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', C + nx, C - nz);
    c.restore();
    // ---- the ring
    var up = 164 / DEG, b0 = 98 / DEG, rr = C - 4.2 * k, hp = M.clamp(p.hp / TU.maxHealth, 0, 1), ar = M.clamp(p.armour / TU.maxArmour, 0, 1), dark = 'rgba(8,12,22,0.62)';
    H.hpLag = H.hpLag == null || H.hpLag < hp ? hp : M.approach(H.hpLag, hp, 0.5, dt);
    c.lineCap = 'butt';
    arc(c, C, rr, b0, b0 + up, 6.4 * k, dark); arc(c, C, rr, 82 / DEG, 82 / DEG - up, 6.4 * k, dark, true);
    if (H.hpLag > hp) arc(c, C, rr, b0 + up * hp, b0 + up * H.hpLag, 4 * k, '#e04a3c');
    if (hp > 0) arc(c, C, rr, b0, b0 + up * hp, 4 * k, hp < 0.35 ? (Math.sin(RP.G.time * 8) > 0 ? '#ff6a5a' : '#c93a2d') : '#8fd6a0');
    if (ar > 0) arc(c, C, rr, 82 / DEG, 82 / DEG - up * ar, 4 * k, '#7fb4ee', true);
    var nt = b0 + up * TU.regenTo; arc(c, C, rr, nt - 0.012, nt + 0.012, 6.4 * k, 'rgba(8,12,22,0.9)');
    if (p.stamina < 0.98) arc(c, C, R - 3 * k, Math.PI / 2 + 0.9 * p.stamina, Math.PI / 2 - 0.9 * p.stamina, 2.4 * k, p.stamina < 0.2 ? '#f0c94e' : 'rgba(255,255,255,0.9)', true);
  }
  function tri(c, x, y, r, a, col, notch) {   // an arrow head pointing up, turned by a
    c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.75, r * 0.85); if (notch) c.lineTo(0, r * 0.4); c.lineTo(-r * 0.75, r * 0.85); c.closePath();
    c.lineWidth = r * 0.3; c.strokeStyle = 'rgba(8,12,22,0.85)'; c.stroke(); c.fillStyle = col; c.fill(); c.restore();
  }
})();
