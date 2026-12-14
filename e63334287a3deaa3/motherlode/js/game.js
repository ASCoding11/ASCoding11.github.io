/*
 * Motherlode: the page. Input, camera, HUD, panels, saving and the main loop. The economy is core.js (no page),
 * the picture is world.js; this file only reads the core's state and calls its actions.
 *
 * Save: Tycoon.store('motherlode:v1') holds core.serialize() plus the settings in S.set (graphics q, sound sfx,
 * music mus, sci number format, buy mode). Saved every 5 s, on every purchase, and when the page is hidden or closed.
 * Offline earnings are paid once when the page opens (core.offline) and again when a tab comes back after more than a
 * minute hidden; the welcome-back card only reports what was already added.
 * For the site's wallet: window.Motherlode = { core, world, save, ... } and a 'tycoon:ready' event on document once
 * the save is loaded (see the hooks at the top of core.js).
 * Dev switches (?dev=1 on localhost or under automation): money, skip time, a late-game save, perks.
 */
(function () {
  'use strict';
  var T = window.Tycoon, D = window.MLData;
  var $ = function (id) { return document.getElementById(id); };
  function t(s, v) { var L = window.BackRoomLang, r = L ? L.t(s, v) : s; return v ? String(r).replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }) : r; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // Tycoon.fmt, but only trailing zeros after a decimal point are dropped (Tycoon.fmt turns 140M into 14M; reported)
  function fmt(n) {
    var s = T.fmt(n);
    if (typeof n === 'number' && isFinite(n) && Math.abs(n) >= 1000 && !(T.sci && Math.abs(n) >= 1e6)) {
      var a = Math.abs(n), k = Math.floor(Math.log10(a) / 3), v = a / Math.pow(1000, k);
      if (v >= 999.5) { v /= 1000; k++; }
      var d = v >= 100 ? 0 : v >= 10 ? 1 : 2, txt = v.toFixed(d);
      if (txt.indexOf('.') >= 0) txt = txt.replace(/0+$/, '').replace(/\.$/, '');
      s = (n < 0 ? '-' : '') + txt + s.replace(/^-?[\d.]+/, '');
    }
    return s;
  }
  function money(n) { return (n < 0 ? '-$' : '$') + fmt(Math.abs(n)); }
  function tons(n) { return T.fmt(n) + ' t'; }
  function perSec(s) { return t('{v}/s', { v: s }); }
  function clock(sec) {
    sec = Math.max(0, Math.ceil(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return h ? h + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s : m + ':' + (s < 10 ? '0' : '') + s;
  }
  function away(sec) { var h = Math.floor(sec / 3600), m = Math.round(sec % 3600 / 60); return h ? t('{h} h {m} min', { h: h, m: m }) : t('{m} min', { m: Math.max(1, m) }); }

  // ---------------------------------------------------------------- load
  var store = T.store('motherlode:v1', 1, MLCore.migrate);
  var saved = null; try { saved = store.load(); } catch (e) { saved = null; }
  var core = MLCore.create(saved, Date.now()), S = core.S;
  var touchDev = window.matchMedia && matchMedia('(pointer:coarse)').matches;
  function setDefaults() {
    var s = S.set;
    if (['low', 'medium', 'high'].indexOf(s.q) < 0) s.q = touchDev ? 'low' : 'medium';
    if (typeof s.sfx !== 'number') s.sfx = 0.7;
    if (typeof s.mus !== 'number') s.mus = 0.35;
    if (typeof s.sci !== 'boolean') s.sci = false;
    if ([1, 10, 25, 100, 'next', 'max'].indexOf(s.mode) < 0) s.mode = 1;
  }
  setDefaults();
  T.sci = S.set.sci;
  var devOK = /[?&]dev=1\b/.test(location.search) && (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || navigator.webdriver);

  var canvas = $('view'), world;
  try { world = MLWorld.create(canvas, { touch: touchDev, quality: S.set.q }); }
  catch (e) { $('loading').textContent = t('This game needs WebGL, which this browser has turned off.'); return; }
  function resize() { world.resize(window.innerWidth, window.innerHeight); world.limits(Math.max(0, S.mines[S.cur].shafts.length - 1)); }
  window.addEventListener('resize', resize);
  resize();
  world.setMine(S.cur, core);
  var cam = world.cam;
  function homeView(snap) {
    cam.tdist = world.fitDist(); cam.tx = 1; cam.ty = -3.5; cam.tyaw = 0;
    if (snap) { cam.x = cam.tx; cam.y = cam.ty; cam.dist = cam.tdist; cam.yaw = 0; }
  }
  homeView(true);
  MLAudio.set(S.set.sfx, S.set.mus);

  var wiping = false;
  function save() { if (wiping) return; core.tick(0, Date.now()); store.save(core.serialize()); }
  var lastSave = 0;

  // ---------------------------------------------------------------- toasts and floating text
  function toast(title, text, cls) {
    var box = $('toasts'), el = document.createElement('div');
    el.className = 'toast ' + (cls || ''); el.innerHTML = '<b>' + esc(title) + '</b>' + (text ? esc(text) : '');
    box.appendChild(el); while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3600);
  }
  var floats = [];
  function floatText(txt, wx, wy, wz) {
    if (floats.length > 8) return;
    var el = document.createElement('div'); el.className = 'float'; el.textContent = txt;
    $('labels').appendChild(el); floats.push({ el: el, x: wx, y: wy, z: wz, t: 0 });
  }

  // ---------------------------------------------------------------- events from the economy
  var sellAcc = 0, sellT = 0;
  function handleEvents() {
    var ev = core.ev;
    for (var k = 0; k < ev.length; k++) {
      var e = ev[k], here = e.m === S.cur;
      switch (e.k) {
        case 'dig': if (here) MLAudio.play('pick'); break;
        case 'load': if (here && e.amt > 0) MLAudio.play('clank'); break;
        case 'unload': if (here) MLAudio.play('bell'); break;
        case 'sell':
          if (here) { sellAcc += e.cash; world.sold(); MLAudio.play('cash'); }
          break;
        case 'rare':
          toast(e.isNew ? t('New specimen: {n}', { n: t(e.name) }) : t('Specimen: {n}', { n: t(e.name) }), e.isNew ? t('Added to the Journal. +2 RP') : t('A duplicate, sold for a minute of that shaft\'s ore. +1 RP'), 'rare');
          if (here) { var y = world.floorY(e.i); world.burst('rare', world.FACE, y + 1.6, -1.2, null, 30); }
          MLAudio.play('rare'); break;
        case 'milestone':
          if (here) {
            var nm = e.kind === 'shaft' ? t('Shaft {n}', { n: e.i + 1 }) : deptName(e.kind);
            toast(t('{n}: level {l}', { n: nm, l: e.L }), t('Output doubled!'));
            MLAudio.play('milestone');
          }
          break;
        case 'buy': MLAudio.play('buy'); dirtySave = true; break;
        case 'shaft':
          if (here) { world.excavate(e.i); MLAudio.play('dig'); cam.ty = Math.max(cam.minY, world.floorY(e.i) + 1.5); }
          toast(t('Shaft {n} opened', { n: e.i + 1 }), t(oreName(e.m, e.i)) + ' · ' + t('{d} m deep', { d: core.depth(e.i) })); dirtySave = true;
          window.BackRoomStats && BackRoomStats.max('shafts', totalShafts());
          break;
        case 'mine': toast(t('{n} is open', { n: t(D.REGIONS[e.m].name) }), t('Open the World map to go there.')); MLAudio.play('milestone'); dirtySave = true; break;
        case 'hire': MLAudio.play('hire'); dirtySave = true; break;
        case 'ability': MLAudio.play('ability'); break;
        case 'research': MLAudio.play('buy'); dirtySave = true; break;
        case 'charter': MLAudio.play('milestone'); dirtySave = true; break;
        case 'goal': goalDone(e); break;
        case 'ach': toast(t('Achievement: {n}', { n: t(e.name) }), ''); MLAudio.play('goal'); badge.journal = true; break;
        case 'prestige': toast(t('Redeveloped: +{p} PP', { p: e.pts }), t('Spend them in the Charter on the World map.')); dirtySave = true; break;
      }
    }
    ev.length = 0;
    sellT += 1;
    if (sellAcc > 0 && sellT > 18) { floatText('+' + money(sellAcc), world.DOORX, 4.5, -3); world.burst('coin', world.DOORX, 3.5, -3); sellAcc = 0; sellT = 0; }
  }
  var dirtySave = false, badge = { journal: false };
  function goalDone(e) {
    var g = $('goal'); g.classList.remove('done'); void g.offsetWidth; g.classList.add('done');
    toast(t('Goal done'), t(e.text)); MLAudio.play('goal');
  }
  function totalShafts() { var n = 0; S.mines.forEach(function (M) { n += M.shafts.length; }); return n; }
  function oreName(m, i) { return D.ORES[D.REGIONS[m].ores[i]].name; }
  function deptName(kind) { return kind === 'lift' ? t('Lift') : kind === 'yard' ? t('Warehouse') : kind === 'smelt' ? t('Smelter') : kind === 'rack' ? t('Thaw racks') : t('Shaft'); }

  // ---------------------------------------------------------------- labels in the scene
  var labels = {}, lblBox = $('labels');
  function lbl(id, cls, html) {
    var L = labels[id];
    if (!L) { L = labels[id] = { el: document.createElement('div'), html: '', w: 0, h: 0, used: true }; L.el.className = 'lb ' + cls; lblBox.appendChild(L.el); }
    L.used = true;
    if (html !== L.html) { L.el.innerHTML = html; L.html = html; L.w = L.el.offsetWidth; L.h = L.el.offsetHeight; }
    return L;
  }
  function initials(name) { return name.split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2); }
  function avHTML(m, key, kind, i) {
    var M = S.mines[m], tp = M.mgrs[key];
    if (!tp) {
      var can = M.cash >= core.hireCost(m, key);
      return '<button class="av hire' + (can ? ' can' : '') + '" data-a="panel" data-k="' + kind + '" data-i="' + (i == null ? '' : i) + '" title="' + esc(t('Hire a manager')) + '">+</button>';
    }
    var a = core.abilInfo(m, key), def = a && a.def;
    var cls = a && a.active ? ' on' : a && a.ready ? ' ready' : '';
    return '<button class="av' + cls + '" data-a="av" data-k="' + kind + '" data-i="' + (i == null ? '' : i) + '" title="' + esc(def ? t(def.name) + ' · ' + t(def.ab.name) : '') + '" style="background:' + mgrColor(tp) + '">' + esc(initials(t(def ? def.name : '?'))) + '</button>';
  }
  function mgrColor(id) { return { foreman: '#a86b2c', rockbreaker: '#b8402f', geologist: '#2f8a6a', engineer: '#3a64b8', operator: '#6a5a9a', rapidlift: '#c0582a', liftengineer: '#3a64b8', yardboss: '#7a6a2a', freightmaster: '#2a7aa0', accountant: '#4a7a3a', ceo: '#202a3a' }[id] || '#56616c'; }
  function upHTML(m, kind, i) {
    var inf = core.upInfo(m, kind, i, 1); if (!inf) return '';
    return '<button class="up' + (inf.can ? ' can' : '') + '" data-a="panel" data-k="' + kind + '" data-i="' + (i == null ? '' : i) + '" title="' + esc(t('Upgrade')) + '">⬆ ' + inf.L + '</button>';
  }
  function plate(m, kind, i, name, sub) {
    var key = kind === 'shaft' ? 's' + i : kind;
    var hasMgr = kind === 'shaft' || kind === 'lift' || kind === 'yard';
    return (hasMgr ? avHTML(m, key, kind, i) : '') + '<div class="nm"><b>' + esc(name) + '</b>' + esc(sub) + '</div>' + upHTML(m, kind, i);
  }
  var lblT = 0, P = {};
  function refreshLabels() {
    var m = S.cur, M = S.mines[m], R = D.REGIONS[m], r = core.rates(m);
    for (var id in labels) labels[id].used = false;
    M.shafts.forEach(function (sh, i) {
      var auto = core.isAuto(m, 's' + i), ore = oreName(m, i);
      lbl('p' + i, 'sp', plate(m, 'shaft', i, t('Shaft {n}', { n: i + 1 }), t(ore) + ' · ' + perSec(tons(r.shafts[i].rate))));
      var full = sh.ph === 'full';
      lbl('b' + i, 'tag' + (full ? ' full' : ''), full ? t('Bin full') : tons(sh.bin) + ' / ' + fmt(r.shafts[i].cap));
      if (!auto && sh.ph === 'idle' && !sh.run) lbl('t' + i, 'tapw', '<button class="tap" data-a="tap" data-k="shaft" data-i="' + i + '">⛏ ' + esc(t('Tap to dig')) + '</button>');
    });
    // next shaft
    var ns = core.nextShaft(m);
    if (ns) {
      var o = D.ORES[ns.ore], btn;
      if (ns.miss.length) btn = '<span>' + esc(ns.miss.map(function (x) { return t('Needs {d} level {n}', { d: deptName(x.what).toLowerCase(), n: x.need }); }).join(' · ')) + '</span>';
      else btn = '<button class="btn' + (ns.can ? ' gold' : ' off') + '" data-a="dig">⛏ ' + esc(t('Dig for {c}', { c: money(ns.cost) })) + '</button>';
      lbl('dig', 'dig', '<b>' + esc(t('Shaft {n}', { n: ns.i + 1 })) + ' · ' + esc(t(o.name)) + '</b><span>' + esc(t('{d} m deep · {v} a tonne', { d: core.depth(ns.i), v: money(ns.value) })) + '</span>' + btn);
    }
    // lift
    var liftIdle = M.lift.ph === 'idle' && !M.lift.run, anyBin = M.shafts.some(function (s) { return s.bin > 1e-9; });
    lbl('pl', 'sp', plate(m, 'lift', null, t('Lift'), perSec(tons(r.liftT))));
    if (!core.isAuto(m, 'lift') && liftIdle && anyBin) lbl('tl', 'tapw', '<button class="tap" data-a="tap" data-k="lift">⇅ ' + esc(t('Tap to lift')) + '</button>');
    if (r.cargo > 1e-6) lbl('cg', 'tag', tons(r.cargo));
    // warehouse
    lbl('py', 'sp', plate(m, 'yard', null, t('Warehouse'), perSec(tons(r.yardT))));
    var stFull = r.store >= r.storeCap * 0.995;
    lbl('st', 'tag' + (stFull ? ' full' : ''), (stFull ? t('Storage full') + ' · ' : '') + tons(r.store) + ' / ' + fmt(r.storeCap));
    var yIdle = M.yard.ph === 'idle' && !M.yard.run;
    if (!core.isAuto(m, 'yard') && yIdle && r.store > 1e-9) lbl('ty', 'tapw', '<button class="tap" data-a="tap" data-k="yard">$ ' + esc(t('Tap to sell')) + '</button>');
    if (R.twist === 'smelter') lbl('ps', 'sp', plate(m, 'smelt', null, t('Smelter'), perSec(tons(r.smeltT)) + ' · ' + t('{b} bars', { b: fmt(r.bars) })));
    if (R.twist === 'thaw') lbl('pr', 'sp', plate(m, 'rack', null, t('Thaw racks'), tons(r.racks) + ' / ' + fmt(r.rackCap)));
    for (var id2 in labels) if (!labels[id2].used) { lblBox.removeChild(labels[id2].el); delete labels[id2]; }
  }
  var pt = {};
  var topLimit = 70;
  function placeLabels() {
    var m = S.cur, M = S.mines[m], W = world, vw = window.innerWidth, vh = window.innerHeight;
    var hudR = $('top').getBoundingClientRect(); topLimit = hudR.bottom + 4;
    var sub = $('sub').getBoundingClientRect(), narrow = vw < 600;
    var avoid = [sub, $('gauge').getBoundingClientRect(), $('camctl').getBoundingClientRect()];
    if (panel) avoid.push($('panel').getBoundingClientRect());
    for (var id in labels) {
      var L = labels[id], x, y, z = 0, ax = 0.5, ay = 0.5, clampLeft = false;
      var c = id.charAt(0), i = +id.slice(1);
      if (id === 'dig') { var ns = core.nextShaft(m); if (!ns) continue; x = (W.LX1 + W.TX1) / 2; y = W.floorY(ns.i) + W.TH / 2; }
      else if (id === 'pl') { if (narrow) { x = W.LC + 1; y = 6.5; } else { x = W.LX0 - 2.8; y = 3.2; ax = 1; ay = 1; } }
      else if (id === 'tl') { x = W.LC; y = -M.lift.pos * W.SP / D.SHAFT_M + 3.6; }
      else if (id === 'cg') { x = W.LC; y = -M.lift.pos * W.SP / D.SHAFT_M + 1.4; z = 0.5; }
      else if (id === 'py') { x = narrow ? 6.5 : 14.5; y = 7.4; z = -6; ay = 1; }
      else if (id === 'st') { x = D.REGIONS[m].twist === 'thaw' ? 6 : W.PILEX; y = 2.6; z = -1; }
      else if (id === 'ty') { x = W.DOORX - 1.5; y = 3.4; z = -2; }
      else if (id === 'ps') { x = 3.2; y = 6.4; z = -5; }
      else if (id === 'pr') { x = 1; y = 4.6; z = -2; }
      else if (c === 'p') { if (narrow) { x = 2; y = W.floorY(i) + W.TH + 1.3; } else { x = W.LX0 - 0.6; y = W.floorY(i) + W.TH * 0.6; ax = 1; clampLeft = true; } }
      else if (c === 'b') { x = W.BINX; y = W.floorY(i) + 1.95; z = -0.5; ay = 1; }
      else if (c === 't') { x = W.BINX + 4.2; y = W.floorY(i) + 2.5; z = -1; }
      else continue;
      W.project(x, y, z, pt);
      var px = pt.x - L.w * ax, py = pt.y - L.h * ay;
      if (clampLeft) px = Math.max(6, px);
      var hide = !pt.vis || py < topLimit || py + L.h > vh - 4 || px > vw || px + L.w < 0;
      for (var a = 0; a < avoid.length && !hide; a++) { var A = avoid[a]; if (A.width && px < A.right && px + L.w > A.left && py < A.bottom && py + L.h > A.top) hide = true; }   // never under the HUD
      if (hide) { if (L.shown !== false) { L.el.style.visibility = 'hidden'; L.shown = false; } continue; }
      if (L.shown === false) { L.el.style.visibility = ''; }
      L.shown = true;
      L.el.style.transform = 'translate3d(' + Math.round(px) + 'px,' + Math.round(py) + 'px,0)';
    }
    for (var f = floats.length - 1; f >= 0; f--) {
      var F = floats[f]; F.t += 1 / 60;
      W.project(F.x, F.y, F.z, pt); F.el.style.transform = 'translate3d(' + Math.round(pt.x - 30) + 'px,' + Math.round(pt.y) + 'px,0)';
      if (F.t > 1.3) { F.el.remove(); floats.splice(f, 1); }
    }
  }
  lblBox.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    MLAudio.start();
    var a = b.getAttribute('data-a'), k = b.getAttribute('data-k'), i = b.getAttribute('data-i'); i = i === '' || i == null ? null : +i;
    var m = S.cur;
    if (a === 'tap') { core.tap(m, k, i); MLAudio.play('click'); refreshLabels(); }
    else if (a === 'panel') { openPanel(k, i); MLAudio.play('click'); }
    else if (a === 'av') {
      var key = k === 'shaft' ? 's' + i : k, info = core.abilInfo(m, key);
      if (info && info.ready) { core.useAbility(m, key); refreshLabels(); } else openPanel(k, i);
    }
    else if (a === 'dig') digNext();
  });
  function digNext() {
    var m = S.cur, ns = core.nextShaft(m); if (!ns) return;
    if (ns.can) { core.unlockShaft(m); save(); }
    else { MLAudio.play('error'); toast(t('Not yet'), ns.miss.length ? ns.miss.map(function (x) { return t('Needs {d} level {n}', { d: deptName(x.what).toLowerCase(), n: x.need }); }).join(' · ') : t('You need {c}.', { c: money(ns.cost) })); }
  }

  // ---------------------------------------------------------------- the department panel
  var panel = null;
  function openPanel(kind, i) { panel = { kind: kind, i: i }; $('panel').hidden = false; document.body.classList.add('panel'); panelHTML = ''; renderPanel(); }
  function closePanel() { panel = null; $('panel').hidden = true; document.body.classList.remove('panel'); }
  $('pclose').onclick = closePanel;
  var panelHTML = '';
  var MODES = [[1, 'x1'], [10, 'x10'], [25, 'x25'], [100, 'x100'], ['next', 'Next'], ['max', 'Max']];
  function statRows(kind, m, i, inf) {
    var r = core.rates(m), rows = [], to = function (a, b) { return a === b ? a : a + ' <span class="to">→ ' + b + '</span>'; };
    var nextL = inf.L + Math.max(1, inf.n);
    if (kind === 'shaft') {
      var o = D.ORES[D.REGIONS[m].ores[i]], price = core.price(m, i, false);
      rows.push([t('Mining'), to(perSec(tons(inf.cur)), perSec(tons(inf.next)))]);
      rows.push([t('Worth'), to(perSec(money(inf.cur * price)), perSec(money(inf.next * price)))]);
      rows.push([t('Miners'), to(inf.workers, inf.nextWorkers)]);
      rows.push([t('Bin'), tons(r.shafts[i].cap)]);
      rows.push([t('Ore'), esc(t(o.name)) + ' · ' + money(price) + t(' a tonne')]);
      rows.push([t('Gear'), esc(t(gearName(inf.L))) + (gearName(nextL) !== gearName(inf.L) ? ' <span class="to">→ ' + esc(t(gearName(nextL))) + '</span>' : '')]);
    } else if (kind === 'lift') {
      rows.push([t('Cage holds'), to(tons(inf.cur), tons(inf.next))]);
      rows.push([t('Speed'), t('{v} m/s', { v: core.liftSpeed(m).toFixed(1) })]);
      rows.push([t('Round trip'), t('{v} s', { v: r.tripTime.toFixed(1) })]);
      rows.push([t('Moves'), perSec(tons(r.liftT))]);
    } else if (kind === 'yard') {
      rows.push([t('Sells'), to(perSec(tons(inf.cur)), perSec(tons(inf.next)))]);
      rows.push([t('Workers'), to(inf.workers, inf.nextWorkers)]);
      rows.push([t('Storage'), tons(r.storeCap)]);
    } else if (kind === 'smelt') {
      rows.push([t('Smelts'), to(perSec(tons(inf.cur)), perSec(tons(inf.next)))]);
      rows.push([t('Bars sell for'), t('{x}x the ore', { x: D.SMELT.barMult })]);
    } else if (kind === 'rack') {
      rows.push([t('Thaws'), to(perSec(tons(inf.cur)), perSec(tons(inf.next)))]);
      rows.push([t('Rack space'), tons(r.rackCap)]);
      rows.push([t('Thaw time'), t('{v} s', { v: D.RACK.thaw })]);
    }
    return rows.map(function (x) { return '<div class="row"><span>' + x[0] + '</span><b>' + x[1] + '</b></div>'; }).join('');
  }
  function gearName(L) { var g = D.SHAFT_GEAR[0]; D.SHAFT_GEAR.forEach(function (x) { if (L >= x.at) g = x; }); return g.name; }
  function msText(kind, L) {
    var nx = T.next(L, D.MS); if (!nx) return '';
    var parts = [t('output x2')];
    if (kind === 'shaft' && D.MINER_AT.indexOf(nx) >= 0) parts.push(t('+1 miner'));
    if (kind === 'yard' && D.WORKER_AT.indexOf(nx) >= 0) parts.push(t('+1 worker'));
    D.SHAFT_GEAR.forEach(function (g) { if (kind === 'shaft' && g.at === nx) parts.push(t(g.name)); });
    if (kind === 'lift' && (nx === 25 || nx === 100)) parts.push(t('a bigger cage'));
    if (kind === 'lift' && (nx === 50 || nx === 200)) parts.push(t('a new headframe'));
    if (kind === 'yard' && (nx === 25 || nx === 100)) parts.push(t('a new building'));
    return t('Level {n}: {what}', { n: nx, what: parts.join(', ') });
  }
  function mgrSection(m, kind, i) {
    var key = kind === 'shaft' ? 's' + i : kind, M = S.mines[m], tp = M.mgrs[key], h = '<div class="sec"><h3>' + esc(t('Manager')) + '</h3>';
    if (!tp) {
      var cost = core.hireCost(m, key), types = core.mgrTypes(key), can = M.cash >= cost;
      h += '<p class="note">' + esc(core.perks.auto ? t('Running on its own (Auto-Run). A manager adds an ability.') : kind === 'shaft' ? t('No manager: the miners only work when you tap them.') : kind === 'lift' ? t('No manager: the lift only runs when you tap it.') : t('No manager: the workers only sell when you tap them.')) + '</p>';
      types.forEach(function (tt) {
        h += '<div class="mg"><span class="av" style="background:' + mgrColor(tt.id) + '">' + esc(initials(t(tt.name))) + '</span><div><b>' + esc(t(tt.name)) + '</b>' + esc(t(tt.ab.name)) + ': ' + esc(t(tt.ab.desc)) + (tt.passive ? ' ' + esc(t('Always +{p}%.', { p: Math.round(tt.passive * 100) })) : '') + '</div>' +
          '<button class="btn ' + (can ? 'gold' : 'off') + '" data-p="hire" data-t="' + tt.id + '">' + esc(t('Hire')) + '<br>' + money(cost) + '</button></div>';
      });
      return h + '</div>';
    }
    var a = core.abilInfo(m, key), d = a.def;
    var st = a.active ? t('Running: {s} left', { s: clock(a.left) }) : a.ready ? t('Ready') : t('Resting: {s}', { s: clock(a.wait) });
    h += '<div class="mg"><span class="av" style="background:' + mgrColor(tp) + '">' + esc(initials(t(d.name))) + '</span><div><b>' + esc(t(d.name)) + '</b>' + esc(t(d.ab.name)) + ': ' + esc(t(d.ab.desc)) + (d.passive ? ' ' + esc(t('Always +{p}%.', { p: Math.round(d.passive * 100) })) : '') + '<br>' + esc(st) + '</div>' +
      '<button class="btn ' + (a.ready ? 'gold' : 'off') + '" data-p="ability">' + esc(t('Use')) + '</button></div>';
    var types2 = core.mgrTypes(key);
    if (types2.length > 1) {
      h += '<p class="note">' + esc(t('Swap to another manager you have recruited (free):')) + '</p><div class="types">' + types2.map(function (x) { return '<button data-p="swap" data-t="' + x.id + '" class="' + (x.id === tp ? 'on' : '') + '">' + esc(t(x.name)) + '</button>'; }).join('') + '</div>';
    } else h += '<p class="note">' + esc(t('Research recruits other kinds of manager.')) + '</p>';
    return h + '</div>';
  }
  function renderPanel() {
    if (!panel) return;
    var m = S.cur, kind = panel.kind, i = panel.i, title, body = '';
    if (kind === 'shaft' && !S.mines[m].shafts[i]) { closePanel(); return; }
    if (kind === 'exec') { title = t('Chief Executive'); body = execPanel(m); }
    else {
      var inf = core.upInfo(m, kind, i, S.set.mode);
      if (!inf) { closePanel(); return; }
      title = kind === 'shaft' ? t('Shaft {n}', { n: i + 1 }) + ' · ' + t(oreName(m, i)) : deptName(kind);
      var nx = T.next(inf.L, D.MS), prev = 0; D.MS.forEach(function (x) { if (x <= inf.L) prev = x; });
      body += '<div class="lvl">' + esc(t('Level {n}', { n: inf.L })) + (inf.n > 0 && !inf.max ? ' <span class="to" style="color:var(--green)">→ ' + (inf.L + inf.n) + '</span>' : '') + ' <small>' + esc(t('of {n}', { n: inf.maxLevel })) + '</small></div>';
      if (nx) body += '<div class="bar"><i style="width:' + Math.round(100 * (inf.L - prev) / (nx - prev)) + '%"></i></div><p class="note">' + esc(msText(kind, inf.L)) + '</p>';
      body += statRows(kind, m, i, inf);
      body += '<div class="modes">' + MODES.map(function (x) { return '<button data-p="mode" data-v="' + x[0] + '" class="' + (S.set.mode === x[0] ? 'on' : '') + '">' + esc(t(x[1])) + '</button>'; }).join('') + '</div>';
      if (inf.max) body += '<button class="btn buy off" disabled>' + esc(t('Top level')) + '</button>';
      else {
        var n = Math.max(1, inf.n), cost = inf.n > 0 ? inf.cost : core.upInfo(m, kind, i, 1).cost;
        body += '<button class="btn buy ' + (inf.can ? 'gold' : 'off') + '" data-p="buy">' + esc(t('Upgrade +{n}', { n: n })) + '<small>' + money(cost) + (inf.discount ? ' · ' + esc(t('40% off')) : '') + (!inf.can ? ' · ' + esc(t('need {c} more', { c: money(cost - S.mines[m].cash) })) : '') + '</small></button>';
      }
      if (kind === 'shaft' || kind === 'lift' || kind === 'yard') body += mgrSection(m, kind, i);
      if (kind === 'shaft') body += '<div class="sec"><h3>' + esc(t('Specimens')) + '</h3><p class="note">' + esc(t('Each miner trip has a 1 in {n} chance of turning up a specimen{x}.', { n: Math.round(1 / core.rareChance(m, i)), x: core.rareChance(m, i) > D.RARE_CHANCE ? t(' (Survey running)') : '' })) + '</p></div>';
      if (kind === 'yard' && core.mgrTypes('exec').length) body += '<div class="sec"><button class="btn" data-p="exec" style="width:100%">' + esc(t('Chief Executive')) + ' →</button></div>';
      if (kind === 'smelt') body += '<p class="note">' + esc(t('Raw ore waits on the pile until the smelter turns it into bars. Workers carry bars first.')) + '</p>';
      if (kind === 'rack') body += '<p class="note">' + esc(t('Ore from the lift is frozen. It thaws on the racks before it reaches storage; full racks make the lift wait.')) + '</p>';
    }
    $('ptitle').textContent = title;
    if (body !== panelHTML) { $('pbody').innerHTML = body; panelHTML = body; }
  }
  function execPanel(m) {
    var M = S.mines[m], tp = M.mgrs.exec, d = D.MGR.exec[0], h = '<p class="note">' + esc(t('The Chief Executive adds 10% to every sale in this mine. All hands doubles everything here for 60 s.')) + '</p>';
    if (!tp) { var c = core.hireCost(m, 'exec'); h += '<button class="btn buy ' + (M.cash >= c ? 'gold' : 'off') + '" data-p="hire" data-t="ceo" data-k="exec">' + esc(t('Hire')) + '<small>' + money(c) + '</small></button>'; }
    else { var a = core.abilInfo(m, 'exec'); h += '<button class="btn buy ' + (a.ready ? 'gold' : 'off') + '" data-p="ability" data-k="exec">' + esc(t(d.ab.name)) + '<small>' + esc(a.active ? t('Running: {s} left', { s: clock(a.left) }) : a.ready ? t('Ready') : t('Resting: {s}', { s: clock(a.wait) })) + '</small></button>'; }
    return h;
  }
  $('pbody').addEventListener('click', function (e) {
    var b = e.target.closest('[data-p]'); if (!b || !panel) return;
    var p = b.getAttribute('data-p'), m = S.cur, kind = b.getAttribute('data-k') || panel.kind, i = panel.i, key = kind === 'shaft' ? 's' + i : kind;
    if (p === 'mode') { var v = b.getAttribute('data-v'); S.set.mode = isNaN(+v) ? v : +v; MLAudio.play('click'); }
    else if (p === 'buy') { if (!core.buy(m, kind, i, S.set.mode)) MLAudio.play('error'); }
    else if (p === 'hire') { if (core.hire(m, key, b.getAttribute('data-t'))) save(); else MLAudio.play('error'); }
    else if (p === 'ability') { if (!core.useAbility(m, key)) MLAudio.play('error'); }
    else if (p === 'swap') { core.setMgr(m, key, b.getAttribute('data-t')); MLAudio.play('click'); }
    else if (p === 'exec') { openPanel('exec', null); return; }
    renderPanel(); refreshLabels();
  });

  // ---------------------------------------------------------------- modals
  var modal = null, mtab = {};
  function openModal(kind, arg) { modal = { kind: kind, arg: arg }; $('modal').hidden = false; modalHTML = ''; renderModal(true); MLAudio.play('click'); }
  function closeModal() { modal = null; $('modal').hidden = true; $('boardHost').hidden = true; }
  $('mclose').onclick = closeModal;
  $('modal').addEventListener('pointerdown', function (e) { if (e.target.id === 'modal' && modal && modal.kind !== 'confirm') closeModal(); });
  var modalHTML = '';
  function renderModal(force) {
    if (!modal) return;
    var k = modal.kind, R = { report: reportM, research: researchM, map: mapM, journal: journalM, settings: settingsM, welcome: welcomeM, confirm: confirmM }[k];
    var out = R(modal.arg);
    $('mtitle').textContent = out.title;
    $('mbox').className = 'plate' + (out.small ? ' sm' : '');
    $('boardHost').hidden = k !== 'settings';
    if (force || out.html !== modalHTML) { var sc = $('mbody').scrollTop; $('mbody').innerHTML = out.html; $('mbody').scrollTop = sc; modalHTML = out.html; }
  }
  function bar(f, cls) { return '<div class="bar ' + (cls || '') + '"><i style="width:' + Math.max(0, Math.min(100, f * 100)).toFixed(1) + '%"></i></div>'; }

  function reportM() {
    var m = S.cur, r = core.rates(m), R = D.REGIONS[m], M = S.mines[m];
    var rows = [['mining', t('Mining'), r.mineT], ['lift', t('Lift'), r.liftT]];
    if (R.twist === 'thaw') rows.push(['racks', t('Thaw racks'), r.rackT]);
    rows.push(['yard', t('Warehouse'), r.yardT]);
    var mx = Math.max.apply(null, rows.map(function (x) { return x[2]; }));
    var h = '<div class="flow">' + rows.map(function (x) {
      var bn = x[0] === r.bottleneck;
      return '<span class="' + (bn ? 'bn' : '') + '">' + esc(x[1]) + '</span>' + bar(x[2] / mx, bn ? 'r' : 'g') + '<b class="num">' + perSec(tons(x[2])) + '</b>';
    }).join('') + '</div>';
    var why = {
      mining: t('The shafts are the slowest part: the lift and the warehouse wait for ore. Upgrade shafts, or open a deeper one.'),
      lift: t('The lift can\'t keep up: ore piles up in the bins. Upgrade the lift.'),
      racks: t('The thaw racks are full: the lift waits at the top. Upgrade the racks.'),
      yard: t('The warehouse can\'t sell fast enough: ore piles up on the surface and the lift has to wait. Upgrade the warehouse.')
    }[r.bottleneck];
    h += '<p class="note" style="font-size:14px"><b style="color:var(--red)">' + esc(t('Bottleneck: {b}', { b: rows.filter(function (x) { return x[0] === r.bottleneck; })[0][1] })) + '.</b> ' + esc(why) + '</p>';
    if (R.twist === 'smelter') h += '<p class="note">' + esc(t('Smelter: {s} of ore into bars ({b} waiting).', { s: perSec(tons(r.smeltT)), b: tons(r.bars) })) + '</p>';
    h += '<div class="sec"><h3>' + esc(t('Income')) + '</h3>' +
      '<div class="row"><span>' + esc(t('If every tonne mined were sold')) + '</span><b class="num">' + perSec(money(r.mineV)) + '</b></div>' +
      '<div class="row"><span>' + esc(t('What the whole chain can sell')) + '</span><b class="num">' + perSec(money(r.susV)) + '</b></div>' +
      '<div class="row"><span>' + esc(t('Actually earned (last minute)')) + '</span><b class="num" style="color:var(--green)">' + perSec(money(r.real)) + '</b></div>' +
      '<div class="row"><span>' + esc(t('All mines together')) + '</span><b class="num">' + perSec(money(core.realIncome())) + '</b></div></div>';
    var ub = 0, uc = 0; r.shafts.forEach(function (x) { ub += x.bin; uc += x.cap; });
    h += '<div class="sec"><h3>' + esc(t('Storage')) + '</h3>' +
      '<div class="row"><span>' + esc(t('Shaft bins')) + '</span><b class="num">' + tons(ub) + ' / ' + tons(uc) + '</b></div>' + bar(uc ? ub / uc : 0, ub >= uc * 0.95 ? 'r' : '') +
      '<div class="row"><span>' + esc(t('In the lift')) + '</span><b class="num">' + tons(r.cargo) + ' / ' + tons(r.liftCap) + '</b></div>' + bar(r.cargo / Math.max(1e-9, r.liftCap)) +
      (R.twist === 'thaw' ? '<div class="row"><span>' + esc(t('Thaw racks')) + '</span><b class="num">' + tons(r.racks) + ' / ' + tons(r.rackCap) + '</b></div>' + bar(r.racks / r.rackCap, r.racks >= r.rackCap * 0.95 ? 'r' : '') : '') +
      '<div class="row"><span>' + esc(t('Surface storage')) + '</span><b class="num">' + tons(r.store) + ' / ' + tons(r.storeCap) + '</b></div>' + bar(r.store / r.storeCap, r.store >= r.storeCap * 0.95 ? 'r' : '') + '</div>';
    var manual = [];
    M.shafts.forEach(function (_, i) { if (!core.isAuto(m, 's' + i)) manual.push(t('Shaft {n}', { n: i + 1 })); });
    if (!core.isAuto(m, 'lift')) manual.push(t('Lift')); if (!core.isAuto(m, 'yard')) manual.push(t('Warehouse'));
    h += '<div class="sec"><h3>' + esc(t('While you\'re away')) + '</h3><p class="note">' + esc(manual.length ? t('Without a manager these stand still: {l}.', { l: manual.join(', ') }) : t('Everything here runs on its own.')) + ' ' + esc(t('Away earnings: {p}% of the sale price, up to {h} hours.', { p: Math.round(core.offlineEff() * 100), h: core.perks.offline ? 48 : 24 })) + '</p></div>';
    return { title: t('Mine report') + ' · ' + t(R.short), html: h };
  }
  function researchM() {
    var br = {}, order = [];
    D.RESEARCH.forEach(function (x) { if (!br[x.br]) { br[x.br] = []; order.push(x.br); } br[x.br].push(x); });
    var h = '<p class="note">' + esc(t('Research Points (RP) come from milestones, new shafts, goals, achievements and specimens. Research is kept forever.')) + ' <b style="color:var(--blue)">' + esc(t('You have {n} RP.', { n: Math.floor(S.rp) })) + '</b></p>';
    order.forEach(function (b) {
      h += '<div class="sec"><h3>' + esc(t(b)) + '</h3><div class="grid">';
      br[b].forEach(function (x) {
        var inf = core.resInfo(x.id);
        h += '<div class="card' + (inf.max ? ' got' : '') + '"><b>' + esc(t(x.name)) + '</b>' + esc(t(x.desc)) + '<span>' + esc(t('Level {l} of {m}', { l: inf.L, m: x.max })) + '</span>' +
          (inf.max ? '<span style="color:var(--green)">✓ ' + esc(t('Done')) + '</span>' : '<button class="btn ' + (inf.can ? 'gold' : 'off') + '" data-m="res" data-id="' + x.id + '">' + esc(t('{n} RP', { n: inf.cost })) + '</button>') + '</div>';
      });
      h += '</div></div>';
    });
    return { title: t('Research'), html: h };
  }
  function lookCSS(R) { var c = function (h) { return '#' + ('000000' + h.toString(16)).slice(-6); }; return 'background:linear-gradient(180deg,' + c(R.look.sky[0]) + ',' + c(R.look.sky[1]) + ' 55%,' + c(R.look.grass) + ' 55%, ' + c(R.look.grass) + ' 62%,' + c(R.look.rock[0]) + ' 62%);--rock:' + c(R.look.rock[2]); }
  function mapM() {
    var h = '<p class="note">' + esc(t('Every open mine keeps working while you look at another one. Each mine has its own cash.')) + '</p><div class="grid">';
    D.REGIONS.forEach(function (R, r) {
      var M = S.mines[r], inf = core.mineInfo(r), here = S.cur === r;
      h += '<div class="card region' + (M.open ? '' : ' lock') + '"><div class="art" style="' + lookCSS(R) + '"></div><h3>' + esc(t(R.name)) + '</h3>' + esc(t(R.blurb));
      if (M.open) {
        var rr = core.rates(r);
        h += '<span>' + esc(t('{n} of {m} shafts · earning {i}', { n: M.shafts.length, m: R.ores.length, i: perSec(money(rr.real)) })) + '</span><span>' + esc(t('Cash: {c}', { c: money(M.cash) })) + '</span>';
        h += here ? '<span style="color:var(--green)">✓ ' + esc(t('You are here')) + '</span>' : '<button class="btn gold" data-m="go" data-r="' + r + '">' + esc(t('Go there')) + '</button>';
        var pi = core.prestigeInfo(r);
        h += '<button class="btn ' + (pi.can ? '' : 'off') + '" data-m="pre" data-r="' + r + '">' + esc(pi.can ? t('Redevelop: +{p} PP', { p: pi.pts }) : t('Redevelop at {c} earned', { c: money(pi.need) })) + '</button>';
      } else {
        h += '<span>' + esc(t('Opens for {c} from {f}', { c: money(inf.cost), f: t(D.REGIONS[inf.from].short) })) + '</span>';
        h += '<button class="btn ' + (inf.can ? 'gold' : 'off') + '" data-m="open" data-r="' + r + '">' + esc(inf.fromOpen ? t('Open') : t('Open {f} first', { f: t(D.REGIONS[inf.from].short) })) + '</button>';
      }
      h += '</div>';
    });
    h += '</div><div class="sec"><h3>' + esc(t('The Charter')) + '</h3><p class="note">' + esc(t('Prestige Points (PP) come from redeveloping a mine. Charter upgrades help every mine, forever.')) + ' <b style="color:#d6a2ff">' + esc(t('You have {n} PP.', { n: Math.floor(S.pp) })) + '</b></p><div class="grid">';
    D.CHARTER.forEach(function (x) {
      var inf = core.charterInfo(x.id);
      h += '<div class="card' + (inf.max ? ' got' : '') + '"><b>' + esc(t(x.name)) + '</b>' + esc(t(x.desc)) + '<span>' + esc(t('Level {l} of {m}', { l: inf.L, m: x.max })) + '</span>' + (inf.max ? '' : '<button class="btn ' + (inf.can ? 'gold' : 'off') + '" data-m="ch" data-id="' + x.id + '">' + esc(t('{n} PP', { n: inf.cost })) + '</button>') + '</div>';
    });
    return { title: t('World map'), html: h + '</div>' };
  }
  function journalM() {
    var tab = mtab.journal || 'goals', h = '<div class="tabs">' + [['goals', t('Goals')], ['ach', t('Achievements')], ['spec', t('Specimens')], ['stats', t('Stats')]].map(function (x) { return '<button data-m="tab" data-t="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>';
    if (tab === 'goals') {
      h += D.GOALS.map(function (g, i) { var done = i < S.goal, cur = i === S.goal; return '<div class="check" style="' + (cur ? 'color:var(--amber)' : done ? '' : 'opacity:.45') + '"><b>' + (done ? '✓' : cur ? '▶' : '·') + '</b>' + esc(t(g.text)) + (g.rp ? ' <span style="color:var(--blue)">+' + g.rp + ' RP</span>' : '') + '</div>'; }).join('');
    } else if (tab === 'ach') {
      h += '<div class="grid">' + D.ACH.map(function (a) { var got = S.ach[a.id]; return '<div class="card' + (got ? ' got' : ' lock') + '"><b>' + (got ? '🏅 ' : '') + esc(t(a.name)) + '</b>' + esc(t(a.desc)) + '<span style="color:var(--blue)">+' + a.rp + ' RP</span></div>'; }).join('') + '</div>';
    } else if (tab === 'spec') {
      h += '<p class="note">' + esc(t('Every trip a miner makes has a 1 in {n} chance of turning up a specimen, picked at random from that mine\'s eight. A Geologist\'s Survey makes it 6 times as likely in that shaft. A full set adds 10% to that mine\'s income for good.', { n: Math.round(1 / D.RARE_CHANCE) })) + '</p>';
      D.REGIONS.forEach(function (R, r) {
        var M = S.mines[r], list = D.SPECIMENS[R.id], got = list.filter(function (n) { return M.spec[n]; }).length;
        h += '<div class="sec"><h3>' + esc(t(R.name)) + ' · ' + got + '/' + list.length + (got === list.length ? ' ✓ +10%' : '') + '</h3><div class="grid">' + list.map(function (n) { return '<div class="card' + (M.spec[n] ? ' got' : ' lock') + '"><b>' + (M.spec[n] ? '💎 ' + esc(t(n)) : '???') + '</b></div>'; }).join('') + '</div></div>';
      });
    } else {
      var st = S.stats;
      h += [[t('Earned in all mines'), money(core.totalEarned())], [t('Ore mined'), tons(st.mined)], [t('Ore sold'), tons(st.sold)], [t('Lift trips'), fmt(st.trips)], [t('Mining trips'), fmt(st.digs)], [t('Taps'), fmt(st.taps)], [t('Abilities used'), fmt(st.abilities)], [t('Research bought'), fmt(st.research)], [t('Redevelopments'), fmt(st.prestiges)], [t('Shafts open'), totalShafts()]].map(function (x) { return '<div class="row"><span>' + esc(x[0]) + '</span><b class="num">' + x[1] + '</b></div>'; }).join('');
    }
    return { title: t('Journal'), html: h };
  }
  function settingsM() {
    var s = S.set, seg = function (name, opts, v) { return '<div class="seg">' + opts.map(function (o) { return '<button data-m="' + name + '" data-v="' + o[0] + '" class="' + (String(v) === String(o[0]) ? 'on' : '') + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; };
    var h = '<div class="sec" style="border:0;margin-top:0"><h3>' + esc(t('Graphics')) + '</h3>' + seg('q', [['low', t('Low')], ['medium', t('Medium')], ['high', t('High')]], s.q) + '<p class="note">' + esc(t('Low is smoothest on school laptops and phones. High adds shadows and sharper edges.')) + '</p></div>';
    h += '<div class="sec"><h3>' + esc(t('Sound')) + '</h3><div class="row"><span>' + esc(t('Effects')) + '</span></div><input type="range" min="0" max="1" step="0.05" value="' + s.sfx + '" data-r="sfx"><div class="row"><span>' + esc(t('Music')) + '</span></div><input type="range" min="0" max="1" step="0.05" value="' + s.mus + '" data-r="mus"></div>';
    h += '<div class="sec"><h3>' + esc(t('Numbers')) + '</h3>' + seg('sci', [['false', '1.5M · 2.3aa'], ['true', '1.5e6 · 2.3e15']], s.sci) + '</div>';
    h += '<div class="sec"><h3>' + esc(t('Language')) + '</h3><span data-lang-toggle></span></div>';
    h += '<div class="sec"><h3>' + esc(t('Your save')) + '</h3><p class="note">' + esc(t('Saved in this browser automatically. To move it, copy the code here and paste it into Import on the other device.')) + '</p>' +
      '<button class="btn" data-m="export">' + esc(t('Export')) + '</button> <button class="btn" data-m="copy">' + esc(t('Copy')) + '</button><textarea id="saveText" placeholder="' + esc(t('Paste a save code here')) + '"></textarea>' +
      '<p><button class="btn" data-m="import">' + esc(t('Import')) + '</button> <button class="btn red" data-m="reset">' + esc(t('Reset game')) + '</button></p></div>';
    h += '<div class="sec"><h3>' + esc(t('Controls')) + '</h3><p class="note">' + esc(touchDev ? t('Drag to move, pinch to zoom, tap a shaft, the lift or the warehouse to work it or to open its panel.') : t('Drag or scroll to move up and down, Ctrl+scroll or + and − to zoom, Q and E to turn, Home for the surface. Click a shaft, the lift or the warehouse to work it or open its panel.')) + '</p>' +
      '<p><a class="btn" href="/e63334287a3deaa3/" target="_top">← ' + esc(t('Back Room')) + '</a></p></div>';
    return { title: t('Settings'), html: h, small: true };
  }
  function welcomeM(rep) {
    var h = '<div class="welcome"><p class="note">' + esc(t('You were away {t}. Your managers kept working at {p}% pay.', { t: away(rep.seconds), p: Math.round(rep.eff * 100) })) + '</p><div class="big num">+' + money(rep.total) + '</div>';
    rep.mines.forEach(function (x) {
      h += '<div class="row"><span>' + esc(t(x.name)) + '</span><b class="num">+' + money(x.net) + '</b></div>';
      var M = S.mines[x.m], idle = [];
      M.shafts.forEach(function (_, i) { if (!core.isAuto(x.m, 's' + i)) idle.push(t('Shaft {n}', { n: i + 1 })); });
      if (!x.liftOn) idle.push(t('Lift')); if (!x.yardOn) idle.push(t('Warehouse'));
      if (idle.length) h += '<p class="note">' + esc(t('No manager, so it stood still: {l}.', { l: idle.join(', ') })) + '</p>';
    });
    if (rep.total === 0) h += '<p class="note">' + esc(t('Hire a manager for every shaft, the lift and the warehouse to earn while you\'re away.')) + '</p>';
    h += '<p><button class="btn gold" data-m="close" style="width:100%">' + esc(t('Back to work')) + '</button></p></div>';
    return { title: t('Welcome back'), html: h, small: true };
  }
  function confirmM(o) {
    return { title: o.title, small: true, html: o.html + '<p style="display:flex;gap:8px"><button class="btn" data-m="close" style="flex:1">' + esc(t('Cancel')) + '</button><button class="btn ' + (o.cls || 'gold') + '" data-m="yes" style="flex:1">' + esc(o.yes) + '</button></p>' };
  }
  function confirmPrestige(r) {
    var pi = core.prestigeInfo(r), R = D.REGIONS[r];
    openModal('confirm', {
      title: t('Redevelop {n}?', { n: t(R.name) }), yes: t('Redevelop'), cls: 'red',
      html: '<p class="note">' + esc(t('You get {p} Prestige Points to spend in the Charter.', { p: pi.pts })) + '</p>' +
        '<div class="sec"><h3>' + esc(t('Starts again in this mine')) + '</h3><p class="note">' + esc(t('Its cash, every shaft past Shaft 1, every level, and all the ore in it.')) + (pi.seed > 0 ? ' ' + esc(t('You start with {c} of seed capital.', { c: money(pi.seed) })) : '') + '</p></div>' +
        '<div class="sec"><h3>' + esc(t('You keep')) + '</h3><p class="note">' + esc(t('Its managers, its specimens, all research, the Charter, your other mines and their cash.')) + '</p></div>',
      act: function () { if (core.prestige(r)) { if (r === S.cur) { world.setMine(r, core); homeView(false); } save(); } closeModal(); }
    });
  }
  $('mbody').addEventListener('click', function (e) {
    var b = e.target.closest('[data-m]'); if (!b || !modal) return;
    var a = b.getAttribute('data-m'), v = b.getAttribute('data-v'), r = +b.getAttribute('data-r');
    if (a === 'close') { closeModal(); return; }
    if (a === 'yes') { var o = modal.arg; o.act(); return; }
    if (a === 'res') { if (!core.buyResearch(b.getAttribute('data-id'))) MLAudio.play('error'); else save(); }
    else if (a === 'ch') { if (!core.buyCharter(b.getAttribute('data-id'))) MLAudio.play('error'); else save(); }
    else if (a === 'go') { goMine(r); closeModal(); return; }
    else if (a === 'open') { if (core.unlockMine(r)) { save(); } else MLAudio.play('error'); }
    else if (a === 'pre') { if (core.prestigeInfo(r).can) { confirmPrestige(r); return; } MLAudio.play('error'); }
    else if (a === 'tab') { mtab.journal = b.getAttribute('data-t'); }
    else if (a === 'q') { S.set.q = v; world.setQuality(v, core); save(); }
    else if (a === 'sci') { S.set.sci = v === 'true'; T.sci = S.set.sci; save(); }
    else if (a === 'export') { $('saveText').value = store.exportText(core.serialize()); $('saveText').select(); return; }
    else if (a === 'copy') { var tx = $('saveText').value || store.exportText(core.serialize()); $('saveText').value = tx; try { navigator.clipboard.writeText(tx); toast(t('Copied'), ''); } catch (err) { $('saveText').select(); } return; }
    else if (a === 'import') {
      var obj = store.importText($('saveText').value);
      if (!obj || typeof obj !== 'object' || !Array.isArray(obj.mines)) { MLAudio.play('error'); toast(t('That save code didn\'t work'), t('Nothing was changed.')); return; }
      openModal('confirm', { title: t('Load this save?'), yes: t('Load it'), cls: 'red', html: '<p class="note">' + esc(t('It replaces the game in this browser.')) + '</p>', act: function () { wiping = true; store.save(MLCore.create(obj, Date.now()).serialize()); location.reload(); } });
      return;
    }
    else if (a === 'reset') {
      openModal('confirm', { title: t('Reset the whole game?'), yes: t('Wipe my save'), cls: 'red', html: '<p class="note">' + esc(t('Every mine, all research and the Charter go back to the start. This can\'t be undone.')) + '</p>', act: function () { wiping = true; var keep = S.set; store.wipe(); store.save({ v: 1, set: keep, lastSeen: Date.now() }); location.reload(); } });
      return;
    }
    renderModal(true); refreshLabels();
  });
  $('mbody').addEventListener('input', function (e) {
    var k = e.target.getAttribute('data-r'); if (!k) return;
    S.set[k] = +e.target.value; MLAudio.start(); MLAudio.set(S.set.sfx, S.set.mus);
  });
  $('mbody').addEventListener('change', function () { save(); });
  function goMine(r) {
    if (!S.mines[r].open) return;
    S.cur = r; closePanel(); world.setMine(r, core); resize(); homeView(true); refreshLabels(); save();
    for (var id in labels) { lblBox.removeChild(labels[id].el); delete labels[id]; }
  }

  // ---------------------------------------------------------------- HUD
  var hudT = 0, lastCash = -1;
  function renderHUD() {
    var m = S.cur, M = S.mines[m], R = D.REGIONS[m];
    $('mineName').textContent = t(R.name);
    var c = money(M.cash); if ($('cash').textContent !== c) { $('cash').textContent = c; if (M.cash > lastCash * 1.02 && lastCash >= 0) { var el = $('cash'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } lastCash = M.cash; }
    var r = core.rates(m);
    $('inc').innerHTML = '<b>' + esc(perSec(money(r.real))) + '</b> · ' + esc(t('up to {v}', { v: perSec(money(r.susV)) }));
    $('rp').textContent = Math.floor(S.rp); $('pp').textContent = Math.floor(S.pp);
    var g = core.goal(), gb = $('goal');
    if (g) { gb.hidden = false; var gh = '<i>' + esc(t('Goal')) + '</i><span>' + esc(t(g.text)) + '</span>'; if (gb.innerHTML !== gh) gb.innerHTML = gh; } else gb.hidden = true;
    var bs = core.activeBoosts(m), bh = bs.map(function (b) { return '<div class="boost' + (b.paid ? ' paid' : '') + '">' + esc(b.paid ? t('x{m} income', { m: b.name.replace(/^x| income$/g, '') }) : t(b.name)) + ' <b class="num">' + clock(b.left) + '</b></div>'; }).join('');
    if ($('boosts').innerHTML !== bh) $('boosts').innerHTML = bh;
    // research badge when something is affordable
    var canRes = D.RESEARCH.some(function (x) { return core.resInfo(x.id).can; });
    $('bResearch').classList.toggle('badge', canRes);
    $('bJournal').classList.toggle('badge', badge.journal);
    var anyMine = D.REGIONS.some(function (_, r2) { var inf = core.mineInfo(r2); return !inf.open && inf.can; }) || S.mines.some(function (_, r2) { return S.mines[r2].open && core.prestigeInfo(r2).can && !S.stats.prestiges; });
    $('mineBtn').classList.toggle('badge', anyMine);
    renderGauge();
  }
  var gaugeHTML = '';
  function renderGauge() {
    var m = S.cur, M = S.mines[m], n = M.shafts.length, h = '<button data-g="-1" class="' + (cam.y > world.floorY(0) + 4 ? 'on' : '') + '" title="' + esc(t('Surface')) + '">⌂</button>';
    for (var i = 0; i < n; i++) {
      var y0 = world.floorY(i), on = cam.y <= y0 + 6 && cam.y > y0 - 0.1 ? ' on' : '';
      h += '<button data-g="' + i + '" class="' + on + (M.shafts[i].ph === 'full' ? ' full' : '') + '">' + (i + 1) + '</button>';
    }
    if (n < D.REGIONS[m].ores.length) h += '<button data-g="' + n + '" class="lock" title="' + esc(t('Next shaft')) + '">⛏</button>';
    if (h !== gaugeHTML) { $('gauge').innerHTML = h; gaugeHTML = h; }
  }
  $('gauge').addEventListener('click', function (e) {
    var b = e.target.closest('[data-g]'); if (!b) return;
    var i = +b.getAttribute('data-g'); cam.ty = i < 0 ? -2.5 : world.floorY(i) + 2.2; MLAudio.play('click');
  });
  $('mineBtn').onclick = function () { MLAudio.start(); openModal('map'); };
  $('bReport').onclick = function () { MLAudio.start(); openModal('report'); };
  $('bResearch').onclick = function () { MLAudio.start(); openModal('research'); };
  $('bJournal').onclick = function () { MLAudio.start(); badge.journal = false; openModal('journal'); };
  $('bSettings').onclick = function () { MLAudio.start(); openModal('settings'); };
  $('goal').onclick = function () { MLAudio.start(); mtab.journal = 'goals'; openModal('journal'); };
  $('cSurface').onclick = function () { homeView(false); };
  $('cIn').onclick = function () { cam.tdist *= 0.8; world.limits(S.mines[S.cur].shafts.length - 1); };
  $('cOut').onclick = function () { cam.tdist *= 1.25; world.limits(S.mines[S.cur].shafts.length - 1); };
  $('cTurn').onclick = function () { cam.tyaw = cam.tyaw > 0.1 ? -0.25 : cam.tyaw < -0.1 ? 0 : 0.25; };

  // ---------------------------------------------------------------- camera input
  var ptrs = {}, drag = null, pinch = null;
  function setTouch() { if (!document.body.classList.contains('touch')) document.body.classList.add('touch'); }
  window.addEventListener('touchstart', setTouch, { passive: true });
  canvas.addEventListener('pointerdown', function (e) {
    MLAudio.start();
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(ptrs);
    if (ids.length === 1) drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, btn: e.button };
    else if (ids.length === 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; if (drag) drag.moved = true; }
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!ptrs[e.pointerId]) return;
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(ptrs), wpp = world.worldPerPixel();
    if (ids.length >= 2 && pinch) {
      var a = ptrs[ids[0]], b = ptrs[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (d > 10) cam.tdist *= pinch.d / d;
      cam.tx -= (mx - pinch.mx) * wpp; cam.ty += (my - pinch.my) * wpp;
      pinch.d = d; pinch.mx = mx; pinch.my = my;
      world.limits(S.mines[S.cur].shafts.length - 1); return;
    }
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 7) { drag.moved = true; canvas.classList.add('drag'); }
    if (drag.moved) {
      if (drag.btn === 2) cam.tyaw -= dx * 0.004;
      else { cam.tx -= dx * wpp; cam.ty += dy * wpp; }
      world.limits(S.mines[S.cur].shafts.length - 1);
    }
    drag.x = e.clientX; drag.y = e.clientY;
  });
  function endPtr(e) {
    var was = ptrs[e.pointerId]; delete ptrs[e.pointerId];
    if (Object.keys(ptrs).length < 2) pinch = null;
    if (drag && !drag.moved && was && e.type === 'pointerup' && Object.keys(ptrs).length === 0) clickAt(e.clientX, e.clientY);
    if (!Object.keys(ptrs).length) { drag = null; canvas.classList.remove('drag'); }
  }
  canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    var dy = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
    if (e.ctrlKey) cam.tdist *= Math.exp(dy * 0.004);
    else if (e.shiftKey) cam.tyaw -= dy * 0.001;
    else { cam.ty -= dy * world.worldPerPixel() * 0.9; cam.tx += (e.deltaX || 0) * world.worldPerPixel() * 0.6; }
    world.limits(S.mines[S.cur].shafts.length - 1);
  }, { passive: false });
  function clickAt(x, y) {
    var p = world.pick(x, y), m = S.cur; if (!p) return;
    if (p.kind === 'shaft') { if (!core.isAuto(m, 's' + p.i) && core.tap(m, 'shaft', p.i)) MLAudio.play('click'); else openPanel('shaft', p.i); }
    else if (p.kind === 'lift') { if (!core.isAuto(m, 'lift') && core.tap(m, 'lift')) MLAudio.play('click'); else openPanel('lift'); }
    else if (p.kind === 'yard') { if (!core.isAuto(m, 'yard') && core.tap(m, 'yard')) MLAudio.play('click'); else openPanel('yard'); }
    else if (p.kind === 'smelt') openPanel('smelt');
    else if (p.kind === 'rack') openPanel('rack');
    else if (p.kind === 'dig') digNext();
    refreshLabels();
  }
  var keys = {};
  window.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT')) return;
    if (window.TycoonShop && TycoonShop.isOpen && TycoonShop.isOpen()) return;   // the shop panel has the keys
    MLAudio.start();
    var k = e.key;
    if (k === 'Escape') { if (modal) closeModal(); else if (panel) closePanel(); else openModal('settings'); return; }
    if (modal) return;
    keys[k.toLowerCase()] = true;
    if (k === '+' || k === '=') cam.tdist *= 0.85; else if (k === '-' || k === '_') cam.tdist *= 1.18;
    else if (k === 'Home') homeView(false);
    else if (k === 'r' || k === 'R') openModal('report'); else if (k === 't' || k === 'T') openModal('research'); else if (k === 'j' || k === 'J') openModal('journal'); else if (k === 'm' || k === 'M') openModal('map');
    else if (/^[1-9]$/.test(k) && S.mines[S.cur].shafts[+k - 1]) cam.ty = world.floorY(+k - 1) + 2.2;
    world.limits(S.mines[S.cur].shafts.length - 1);
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', function () { keys = {}; });
  function keyPan(dt) {
    var v = 28 * dt * (cam.dist / 40), any = false;
    if (keys.w || keys.arrowup) { cam.ty += v; any = true; } if (keys.s || keys.arrowdown) { cam.ty -= v; any = true; }
    if (keys.a || keys.arrowleft) { cam.tx -= v; any = true; } if (keys.d || keys.arrowright) { cam.tx += v; any = true; }
    if (keys.q) { cam.tyaw += dt * 0.8; any = true; } if (keys.e) { cam.tyaw -= dt * 0.8; any = true; }
    if (any) world.limits(S.mines[S.cur].shafts.length - 1);
  }

  // ---------------------------------------------------------------- away, saving, visibility
  function payAway(now) {
    var rep = core.offline(now);
    if (rep) { save(); if (rep.seconds >= 60) openModal('welcome', rep); }
    return rep;
  }
  var hiddenAt = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); save(); }
    else { if (hiddenAt && Date.now() - hiddenAt > 60000) payAway(Date.now()); hiddenAt = 0; last = performance.now(); }
  });
  window.addEventListener('pagehide', save);
  document.addEventListener('backroom:lang', function () { panelHTML = ''; renderPanel(); renderModal(true); refreshLabels(); gaugeHTML = ''; });

  // ---------------------------------------------------------------- dev switches
  if (devOK) {
    var dv = $('dev'); dv.hidden = false;
    var B = [['+$', function () { core.devCash(Math.max(1e4, core.income() * 600)); }], ['Skip 1h', function () { var r = core.skipTime(3600); toast('Skipped 1 h', money(r.total)); }],
      ['Late game', lateGame], ['+100 RP', function () { S.rp += 100; }], ['+50 PP', function () { S.pp += 50; }], ['Away 2h', function () { S.lastSeen = Date.now() - 7200e3; payAway(Date.now()); }],
      ['x2 boost 5m', function () { core.addBoost('dev', 2, 300); }]];
    ['x2', 'auto', 'speed', 'storage', 'offline', 'lift'].forEach(function (p) { B.push(['perk ' + p, function () { var o = {}; for (var k in core.perks) o[k] = core.perks[k]; o[p] = !o[p]; core.setPerks(o); }]); });
    B.forEach(function (x) { var b = document.createElement('button'); b.className = 'btn'; b.textContent = x[0]; b.onclick = function () { x[1](); refreshLabels(); renderHUD(); }; dv.appendChild(b); });
  }
  function lateGame() {
    var G = S.mines[0];
    while (G.shafts.length < 12) G.shafts.push({ L: 1, bin: 0, acc: 0, ph: 'idle', t: 0, run: 0 });
    G.shafts.forEach(function (sh, i) { sh.L = Math.max(sh.L, 260 - i * 12); G.mgrs['s' + i] = 'foreman'; });
    G.lift.L = 230; G.yard.L = 220; G.mgrs.lift = 'operator'; G.mgrs.yard = 'yardboss'; G.cash += 1e12; G.earned += 5e12; G.cycleEarned += 5e12;
    [1, 2].forEach(function (r) { var M = S.mines[r]; M.open = true; while (M.shafts.length < 5) M.shafts.push({ L: 60, bin: 0, acc: 0, ph: 'idle', t: 0, run: 0 }); M.shafts.forEach(function (sh, i) { M.mgrs['s' + i] = 'foreman'; }); M.lift.L = 80; M.yard.L = 80; M.smelt.L = 60; M.rack.L = 60; M.mgrs.lift = 'operator'; M.mgrs.yard = 'yardboss'; M.cash += 1e9; });
    S.rp += 200; world.setMine(S.cur, core); resize(); save();
  }

  // ---------------------------------------------------------------- main loop
  var last = performance.now(), panelT = 0, modalT = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    if (document.hidden) return;
    core.tick(dt, Date.now());
    handleEvents();
    world.sync(core);
    keyPan(dt);
    world.frame(dt, core);
    MLAudio.depth(world.depthFrac());
    lblT -= dt; if (lblT <= 0) { lblT = 0.2; refreshLabels(); }
    placeLabels();
    hudT -= dt; if (hudT <= 0) { hudT = 0.12; renderHUD(); }
    panelT -= dt; if (panelT <= 0) { panelT = 0.25; renderPanel(); }
    modalT -= dt; if (modalT <= 0) { modalT = 0.5; if (modal && (modal.kind === 'report' || modal.kind === 'map' || modal.kind === 'research')) renderModal(false); }
    if (dirtySave || Date.now() - lastSave > 5000) { lastSave = Date.now(); dirtySave = false; save(); }
  }

  // ---------------------------------------------------------------- start
  world.limits(Math.max(0, S.mines[S.cur].shafts.length - 1));
  refreshLabels(); renderHUD();
  $('loading').hidden = true;
  // Passes bought in the shop (tycoon-shop.js) count before the away pay, so Idle Pro and Auto-Run apply to it.
  if (window.TycoonShop) try { core.setPerks(TycoonShop.perksNow('motherlode')); } catch (e) {}
  var firstRep = payAway(Date.now());
  save();
  requestAnimationFrame(loop);

  window.Motherlode = { core: core, world: world, save: save, store: store, openModal: openModal, openPanel: openPanel, goMine: goMine, lastAway: firstRep };
  document.dispatchEvent(new CustomEvent('tycoon:ready', { detail: { game: 'motherlode', core: core } }));
  if (window.TycoonShop) TycoonShop.attach({ game: 'motherlode', core: core, toast: function (txt) { toast(txt, ''); } });
})();
