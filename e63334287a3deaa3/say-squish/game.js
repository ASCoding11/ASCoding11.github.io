/*
 * Say Squish!: the page. Reads the thumbs, runs or follows a show (show.js, net.js), draws the stage (draw.js) and turns the cards over.
 * mode: '' (menu or lobby), 'solo' (this phone runs everything) or 'net'. M is the show, M.S the round, V what the drawing needs, me your seat (-1: watching).
 * The cards follow M.ph wherever it comes from, so the phone running a show and the phones following it go through the same code.
 * Saved on this phone: saysquish:name, :moved (you know how to move), :look, :solo (ticks of the solo jobs, one number each, bits 1 2 4), :mute, :room (the last code),
 * :had (the kinds of round played here, the latest last).
 */
(function () {
  'use strict';
  var SQ = window.SQ, Sh = window.SQShow, D = window.SQDraw, Mv = window.SQMove, W = window.SQWords, Snd = window.SQSound, Al = window.SQAlbum, Net = window.SQNet, C = D.C, $ = function (id) { return document.getElementById(id); }, cv = $('view'), c = cv.getContext('2d'), clamp = SQ.clamp;
  var mode = '', M = null, V = null, me = 0, job = null, one = '', tapped = false, asked = false, away = false, view = { x: 0, U: 60, U0: 60, zoom: 1, W: 1, H: 1, y: 1, dpr: 1 }, now = 0, pageAt = 0, last = 0, acc = 0, fx = [], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, shake = 0, page = '', used = {}, over = false;
  var BOTS = ['Mop', 'Fig', 'Gus', 'Dot', 'Tuna', 'Wanda', 'Biscuit', 'Kev', 'Olive', 'Bongo', 'Pudding', 'Nell'], GUEST = window.SQ_GUEST, ONLINE = !!window.SQ_ONLINE, HASH = location.hash.slice(1);
  var store = { get: function (k) { try { return localStorage.getItem('saysquish:' + k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem('saysquish:' + k, v); } catch (e) {} } };
  var look = parseInt(store.get('look'), 10), name = store.get('name') || ''; if (!(look >= 0 && look < 8)) look = Math.floor(Math.random() * 8);
  function put(e, t) { if (e.__t !== t) { e.__t = t; e.textContent = t; } }
  function el(t, cls, txt) { var e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function again(e, k) { e.classList.remove(k); void e.offsetWidth; e.classList.add(k); }

  // ------------------------------------------------------------------ thumbs and keys
  var stick = { id: null, x: 0, y: 0, mx: 0, my: 0 }, keys = {}, hopT = 0;
  function playing() { return !!(M && M.ph === 'play' && page === ''); }
  function hopNow() { hopT = 0.16; }
  function input() { var kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), kz = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0), k = Math.hypot(kx, kz) || 1, hop = hopT > 0; if (!playing()) return { mx: 0, mz: 0, hop: false }; return { mx: kx ? kx / k : kz ? 0 : stick.mx, mz: kz ? kz / k : kx ? 0 : stick.my, hop: hop }; }
  function knob(x, y) { var e = $('stick'); e.hidden = false; e.style.left = x + 'px'; e.style.top = y + 'px'; e.firstChild.style.transform = ''; }
  function letGo() { stick.id = null; stick.mx = stick.my = 0; $('stick').hidden = true; keys = {}; hopT = 0; }
  cv.addEventListener('pointerdown', function (e) { Snd.on(); if (!playing()) return; if (stick.id !== null) { hopNow(); return; } stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; stick.mx = stick.my = 0; knob(e.clientX, e.clientY); try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
  cv.addEventListener('pointermove', function (e) {
    if (e.pointerId !== stick.id) return; var dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy), R = 44; if (d > R * 1.5) { stick.x += dx * (1 - R * 1.5 / d); stick.y += dy * (1 - R * 1.5 / d); dx = e.clientX - stick.x; dy = e.clientY - stick.y; d = Math.hypot(dx, dy); knob(stick.x, stick.y); }
    var k = d < 9 ? 0 : Math.min(1, d / R); stick.mx = d ? dx / d * k : 0; stick.my = d ? -dy / d * k : 0; $('stick').firstChild.style.transform = 'translate(' + (d ? dx / d * Math.min(d, R) : 0) + 'px,' + (d ? dy / d * Math.min(d, R) : 0) + 'px)';
  });
  function up(e) { if (e.pointerId !== stick.id) return; stick.id = null; stick.mx = stick.my = 0; $('stick').hidden = true; } cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  $('hop').addEventListener('pointerdown', function (e) { e.preventDefault(); Snd.on(); hopNow(); $('hop').classList.add('down'); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { $('hop').addEventListener(n, function () { $('hop').classList.remove('down'); }); });
  addEventListener('keydown', function (e) { if (e.target.tagName === 'INPUT') return; if (e.code === 'Escape' && !e.repeat && M) { if (page === 'pause') resume(); else if (page === '') pause(); return; }
    // on a computer the big button on a card is Space or Enter too. Not in its first half second: you may still be hopping
    if ((page === 'intro' || page === 'pause') && (e.code === 'Space' || e.code === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!e.repeat && now - pageAt > 0.5) $(page === 'intro' ? 'ready' : 'resume').click(); return; }
    if (!playing()) return; if (!e.repeat && (e.code === 'Space' || e.code === 'Enter')) hopNow(); if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); keys[e.code] = true; });
  addEventListener('keyup', function (e) { keys[e.code] = false; }); addEventListener('blur', letGo); document.addEventListener('contextmenu', function (e) { if (M && e.target.tagName !== 'INPUT') e.preventDefault(); }); document.addEventListener('pointerdown', function () { Snd.on(); }, true); document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  // ------------------------------------------------------------------ size: the stage sits above the thumbs on an upright phone, and fills the height on its side
  function size() {
    var w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1), k = V ? V.kind : 'crowd', n = V ? V.n : 5, half = V ? V.half : 2, flat = h < 520 && w > h, wide = k === 'crowd' ? half * 2 + 0.6 : k === 'class' ? 1.1 + 0.16 * n + 1.5 : k === 'selfie' ? 1.65 + 0.07 * n + 1.5 : half * 2 + 1.2;
    if (view.W !== w || view.H !== h || view.dpr !== d || cv.width !== Math.round(w * d)) { view.W = w; view.H = h; view.dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    if (k === 'crowd') { $('hud').classList.remove('side'); var low = page === 'lobby' || page === 'menu' || page === 'marks' && w >= 900 && h > 520, sh = low && !flat ? $(page).querySelector('.sheet').offsetHeight + 26 : h * 0.3, top = page === 'menu' ? Math.min(210, h * 0.27) : 60; view.U = Math.max(24, Math.min(w * (low && flat ? 0.5 : 1) / wide, (h - sh - top) / 2.5)); view.y = h - sh - view.U * 0.25; view.cx = low && flat ? w * 0.27 : w / 2; return; }
    var hi = k === 'seesaw' ? 6.4 : k === 'cake' ? 4.6 : 3.9, near = Math.min((w - (k === 'mirror' ? 360 : 520)) / wide, k === 'camera' ? (h - 76) / 4.55 : (h - 126) / ((k === 'hats' ? 4.6 : hi) + 0.02)), big = !flat && w > h && w >= 900, side = big && (k === 'seesaw' || near > (k === 'hats' ? 0.9 : 1.12) * Math.min(w / wide, (h - 290) / hi)); view.cx = w / 2; ['hud', 'hint', 'count'].forEach(function (id) { $(id).classList.toggle('side', id === 'count' ? big : side); }); if (side) { view.U = view.U0 = near; view.y = h - (k === 'camera' ? near * 1.3 : 54 + near * 0.17);     /* Bad Photographer keeps room below for whoever holds the camera */ /* and there the words about you go under the scores: at the bottom they sat on whoever holds the camera */ $('me').style.top = k === 'camera' ? '78px' : 'auto'; $('me').style.bottom = k === 'camera' ? 'auto' : '6px'; $('count').style.right = '0'; $('count').style.top = '32%'; return; } if (flat) { view.U = Math.min((w - 230) / wide, (h - 66) / (hi - 0.15)); view.U0 = view.U; view.y = h - 24; $('me').style.top = 'auto'; $('me').style.bottom = '6px'; $('count').style.top = '34%'; $('count').style.right = '70%'; return; }
    view.U = view.U0 = Math.min(w / wide, (h - 290) / hi); view.y = Math.round(h - Math.max(k === 'camera' ? 250 : 170, (h - 120 - view.U * hi) * 0.62 + 60)); $('me').style.bottom = 'auto'; $('me').style.top = (k === 'camera' ? Math.min(h - 54, view.y + Math.round(view.U * 1.5)) : view.y + (h < 720 ? 14 : 26)) + 'px'; $('count').style.right = '0'; $('count').style.top = big ? '32%' : Math.max(150, view.y - view.U * 4.3) + 'px';
  }
  addEventListener('resize', function () { size(); });

  // ------------------------------------------------------------------ pages
  var PAGES = ['menu', 'lobby', 'solo', 'intro', 'marks', 'end', 'pause', 'bye'];
  function go(p) { if (page !== p) { letGo(); pageAt = now; } page = p; PAGES.forEach(function (q) { $(q).hidden = q !== p; }); if (p) $(p).scrollTop = 0; $('hud').hidden = !(M && M.ph === 'play'); if (p === 'pause') $('hud').hidden = true; $('menuBtn').hidden = !(M && M.ph !== 'end' && p !== 'pause' || p === 'lobby'); size(); }
  function msg(t, bad) { $('msg').textContent = t || ''; $('msg').classList.toggle('err', !!bad); size(); }
  function crowd(list) { var n = list.length; V = { kind: 'crowd', n: n, half: Math.max(1.7, 0.75 + n * 0.3), looks: list.map(function (q) { return q.look; }), names: list.map(function (q) { return q.name || ''; }), star: null, props: [], hold: -1, tw: '', set: 'class' }; V.ps = list.map(function (q, i) { var x = n < 2 ? 0 : (i / (n - 1) * 2 - 1) * (V.half - 0.65); return { i: i, x: x, y: 0, z: i % 2 ? 1.5 : 0.5, vx: 0, vz: 0, flat: 0, down: 0, side: 1, off: 0, smile: 0.4, held: 0, ouch: 0, air: false, jig: 0, vj: 0, vy: 0, want: i % 4 ? 1 : 0, t: 0.6 + i * 0.37 }; }); view.x = 0; fx = []; size(); }
  // the people waiting on the menu and in the lobby hop about, smile and now and then get squashed
  function fidget(dt) { V.ps.forEach(function (p, i) { p.t -= dt; p.flat = Math.max(0, p.flat - dt); if (p.air) { p.vy -= 20 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.air = false; p.vj += 9; } } if (p.t <= 0) { var r = Math.random(); p.t = 0.8 + Math.random() * 2.2; if (r < 0.4) p.want = p.want ? 0 : 1; else if (r < 0.75 && !calm) { p.air = true; p.vy = 5.2; } else if (r < 0.82 && V.n > 2) p.flat = 1; else p.vj += 6; } p.smile += ((p.want ? 1 : 0.05) - p.smile) * Math.min(1, dt * 7); spring(p, dt); }); V.give = 1; Mv.tick(V, dt); }
  function spring(p, dt) { p.vj += (-160 * p.jig - 9 * p.vj) * dt; p.jig = clamp(p.jig + p.vj * dt, -1, 1); }
  function drawFace() { var g = $('face').getContext('2d'); g.clearRect(0, 0, 200, 200); D.portrait(g, look, 100, 196, 124, { smile: 1 }, now); }
  function myName() { return Net.clean($('name').value) === 'Guest' && !$('name').value.trim() ? D.LOOKS[look].n : Net.clean($('name').value); }
  // left: a friend who came by a link has just left the room, which is all they can open
  function menu(left) {
    mode = ''; M = null; job = null; Al.stop(); var l = [look]; for (var i = 1; l.length < 5; i++) l.push((look + i * 3) % 8); crowd([l[1], l[2], l[0], l[3], l[4]].map(function (q) { return { look: q }; })); if (GUEST && left) $('byeT').textContent = 'You can go back in while your friends are still there.'; go(GUEST && left ? 'bye' : 'menu'); $('name').placeholder = D.LOOKS[look].n; drawFace(); Snd.music('');
  }
  function turn(d) { look = (look + d + 8) % 8; store.set('look', look); Snd.play('tap'); if (page === 'menu' && V.ps[2]) { V.looks[2] = look; V.ps[2].vj += 7; V.ps[2].smile = 1; } $('name').placeholder = D.LOOKS[look].n; drawFace(); }
  $('lookL').onclick = function () { turn(-1); }; $('lookR').onclick = function () { turn(1); }; $('name').value = name; $('name').onchange = function () { name = $('name').value.trim() ? Net.clean($('name').value) : ''; $('name').value = name; store.set('name', name); };
  $('goSolo').onclick = function () { Snd.play('card'); solo(); }; $('soloBack').onclick = function () { Snd.play('card'); menu(); };
  $('goCode').onclick = function () { Snd.play('tap'); $('codeRow').hidden = !$('codeRow').hidden; if (!$('codeRow').hidden) { $('code').value = store.get('room') || ''; $('code').focus(); } size(); };
  $('codeRow').onsubmit = function (e) { e.preventDefault(); var r = Net.code($('code').value); if (!r) return msg('A code is a word and three numbers, like mop-123.', true); enter(r); };
  function friends() { Snd.play('card'); enter(''); } $('goFriends').onclick = friends;

  // ------------------------------------------------------------------ a room
  var busy = false;
  // r: a code, or '' for a new room
  async function enter(r) {
    if (!ONLINE || busy) return; busy = true; $('name').onchange(); msg('Opening the room…'); ['goFriends', 'goSolo', 'goCode'].forEach(function (i) { $(i).disabled = true; });
    try { await (r ? Net.join(r) : Net.create()); r = Net.room; $('goFriends').textContent = 'Play with friends'; $('goFriends').onclick = friends; mode = 'net'; M = null; store.set('room', r); try { history.replaceState(null, '', '#sq-' + r); } catch (e) {} msg(''); lobby(); } catch (e) { Net.leave(); mode = ''; go('menu'); msg(e && e.message || 'That did not work.', true); } finally { busy = false; ['goFriends', 'goSolo', 'goCode'].forEach(function (i) { $(i).disabled = false; }); if (GUEST) guestMenu(); }
  }
  // rooms are off (SQ_ONLINE in index.html): one Play button, and nothing that leads to a room
  function alone() { ['goFriends', 'goCode', 'codeRow'].forEach(function (i) { $(i).hidden = true; }); $('goSolo').textContent = 'Play'; $('goSolo').className = 'go'; $('menu').classList.add('alone'); }
  function guestMenu() { ['goSolo', 'goCode', 'codeRow'].forEach(function (i) { $(i).hidden = true; }); $('goFriends').textContent = 'Join the room'; $('goFriends').onclick = function () { enter(HASH.replace(/^sq-/, '')); }; }
  function link() { return location.origin + location.pathname.replace(/index\.html$/, '') + '#sq-' + Net.room; }
  function lobby() { over = false; if (V && V.kind !== 'crowd') V = null; Al.stop(); M = null; me = -1; seen = ''; pickOpen(false); $('lobCode').textContent = Net.room.replace('-', ' '); window.SQQr.draw($('qr'), link(), C.ink, '#fffdf7'); go('lobby'); people(); Snd.music(''); }
  $('qr').onclick = function () { $('qr').parentNode.classList.toggle('big'); size(); };
  var RS = [[1, '1'], [3, '3'], [5, '5']], FS = [[0, 'Off'], [4, '4'], [6, '6'], [8, '8']];
  function seg(id, l, k) { var now = Net.set[k] + ',' + Net.host; if ($(id).__now === now) return; $(id).__now = now; $(id).replaceChildren.apply($(id), l.map(function (q) { var b = el('button', '', q[1]); b.type = 'button'; b.setAttribute('aria-pressed', Net.set[k] === q[0]); b.disabled = !Net.host; b.onclick = function () { Net.set[k] = q[0]; Snd.play('tap'); people(); }; return b; })); }
  // the host can choose the rounds. The list lives in the lobby's own sheet, because a room update sends any other page back to the lobby
  var picks = [], MOST = 5;
  function pickRow() {
    var h = had(), all = SQ.NAMES.length, left = SQ.NAMES.filter(function (k) { return h.indexOf(k) < 0; }).length, n = picks.length, open = !$('pick').hidden;
    if (!Net.host && (n || open)) { picks = []; n = 0; if (open) pickOpen(false); }
    $('optR').parentNode.hidden = !!n; $('pickB').hidden = !Net.host; $('pickB').textContent = n ? 'Change' : 'Pick';
    $('pickN').textContent = n ? picks.map(function (k) { return Sh.ABOUT[k].n; }).join(', ') : (Net.host ? 'A surprise mix. ' : 'There are ' + all + ' kinds. ') + (left === all ? (Net.host ? 'All ' + all + ' are new to you.' : 'All new to you.') : left ? left + (Net.host ? ' of ' + all : '') + ' you haven\u2019t played.' : 'You\u2019ve played them all.');
  }
  function pickOpen(on) { $('pick').hidden = !on; $('lobby').classList.toggle('picking', on); if (on) pickList(); size(); }
  function pickList() {
    var h = had(); $('pickL').replaceChildren.apply($('pickL'), SQ.NAMES.map(function (k) {
      var b = el('button', h.indexOf(k) < 0 ? 'new' : ''); b.type = 'button'; b.append(thumb(k, ''), cardName(k)); b.dataset.k = k;
      b.onclick = function () { var at = picks.indexOf(k); if (at < 0 && picks.length >= MOST) return; if (at < 0) picks.push(k); else picks.splice(at, 1); Snd.play('tap'); pickMark(); }; return b;
    })); $('pickL').scrollTop = 0; pickMark();
  }
  function pickMark() {
    var n = picks.length; $('pickL').classList.toggle('full', n >= MOST); $('pickP').textContent = n >= MOST ? 'That\u2019s five. Tap one again to drop it.' : n > 1 ? 'The last one you pick counts double.' : 'Tap them in the order you want to play.';
    [].forEach.call($('pickL').children, function (b) { var at = picks.indexOf(b.dataset.k); b.setAttribute('aria-pressed', at >= 0); if (at < 0) delete b.dataset.n; else b.dataset.n = at + 1; });
  }
  $('pickB').onclick = function () { Snd.play('card'); pickOpen(true); };
  $('pickOk').onclick = function () { Snd.play('card'); pickOpen(false); people(); };
  $('pickX').onclick = function () { picks = []; Snd.play('card'); pickOpen(false); people(); };
  var count = 0;
  function people() {
    if (mode !== 'net') return; var l = Net.people(); if (l.length > count && count) Snd.play('join'); count = l.length; if (page !== 'lobby') return; seg('optR', RS, 'r'); seg('optF', FS, 'f'); pickRow();
    var sig = l.map(function (o) { return o.uid + o.look + o.name; }).join(); if (!V || V.kind !== 'crowd' || V.sig !== sig) { crowd(l); V.sig = sig; }
    var boss = l.filter(function (o) { return o.uid === Net.hostId; })[0], ok = l.length > 1 || Net.set.f > 1; $('start').hidden = !Net.host; $('start').disabled = !ok; $('lobMsg').textContent = Net.host ? (l.length > 1 ? l.length + ' of you are here.' : ok ? 'Just you so far. Bots will fill in.' : 'You need a friend or some bots.') : boss ? 'Waiting for ' + boss.name + ' to press Start.' : 'Coming in…'; size();
  }
  setInterval(function () { if (page === 'lobby') people(); }, 1000);
  $('share').onclick = function () { var u = link(), t = 'Come and get squashed: ' + u; Snd.play('tap'); function said(m) { put($('share'), m); setTimeout(function () { put($('share'), 'Send the link'); }, 1800); } if (navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({ title: 'Say Squish!', text: 'Come and get squashed', url: u }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { said('Link copied'); }, function () { said(Net.room); }); else said(Net.room); };
  function freeLook(m, want) { var t = {}; m.seats.forEach(function (s) { t[s.look] = 1; }); if (!t[want]) return want; for (var i = 1; i < 8; i++) if (!t[(want + i) % 8]) return (want + i) % 8; return want; }
  function cast(humans, n) { var m = { seats: [] }, names = BOTS.slice().sort(function () { return Math.random() - 0.5; }); humans.forEach(function (h) { m.seats.push({ uid: h.uid || '', name: h.name, look: freeLook(m, h.look), bot: false }); }); while (m.seats.length < n) { var nm = names.pop(); if (m.seats.some(function (s) { return s.name === nm; })) continue; m.seats.push({ uid: '', name: nm, look: freeLook(m, Math.floor(Math.random() * 8)), bot: true }); } return m.seats; }
  function seed() { return (Math.random() * 4e9) >>> 0; }
  $('start').onclick = function () { if (!Net.host) return; Snd.play('card'); var l = Net.people().filter(function (o) { return !o.a; }).slice(0, 8), m = Sh.make({ id: seed() % 1e9, seed: seed(), seats: cast(l, Math.max(2, l.length, Net.set.f)), rounds: Net.set.r, had: had(), skill: 0.45, only: picks }); picks = []; begin(m); Net.show(m); };

  // ------------------------------------------------------------------ on your own
  // the kinds of round played on this phone, so a show can start with what you haven't seen
  function had() { return String(store.get('had') || '').split(',').filter(function (k) { return SQ.NAMES.indexOf(k) >= 0; }); }
  function mark(k) { store.set('had', had().filter(function (q) { return q !== k; }).concat(k).join()); }
  var small = {};
  function thumb(k, tw) { var q = small[k + tw] || (small[k + tw] = D.example(k, tw, 1, 0, 170)), c = document.createElement('canvas'); c.width = q.width; c.height = q.height; c.getContext('2d').drawImage(q, 0, 0); return c; }
  function cardName(k) { var s = el('span'); Sh.ABOUT[k].n.split(' ').forEach(function (w, i) { if (i) s.append(' '); s.append(el('i', '', w.replace('togr', 'to\u00adgr'))); }); return s; }     // whole words, and only Photographer may break, on a card it doesn't fit
  function kinds() { var h = had(); $('kinds').replaceChildren.apply($('kinds'), SQ.NAMES.map(function (k) { var b = el('button', h.indexOf(k) < 0 ? 'new' : ''); b.type = 'button'; b.append(thumb(k, ''), cardName(k)); b.onclick = function () { Snd.play('card'); solo1(k); }; return b; })); }
  function solo1(k) { mode = 'solo'; job = null; one = k; begin(Sh.make({ seed: seed(), seats: cast([{ name: myName(), look: look }], 6), skill: 0.4, plan: [{ kind: k, tw: '', dbl: false }] })); }
  function saved() { return String(store.get('solo') || '').split('.').map(function (v) { return v & 7; }); }
  function bits(v) { return (v & 1) + (v >> 1 & 1) + (v >> 2 & 1); }
  function jobs() { var s = saved(), tot = 0, shut = 0; $('jobs').replaceChildren.apply($('jobs'), Sh.JOBS.map(function (j, i) { var v = s[i] | 0, li = el('li'), b = el('button'), d = el('div'), t = el('span', 'tk'), k; tot += bits(v); b.type = 'button'; b.disabled = shut > 2; for (k = 0; k < 3; k++) t.append(el('i', v >> k & 1 ? 'on' : '')); d.append(el('strong', '', j.n), el('small', '', Sh.title({ kind: j.kind, tw: j.tw || '' }))); b.append(el('b', '', i + 1), d, t); b.onclick = function () { Snd.play('card'); doJob(i); }; li.append(b); if (!v) shut++; return li; })); $('tot').textContent = tot + ' / ' + Sh.JOBS.length * 3; }
  function solo() { kinds(); jobs(); go('solo'); }
  function aims(j) { return ['Finish in the top ' + Math.ceil(j.seats / 2), j.own, 'Come first']; }
  function doJob(i) { var j = Sh.JOBS[i]; mode = 'solo'; job = i; one = ''; begin(Sh.make({ seed: seed(), seats: cast([{ name: myName(), look: look }], j.seats), skill: j.skill, even: true, plan: [{ kind: j.kind, tw: j.tw || '', dbl: false }] })); }
  $('quick').onclick = function () { Snd.play('card'); mode = 'solo'; job = null; one = ''; begin(Sh.make({ seed: seed(), seats: cast([{ name: myName(), look: look }], 6), rounds: 5, had: had(), skill: 0.4 })); };
  function begin(m) { M = m; used = {}; seen = ''; over = tapped = false; me = mode === 'solo' ? 0 : M.seats.findIndex(function (s) { return s.uid === Net.uid; }); $('endAims').hidden = true; }

  // ------------------------------------------------------------------ the cards follow the show
  var seen = '';
  function turnTo() {
    var key = M.id + ':' + M.at + ':' + M.ph; if (key === seen || M.ph === 'play' && !M.S) return; var was = seen; seen = key; $('card').hidden = true; put($('count'), '');
    if (M.ph === 'intro') card(); else if (M.ph === 'play') round(); else if (M.ph === 'marks') { shelf(); $('mkT').textContent = M.at + 2 === M.plan.length ? 'One round to go' : 'So far'; $('mkL').replaceChildren.apply($('mkL'), Al.board(M, me, true)); dareList('mkDares'); $('mkN').textContent = M.plan[M.at + 1] ? 'Next: ' + Sh.title(M.plan[M.at + 1]) : ''; go('marks'); Snd.play('cheer'); Snd.music(''); } else finish(was);
  }
  function shelf() { crowd(Sh.ranks(M).slice(0, 5).map(function (r) { return { look: M.seats[r.i].look }; })); V.set = D.place(M.plan[M.at]); }
  function card() {
    var p = M.plan[M.at], a = Sh.ABOUT[p.kind], l = M.plan.length, own = job != null ? Sh.JOBS[job] : null, mine = me >= 0 ? M.seats[me].look : look; $('inK').textContent = own ? 'Job ' + (job + 1) + ': ' + own.n + '. ' + own.by + '.' : l > 1 ? 'Round ' + (M.at + 1) + ' of ' + l + (p.dbl ? '. Double points!' : '') : 'One round';
    $('inRow').hidden = l < 2; if (l > 1) $('inRow').replaceChildren.apply($('inRow'), M.plan.map(function (q, i) { var li = el('li', i < M.at ? 'was' : i === M.at ? 'now' : ''); li.append(thumb(q.kind, q.tw)); li.title = Sh.title(q); return li; }));
    $('inT').textContent = Sh.title(p); $('inGo').textContent = a.go; $('inTip').textContent = p.tw ? Sh.TW[p.tw].tip : a.tip; $('inTip').hidden = !!own && !p.tw; [['exY', 1], ['exN', 0]].forEach(function (q) { $(q[0]).replaceChildren(D.example(p.kind, p.tw, q[1], mine, innerWidth >= 900 ? 640 : 320)); }); $('inAims').hidden = !own; if (own) $('inAims').replaceChildren.apply($('inAims'), ticksList(aims(own), [], saved()[job] | 0)); dareCard();
    crowd(M.seats.slice(0, 5).map(function (s) { return { look: s.look }; })); V.set = D.place(p); tapped = false; $('ready').disabled = false; put($('ready'), 'Ready'); go('intro'); Snd.play('card'); Snd.music('');
  }
  // Secret dares (Sh.dare): on the card, a little sign in the round, and who did theirs afterwards. Only ever your own until the round is over
  function seat() { return mode === 'solo' ? 0 : M.seats.findIndex(function (s) { return s.uid === Net.uid; }); }
  function rivalCard() { var r = M.at ? -1 : Sh.rival(M); $('inRival').hidden = r < 0; if (r >= 0) $('inRival').textContent = 'Watch out for ' + M.seats[r].name + '. They\'re the one to beat.'; }
  function dareCard() { rivalCard(); var i = seat(), d = Sh.dare(M, M.at, i), t = d && Sh.dareText(M, d, i); $('inDare').hidden = !d; if (d) $('inDare').replaceChildren(el('b', '', 'Secret dare, +' + d.pts), el('span', '', t.charAt(0).toUpperCase() + t.slice(1) + '.' + (M.seats.some(function (q, j) { return j !== i && (q.uid || !q.bot); }) ? ' Don\'t tell!' : ''))); }
  function dareSign() {
    var d = me >= 0 ? Sh.dare(M, M.at, me) : null, got = d ? Sh.dared(M, M.at, me) : 0, done = !!d && got >= d.n, e = $('dare'); e.hidden = !d; if (!d) return;
    put(e, done ? 'Dare done! +' + d.pts : Sh.dareText(M, d, me, true) + ' ' + got + '/' + d.n); e.classList.toggle('on', done); if (done && !V.dared) { V.dared = true; again(e, 'hit'); Snd.play('good'); }
  }
  function dareList(id) {
    var own = seat(), l = M.seats.map(function (s, i) { var d = Sh.dare(M, M.at, i), got = d ? Sh.dared(M, M.at, i) : 0, on = !!d && got >= d.n; return d && { i: i, on: on, t: (i === own ? 'You' : s.name) + ': ' + Sh.dareText(M, d, own) + (on ? '. +' + d.pts : got ? '. Only ' + got : '. Not once') }; });
    l = l.filter(function (q) { return q && (q.on || q.i === own); }).sort(function (a, b) { return (b.i === own) - (a.i === own); }).slice(0, 4);
    $(id).hidden = !l.length; $(id).replaceChildren.apply($(id), ticksList(l.map(function (q) { return q.t; }), l.map(function (q) { return q.on; }), 0));
  }
  function ticksList(l, got, had) { return l.map(function (t, i) { var li = el('li', got[i] || had >> i & 1 ? 'on' : ''); li.append(el('i'), el('span', '', t)); return li; }); }
  $('ready').onclick = function () { tapped = true; Snd.play('tap'); if (mode === 'net') { Net.ready = Net.token(M); Net.sendT = 0; $('ready').disabled = true; } };
  $('marks').onclick = function () { if (mode === 'solo') M.t = Math.min(M.t, 0.01); };
  function swap() { if (V && V.S && M && M.S) { var old = V.ps; V.ps = M.S.ps; V.S = M.S; V.ps.forEach(function (p, i) { p.jig = p.vj = 0; p.m = old[i] && old[i].m; }); } }
  function seated() { $('me').hidden = $('hop').hidden = me < 0; chips(); }
  function round() {
    var S = M.S; me = mode === 'solo' ? 0 : M.seats.findIndex(function (s) { return s.uid === Net.uid; }); V = { kind: S.kind, set: D.place(S), tw: S.tw, air: {}, n: S.n, ps: S.ps, S: S, half: S.half, looks: M.seats.map(function (s) { return s.look; }), names: M.seats.map(function (s) { return s.name; }), star: null, props: [], hold: -1 }; S.ps.forEach(function (p) { p.jig = p.vj = 0; });
    mark(S.kind); fx = []; view.x = 0; asked = false; counted = 0; lineAt = -1; acc = 0; chips(); go(''); say('Photographer', me < 0 ? 'You\'re in the next round.' : W.LINES[S.kind][0]); $('me').hidden = $('hop').hidden = me < 0; hint(me >= 0 && !store.get('moved')); Snd.quiet = mode === 'net' && !Net.host; Snd.music(SQ.place(S));
  }
  function hint(on) { $('hint').hidden = !on; if (!on) return; var k = !matchMedia('(any-pointer:coarse)').matches; $('hint').classList.toggle('keys', k); $('hintTxt').textContent = k ? 'Arrow keys to move, Space to hop' + (V && V.kind === 'pie' ? ' or throw' : V && V.kind === 'ball' ? ' into the ball' : V && V.kind === 'scarf' ? ' over scarves' : V && V.kind === 'camera' ? ' or snap' : '') : 'Drag to move'; moved = 0; }
  var moved = 0;
  function finish(was) {
    if (over) return; over = true; var r = Sh.ranks(M), top = r.filter(function (q) { return q.rank === 1; }), mine = r.filter(function (q) { return q.i === me; })[0], won = mine && mine.rank === 1; V = null; crowd([{ look: M.seats[r[0].i].look }]);
    $('endT').textContent = won ? top.length > 1 ? 'You share first place!' : 'You win!' : Al.headline(M); $('endAims').hidden = job == null; dareList('endDares');
    if (job != null) { var j = Sh.JOBS[job], got = Sh.ticks(M, j), s = saved(), had = s[job] | 0, v = had | (got[0] ? 1 : 0) | (got[1] ? 2 : 0) | (got[2] ? 4 : 0); while (s.length < Sh.JOBS.length) s.push(0); s[job] = v; store.set('solo', s.join('.')); $('endAims').replaceChildren.apply($('endAims'), ticksList(aims(j), got, had)); if (!won) $('endT').textContent = v & ~had ? 'Job done!' : v ? 'Done before' : 'Try that again'; put($('again'), v && job + 1 < Sh.JOBS.length ? 'Next job' : 'Try again'); }
    else put($('again'), mode === 'net' ? 'Back to the room' : one ? 'Again' : 'Another show'); Sh.photos(M).forEach(words); M.favs = M.favs || {}; Al.show(M, me, liked); Al.hearts(M, voter(), mode === 'solo'); go('end'); Snd.music(''); Snd.play(won ? 'win' : mine && mine.rank === M.seats.length ? 'bad' : 'cheer');
  }
  // one heart each, and tapping it again takes it back. k: '' only looks again
  function voter() { return mode === 'net' ? Net.uid : 'me'; }
  function liked(k) { if (!M || !M.favs) return; var u = voter(); if (k) { if (M.favs[u] === k) { delete M.favs[u]; Snd.play('tap'); } else { M.favs[u] = k; Snd.play('star', 0.7); } Net.sendT = 0; } Al.hearts(M, u, mode === 'solo'); }
  $('again').onclick = function () { Snd.play('card'); Al.stop(); if (mode === 'net') { if (Net.host) { M = null; Net.sendT = 0; } lobby(); return; } if (job != null) { var i = saved()[job] && job + 1 < Sh.JOBS.length ? job + 1 : job; doJob(i); } else if (one) solo1(one); else $('quick').onclick(); };
  $('endMenu').onclick = function () { Snd.play('card'); quit(); }; $('save').onclick = function () { put($('save'), 'Wait…'); Al.save(M, function (t) { put($('save'), t || 'Save the album'); setTimeout(function () { put($('save'), 'Save the album'); }, 2500); }); };
  function quit() { var n = mode === 'net'; if (n) { Net.leave(); if (!GUEST) try { history.replaceState(null, '', location.pathname); } catch (e) {} } if (!n && (job != null || one)) { mode = ''; M = null; job = null; one = ''; crowd([{ look: look }]); solo(); Snd.music(''); } else menu(true); }
  function pause() { $('pzT').textContent = mode === 'net' ? 'Menu' : 'Paused'; put($('mute'), Snd.muted ? 'Sound is off' : 'Sound is on'); $('resume').textContent = mode === 'net' ? 'Back' : 'Carry on'; $('leave').textContent = mode === 'net' ? 'Leave the room' : 'Give up'; if (!matchMedia('(any-pointer:coarse)').matches) $('keys').textContent = 'Arrow keys or WASD to move. Space hops: from close you knock people over, from further away you land on their head. Hold still and you smile.'; back = page; go('pause'); Snd.play('tap'); }
  var back = ''; function resume() { go(M && M.ph === 'play' ? '' : back); if (mode === 'net') { seen = page === 'lobby' ? '' : seen; } last = performance.now(); }
  $('menuBtn').onclick = pause; $('resume').onclick = function () { Snd.play('tap'); resume(); }; $('leave').onclick = function () { Snd.play('card'); quit(); }; $('mute').onclick = function () { Snd.muted = !Snd.muted; put($('mute'), Snd.muted ? 'Sound is off' : 'Sound is on'); Snd.play('tap'); }; $('rejoin').onclick = function () { enter(HASH.replace(/^sq-/, '')); };

  // ------------------------------------------------------------------ during a round
  function say(who, t, small) { put($('sayWho'), who); var k = t + (small || ''); if ($('sayWhat').__k !== k) { $('sayWhat').__k = k; $('sayWhat').textContent = t; if (small) $('sayWhat').append(el('small', '', small)); $('say').classList.toggle('big', !!small); if (!small) $('say').classList.remove('big'); again($('say'), 'pop'); } }
  function chips() { var S = M.S; $('chips').replaceChildren(); V.chips = V.looks.map(function (l, i) { var e = el('div', 'chip' + (i === me ? ' me' : '')), k = document.createElement('canvas'), b = el('span', '', '0'); k.width = 92; k.height = 74; D.portrait(k.getContext('2d'), l, 46, 104, 70, { smile: 0.7 }); e.append(k, b); e.title = V.names[i]; $('chips').append(e); return { e: e, b: b }; }); scores(S); }
  function scores(S) { if (!V || !V.chips || !S) return; var top = Math.max.apply(null, S.ps.map(function (p) { return p.sum; })); V.chips.forEach(function (q, i) { put(q.b, String(S.ps[i].sum)); q.e.classList.toggle('top', top > 0 && S.ps[i].sum === top); }); dareSign(); }
  // the last second before a flash in a crowd of six or more: only words about you, so the picture can be seen
  function hush(S) { return S.n > 5 && S.ph === 'go' && S.t < 1.2; }
  // How high a word starts: over its own person's head and any face right behind it, but never so high that nobody can tell whose it is.
  function clear(p, x) { var y = p.y + 1.5, S = M && M.S, k = SQ.scaleAt(p.z); if (S) S.ps.forEach(function (q) { if (Math.abs(SQ.project(q.x, 0, q.z).x - x * k) < 1) y = Math.max(y, SQ.project(q.x, q.y + (q.flat > 0 ? 0.8 : 1.9), q.z).y / k - p.z * SQ.RISE); }); return Math.min(y, p.y + (S && S.kind === 'pile' ? 2.2 : 2.8)); }
  function word(t, p, col, dx) { if (fx.filter(function (q) { return q.k === 'w'; }).length > 1) return; fx.push({ k: 'w', t: t, x: p.x + (dx || 0), y: clear(p, p.x + (dx || 0)), z: p.z, a: 0, life: 0.7, r: (Math.random() - 0.5) * 0.4, c: col || C.paper }); if (M && M.S && M.S.n > 5) { fx[fx.length - 1].small = 0.7; } }
  function puff(p, n, col) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.28; fx.push({ k: 'p', x: p.x, y: p.y + 0.06, z: p.z, vx: Math.cos(a) * 1.6, vy: 0.6 + Math.random(), vz: Math.sin(a) * 0.8, a: 0, life: 0.35 + Math.random() * 0.25, c: col || C.paper, r: 0.06 + Math.random() * 0.08 }); } }
  function event(e) {
    if (!V || !M || !M.S || V.S !== M.S) return;
    // whoever only follows the round hears of a fall. Both of them up in the air: that was a dodge. Somebody who is knocked off a stool isn't
    if (e.k === 'bonk' && M.S.kind === 'stools' && mode === 'net' && !Net.host && e.v > 0.85 && M.S.ps[e.by] && M.S.ps[e.by].air && M.S.ps[e.p].air) e = { k: 'dodge', p: e.by, by: e.p };
    if (e.k === 'bonk' && M.S.kind === 'scarf' && mode === 'net' && !Net.host && e.v > 0.85) { var pair = SQ.catcher(M.S, e.p); M.S.ps[e.p].by = pair; if (pair >= 0) e = { k: 'trip', p: e.p, by: pair }; }
    if (e.k === 'phone' && M.S.kind !== 'selfie' && M.S.kind !== 'camera') return; if (e.k === 'board' && M.S.kind === 'ducks') return; var S = M.S, p = S.ps[e.p], mine = e.p === me || e.by === me, v = mine ? 1 : 0.32; if (e.k === 'snap') return snapped(e.pic); if (e.k === 'go') { $('card').hidden = true; asked = false; if (M.S.tw === 'dark') Snd.play('thunk', 0.8); return; } if (e.k === 'bang') return bump(S, e); if (!p && e.k !== 'board') return;
    if (S.kind === 'pie' && pies(S, e, p, mine)) return;
    if (S.kind === 'camera') { if (e.k === 'phone') { Snd.play('phone', mine ? 1 : 0.5); if (mine) { Snd.shake(30); word('YOUR TURN!', { x: S.frame.x, y: 0, z: 0 }, C.star); } return; } if (SQ.behind(S, e.p)) return; }   // whoever has the camera isn't on the stage: no puffs, no falling off
    if (S.kind === 'hats') {
      if (e.k === 'board') return;   // (a friend's screen: a loose hat changed, nothing fell over)
      if (e.k === 'hat') { var n = SQ.slot(S, e.p); p.vj += 4; Snd.play('hat', mine ? 1 : 0.35, 1 + 0.09 * Math.max(0, n - 1)); if (mine) { Snd.shake(12); word(n > 1 ? n + ' HATS!' : 'HAT!', p, C.star); } return; }
      if (e.k === 'knock') { p.vj += 6; p.clutch = SQ.spared(S); puff({ x: p.x, y: p.y + 1.4, z: p.z }, 6, '#fff2cf'); Snd.play('topple', mine ? 1 : 0.45); if (mine || S.n < 5) word('HATS OFF!', { x: p.x, y: p.y + 0.5, z: p.z }, e.p === me ? '#ff9a8a' : e.by === me ? C.star : C.paper); if (mine) { shake = Math.max(shake, e.p === me ? 0.7 : 0.35); Snd.shake(e.p === me ? 45 : 20); } return; }
    }
    if (e.k === 'thud') return; // every screen sees it land for itself, in frame()
    if (e.k === 'trip') { var ours = me >= 0 && S.kind === 'scarf' && e.p !== me && e.by === Math.min(me, SQ.mate(S, me)); Snd.play('trip', ours || e.p === me ? 1 : 0.35); puff(p, 4, '#f3e3c0'); if (e.p === me) word('TANGLED!', p, '#ffb469'); else if (ours) word('GOT ONE!', p, '#ffe08a'); return; }
    if (e.k === 'fling') { p.vj -= 7; puff(p, 7, '#fff2cf'); Snd.play('fling', mine ? 1 : 0.6); word('WHEEE!', p, C.star); return; }
    if (e.k === 'boot') { V.air.kick = 1; Snd.play('boot', mine ? 1 : 0.5); puff(p, 5, '#fff2cf'); if (mine) word('BOOT!', p, SQ.team(S, e.p) ? '#ffb469' : '#8fc1ff'); return; }
    if (e.k === 'hop') { if (e.p === me && p.duck) V.dodged = performance.now() + 1400; p.vj -= 5; puff(p, 3); Snd.play('hop', v); } else if (e.k === 'land') { p.vj += 9; puff(p, 5); Snd.play('land', v); }
    else if (e.k === 'flat') { if (mine || S.n < 6 || S.kind !== 'hats' && S.kind !== 'ball' && !hush(S)) word('SQUISH', p, C.star); puff(p, 8); Snd.play('flat', mine ? 1 : 0.6); if (mine) { shake = 1; Snd.shake(e.p === me ? [30, 30, 60] : 25); } if (e.by === 0) M.stomps = (M.stomps | 0) + 1; }
    else if (e.k === 'bonk') { p.vj += 7; if (mine || e.v > 0.85 && S.n < 6) word('BONK', p); if (mine) { shake = Math.max(shake, 0.6); Snd.shake(e.p === me ? 45 : 15); } Snd.play('bonk', v); if (e.by === 0) M.bonks = (M.bonks | 0) + 1; } else if (e.k === 'fell') Snd.play('fell', v);
    else if (e.k === 'bump') { p.vj += 2.5; if (S.ps[e.by]) S.ps[e.by].vj += 2.5; if (mine) Snd.play('bump', 0.7); } else if (e.k === 'off') { if (mine || !hush(S)) word('WAAAH', { x: p.x - (e.s || p.side) * 0.6, y: 0.4, z: p.z }); Snd.play('off', mine ? 0.9 : 0.45); if (mine) Snd.shake(80); }
    else if (e.k === 'slice') { Snd.play('slice', mine ? 1 : 0.4); p.vj += 4; if (mine) word('CAKE!', p, '#ffc5d8'); } else if (e.k === 'splat') { Snd.play('splat', mine ? 1 : 0.5); word('SPLAT', p, '#ffc5d8'); puff(p, 9, '#ff93b8'); }
    else if (e.k === 'nick') { p.vj += 6; Snd.play('pinch', mine ? 1 : 0.35); if (mine) word('HEY!', p); }
    else if (e.k === 'bank') { Snd.play('bank', mine ? 1 : 0.35); if (mine) word('SAFE!', p, C.star); } else if (e.k === 'sat') { p.vj += 9; Snd.play('sat', (mine ? 1 : 0.45) * (e.again ? 0.6 : 1)); if (mine && !e.again) word('MINE!', p, C.star); }
    else if (e.k === 'dodge') { var who = S.ps[e.by]; p.vj -= 4; Snd.play('dodge', mine ? 1 : 0.55); if (who) { puff(who, 7); word('MISSED!', who, e.p === me ? C.star : C.paper); } if (mine) { shake = Math.max(shake, 0.4); Snd.shake(e.p === me ? 20 : 45); } }
    else if (e.k === 'up') { p.vj += 8; if (S.ps[e.by]) S.ps[e.by].vj += 8; var lv = Math.max(1, Math.round(p.y / SQ.HEAD)); Snd.play('up', mine ? 1 : 0.45, 1 + 0.16 * (lv - 1)); if (mine) Snd.shake(15); if (lv > 1 || mine) word(lv > 1 ? lv + ' UP!' : 'HUP!', p, C.star); }
    else if (e.k === 'duck') { Snd.play('quack', mine ? 1 : 0.4, 1 + 0.07 * Math.min(e.v - 1, 7)); if (mine) { Snd.shake(12); word(e.v > 1 ? e.v + ' DUCKS!' : 'QUACK!', p, C.star); } }
    else if (e.k === 'choo') { Snd.play('choo', 1); if (!(V.choo || []).some(function (q) { return performance.now() - q.at < 400; })) word('AH-CHOO!', { x: p.x, y: p.y + 0.75, z: p.z }, '#e4f7a8'); shake = Math.max(shake, 0.6); if (mine) Snd.shake(60); (V.choo = V.choo || []).push({ p: e.p, at: performance.now() }); }
    else if (e.k === 'stifle') { Snd.play('stifle', mine || e.by === me ? 1 : 0.5); if (mine || e.by === me || !hush(S)) word('BLESS YOU!', p, C.paper); if (mine || e.by === me) Snd.shake(30); }
    else if (e.k === 'caught') { Snd.play('gasp', mine || e.q === me ? 1 : 0.35); word('CAUGHT!', p, mine ? '#ff9a8a' : C.paper, p.x < V.S.ps[e.q].x ? -0.6 : 0.6); if (mine) Snd.shake(30); glare(e.q, p); }
    else if (e.k === 'spill') { Snd.play('spill', mine ? 1 : 0.6); puff(p, 6); if (mine || e.v > 2 && !hush(S)) word(e.v > 1 ? e.v + ' LOOSE!' : 'LOOSE!', p, C.star); }
    else if (e.k === 'board') { Snd.play('board', mine ? 1 : 0.5); var b = S.props[e.b]; if (b) { b.fall = 0; puff(b, 7, '#e8d2a4'); } if (e.p === 0) M.boards = (M.boards | 0) + 1; } else if (e.k === 'phone') { Snd.play('phone', mine ? 1 : 0.5); if (mine) word('MINE!', p, C.star); }
  }
  // Pie Fight. True: heard, and nothing else is to be done about it
  var CREAM = '#fff6e2';
  function pies(S, e, p, mine) {
    if (e.k === 'board') return true; // an empty trolley, not a cutout falling over
    if (e.k === 'hop' && e.pie) { V.threw = performance.now() + 900; p.vj -= 3; Snd.play('throw', 1); return true; }
    if (e.k === 'pie') { p.vj += 4; Snd.play('pie', mine ? 1 : 0.3); if (mine) word('PIE!', p, CREAM); return true; }
    if (e.k === 'throw') { if (e.p !== me || performance.now() > (V.threw || 0)) { p.vj -= 3; Snd.play('throw', mine ? 1 : 0.4); } return true; }
    if (e.k === 'pied') { p.vj += 9; puff({ x: p.x, y: p.y + 0.8, z: p.z }, 14, CREAM); Snd.play('pied', mine ? 1 : 0.5); if (mine || S.n < 5) word('SPLAT', p, e.by === me ? C.star : CREAM); if (mine) { shake = Math.max(shake, e.p === me ? 1 : 0.5); Snd.shake(e.p === me ? [40, 30, 70] : 25); } return true; }
    if (e.k === 'clash') { p.vj += 6; puff({ x: p.x, y: p.y + 0.7, z: p.z }, 10, CREAM); Snd.play('clash', mine ? 1 : 0.45); if (mine) { word('BLOCKED', p, e.p === me ? C.star : C.paper); Snd.shake(25); } return true; }
    if (e.k === 'pinch') { var q = S.ps[e.q]; p.vj += 5; if (q) q.vj += 6; Snd.play('pinch', mine || e.q === me ? 1 : 0.4); if (mine) word('MINE NOW!', p, C.star); else if (e.q === me) word('HEY!', q); return true; }
    if (e.k === 'plop') { puff({ x: e.x, y: 0, z: e.z }, 7, CREAM); Snd.play('plop', 0.5); return true; }
    if (e.k === 'more') { puff({ x: e.x, y: 0.7, z: e.z }, 5, C.star); Snd.play('more', 0.6); return true; }
    return false;
  }
  // a friend's phone gets the pies' starting places only: it flies them itself, and works out from what is gone who was hit and by whom
  function threwIt(S, x, z) { var best = -1, d = 1.1; S.ps.forEach(function (p, i) { var g = Math.hypot(p.x - x, p.z - z); if (g < d) { d = g; best = i; } }); return best; }
  function flown(S, p) { var best = null, d = 1.6; for (var j in V.fly) { var f = V.fly[j], b = S.props[j], g = Math.hypot(f.x - p.x, f.z - p.z); if ((!b || b.x >= SQ.GONE || b.x !== f.x0) && g < d) { d = g; best = f; } } if (best) best.hit = true; return best; }
  function fly(S, dt) {
    if (mode !== 'net' || Net.host) return; V.fly = V.fly || {}; V.full = V.full || {};
    S.props.forEach(function (b, j) {
      if (b.k === 4) { if (V.full[j] === 1 && !b.down && S.ph === 'go') event({ k: 'more', x: b.x, z: b.z }); V.full[j] = b.down ? 1 : 0; return; }
      if (b.k !== 6) return; var f = V.fly[j]; if (f && (b.x !== f.x0 || b.x >= SQ.GONE)) { if (!f.hit && S.ph === 'go') event({ k: 'plop', x: f.x, z: f.z }); delete V.fly[j]; f = null; }
      if (b.x >= SQ.GONE) return; if (!f) { f = V.fly[j] = { x0: b.x, by: threwIt(S, b.x, b.z) }; b.age = b.age || 0; } b.by = f.by; if (S.ph === 'go') b.age = Math.min(SQ.PIE.far, b.age + dt); var at = SQ.pieAt(b); f.x = at.x; f.z = at.z;
    });
  }
  function pieBits(S, i, a, b) {
    var p = S.ps[i], f;
    if (b >> 1 === 3 && a >> 1 !== 3) { f = flown(S, p); p.by = f ? f.by : -1; event({ k: 'pied', p: i, by: p.by }); } else if (!(b >> 1)) p.by = -1;
    if (b & 1 && !(a & 1)) { var q = -1; S.ps.forEach(function (o, k) { if (k !== i && V.was >> 3 * k & 1 && !(SQ.slot(S, k) & 1) && Math.hypot(o.x - p.x, o.z - p.z) < 1.6) q = k; }); event(q < 0 ? { k: 'pie', p: i } : { k: 'pinch', p: i, q: q }); }
    if (a & 1 && !(b & 1)) {
      if (S.props.some(function (o) { return o.k === 6 && !o.age && o.x < SQ.GONE && Math.hypot(o.x - p.x, o.z - p.z) < 1.1; })) event({ k: 'throw', p: i }); else if ((f = flown(S, p))) event({ k: 'clash', p: i, by: f.by });
    }
  }
  function inMyCream(S) { return S.ps.filter(function (q, i) { return q.by === me && SQ.slot(S, i) > 1; }).length; }
  // ------------------------------------------------------------------ the photo
  function words(p) { if (p.text) return; var t = p.cap && W.line(p.cap), q = t ? p.cap : W.caption(p, M.seed % 97 + p.s, used); p.cap = { k: q.k, i: q.i, a: q.a, b: q.b, v: q.v }; p.text = (t || q.t).replace(/\{a\}/g, (M.seats[q.a] || {}).name || '').replace(/\{b\}/g, (M.seats[q.b] || {}).name || ''); p.fun = q.v; }
  /* A Panorama's strips. Each goes up in the film over the stage; only the last of the four stops the round and shows the picture (false = that one). */
  function click(pic) {
    var n = SQ.PANO.n, k = pic.s % n, g = pic.r * 100 + Math.floor(pic.s / n), r = pic.rows[me]; if (!V.film || V.film.g !== g) V.film = { g: g, l: [] }; V.film.l.push({ x: pic.frame.x, c: D.photo(pic, V.looks, 90, true), at: performance.now(), mine: !!(r && r.pts) });
    if (k === n - 1) { Sh.photos(M); return false; }
    Snd.play('click'); if (r && r.pts) Snd.play('join', 0.7); if (!calm) { $('flash').style.transition = 'none'; $('flash').style.opacity = 0.28; requestAnimationFrame(function () { requestAnimationFrame(function () { $('flash').style.transition = 'opacity .2s'; $('flash').style.opacity = 0; }); }); } return true;
  }
  function snapped(pic) {
    var S = M.S; pic = pic || M.pics[M.pics.length - 1]; if (!pic) return; if (pic.kind === 'pano' && click(pic)) return; var shot = D.photo(pic, V.looks, pic.wide ? 1040 : 640), box = $('pic'), snap = box.parentNode, rows = pic.sum || pic.rows; snap.classList.toggle('wide', !!pic.wide); snap.style.maxWidth = pic.kind === 'camera' && innerHeight > 520 ? Math.max(230, Math.round((innerHeight - 280) * pic.frame.w / pic.frame.h) + 24) + 'px' : '';     /* a tall picture still leaves room for its words */ pic.canvas = shot; words(pic); box.replaceChildren(shot); Snd.play('snap'); if (stick.id !== null) { stick.mx = stick.my = 0; }
    if (!calm) { $('flash').style.transition = 'none'; $('flash').style.opacity = 0.95; requestAnimationFrame(function () { requestAnimationFrame(function () { $('flash').style.transition = 'opacity .45s'; $('flash').style.opacity = 0; }); }); }
    if (S && pic.hold === me && SQ.behind(S, me)) live(S, pic); $('cap').textContent = pic.text; $('card').hidden = true; void $('card').offsetWidth; $('card').hidden = false; put($('count'), ''); snap.querySelectorAll('.pt').forEach(function (q) { q.remove(); }); $('say').hidden = true;
    var r = rows[me]; if (r) { var e = el('div', 'pt' + (r.star && r.pts ? ' star' : !r.pts ? ' zero' : ''), r.pts ? '+' + r.pts : '0'); e.append(el('small', '', W.tag(pic.at[me], r, pic))); snap.append(e); setTimeout(function () { Snd.play(r.star && r.pts ? 'star' : r.pts > 40 ? 'good' : r.pts ? 'join' : 'bad', 0.9); }, 760); }
    var key = seen; rows.map(function (r, i) { return i; }).sort(function (a, b) { return rows[a].pts - rows[b].pts; }).forEach(function (i, n) { var q = rows[i]; if (!V.chips[i]) return; var b = el('i', q.star && q.pts ? 'star' : q.pts ? '' : 'zero', q.pts ? '+' + q.pts : '0'); b.style.animationDelay = 0.9 + n * 0.09 + 's'; V.chips[i].e.append(b); setTimeout(function () { b.remove(); }, 2700); }); setTimeout(function () { if (seen === key) scores(M && M.S); }, 1500);
  }

  // ------------------------------------------------------------------ every frame
  // a phone that only follows a round hears of slices, seats and climbing by what changed in S.hold
  function changed(S) {
    var was = V.bits, i, a, b; V.was = was; V.bits = S.hold; if (was == null || was === S.hold || mode !== 'net' || Net.host || S.ph !== 'go') return;
    for (i = 0; i < S.n; i++) { a = was > 0 ? was >> 3 * i & 7 : 0; b = SQ.slot(S, i); if (a !== b && S.kind !== 'scarf') { if (S.kind === 'pie') pieBits(S, i, a, b); else if (S.kind === 'ball') { if (b & 2 && !(a & 2)) event({ k: 'boot', p: i }); } else if (S.kind === 'hats') event({ k: b > a ? 'hat' : 'knock', p: i }); else if (S.kind === 'cake') event({ k: b >> 1 > a >> 1 ? 'bank' : b & 1 && !(a & 1) ? 'slice' : b >> 1 < a >> 1 ? 'nick' : 'splat', p: i }); else if (b > a) event({ k: S.kind === 'stools' ? 'sat' : 'up', p: i, again: i === me && performance.now() < V.dodged }); } }
  }
  // the same for ducklings: who has how many behind them
  function herd(S) {
    var was = V.flock, now = S.ps.map(function (p, i) { return SQ.line(S, i).length; }); V.flock = now; if (!was || mode !== 'net' || Net.host || S.ph !== 'go') return;
    now.forEach(function (n, i) { if (n > was[i]) event({ k: 'duck', p: i, v: n }); else if (n < was[i]) event({ k: 'spill', p: i, v: was[i] - n }); });
  }
  // the same for a fan who hung about too long
  // whoever has just spotted their fan glares at them for a moment. Only drawn here, never sent
  function glare(i, fan) { if (!V.cross) V.cross = {}; var p = V.S.ps[i]; V.cross[i] = { t: performance.now() + 1100, side: fan.x < p.x ? -1 : 1 }; if (!calm) p.vj += 7; }
  // Ah-Choo!: whose nose is going, for the drawing. A friend's screen works out for itself when one goes off or gets squashed
  // the low end of the see-saw has hit the ground: a thump, some dust and a small jolt
  function bump(S, e) { var v = clamp(e.v / 6, 0.3, 1); Snd.play('plank', v); shake = Math.max(shake, 0.5 * v); puff({ x: -e.s * S.half, y: 0, z: 2.6 }, 4 + Math.round(5 * v), '#fff2cf'); }
  // the cat says something when it gets up, and a friend's phone works out for itself that the plank has hit the ground and who it threw
  function tip(S) {
    var was = V.tip, cat = S.props[1], a = S.props[0].x, end = a > 0.97 ? 1 : a < -0.97 ? -1 : 0, t = performance.now(), now = { end: end, a: a, t: t, cat: cat ? cat.down : 0, air: S.ps.map(function (p) { return p.air; }), hit: was ? was.hit : 0 };
    V.tip = now; if (!was || S.ph !== 'go') return;
    if (now.cat && !was.cat) Snd.play('meow', 0.6);
    if (mode !== 'net' || Net.host) return;
    if (end && !was.end) { now.hit = t; event({ k: 'bang', s: end, v: Math.min(6, Math.abs(a - was.a) * 1000 / Math.max(8, t - was.t)) }); }
    if (t - now.hit < 200) S.ps.forEach(function (p, i) { if (p.air && !was.air[i] && p.x * a > 0.6 * S.half) event({ k: 'fling', p: i }); });
  }
  function itch(S) {
    var was = V.nose, now = S.ps.map(function (p, i) { return SQ.slot(S, i); }), A = SQ.AH; V.nose = now;
    S.ps.forEach(function (p, i) {
      var v = now[i], old = p.tick || 0; p.tick = S.ph !== 'go' || !(v & 1) || p.down > 0 || p.flat > 0 || p.off ? 0 : v & 4 ? 3 : v & 2 ? 2 : SQ.ahh(S, i) ? clamp(1 - (S.t - A.bang) / (A.warn - A.bang), 0.05, 1) : 0;
      if (p.tick > 0 && p.tick <= 1 && !old) Snd.play('ahh', i === me ? 1 : 0.8);
    });
    if (!was || mode !== 'net' || Net.host || S.ph !== 'go') return;
    now.forEach(function (v, i) { if (!(v & 1) || was[i] & 6) return; if (v & 2) event({ k: 'choo', p: i }); else if (v & 4) event({ k: 'stifle', p: i, by: now.findIndex(function (w, j) { return !(w & 1) && w & 4 && !(was[j] & 4); }) }); });
  }
  function mob(S) {
    S.ps.forEach(function (p, i) { var c = V.cross && V.cross[i]; p.cross = c && S.ph === 'go' && c.t > performance.now() ? c.side : 0; });
    // a friend's own player runs ahead of the host here, but only the host counts how long they hung about
    var own = mode === 'net' && !Net.host && me >= 0 && Net.newest && Net.newest.S.ps[me]; if (own && S.kind === 'fans') S.ps[me].held = own.held;
    var was = V.lurk, now = S.ps.map(function (p, i) { return SQ.caught(S, i); }); V.lurk = now; if (!was || mode !== 'net' || Net.host || S.ph !== 'go') return;
    now.forEach(function (n, i) { if (n && !was[i]) event({ k: 'caught', p: i, q: SQ.idol(S, i) }); });
  }
  // Grandma's snoring, and what comes down from the ceiling
  function extras(S, dt) {
    var n; if (S.kind === 'hats') hats(S, dt); else if (S.kind === 'pie') fly(S, dt); else if (S.kind === 'ball') { n = S.props[0].down > 0; if (V.high && !n) { V.air.kick = 1; Snd.play('thud', 1); } V.high = n; } else if (S.kind === 'cake') {
      n = SQ.nap(S); V.eye = n.eye; if (S.ph === 'go') { if (n.wake && !V.woke) { Snd.play('gasp'); Snd.shake(40); } if (n.stir && !V.stir) Snd.play('stir'); V.snore = (V.snore || 0) - dt; if (n.wake || n.stir) V.snore = 0.9; else if (V.snore <= 0) { V.snore = 2.3; Snd.play('snore', 0.9); } } V.woke = n.wake; V.stir = n.stir; S.ps.forEach(function (p) { p.shock = n.wake && S.ph === 'go'; });
    } else if (S.kind === 'stools') S.props.forEach(function (b, j) { var up = SQ.above(S, j); b.due = S.ph === 'go' ? SQ.lands(j) - (S.len - S.t) : S.ph === 'show' || S.ph === 'over' ? 0 : 9; if (b.up > 0 && !up && S.ph === 'go') { puff(b, 7); Snd.play('thunk', 0.8); shake = Math.max(shake, 0.3); } b.up = up; });
  }
  // Who Was It?: a soft sound as each puff shows, the same on every phone, so it gives nothing away
  function puffSound(S) { var n = S.ph === 'go' ? S.props.filter(function (b) { return b.k === 14 && SQ.puffAge(S, b) >= 0; }).length : 0; if (n > (V.puffs | 0)) Snd.play('puff', 0.8); V.puffs = n; if (S.ph === 'show' && !V.stank) Snd.play('stink', 1); V.stank = S.ph === 'show'; }
  // Too Many Hats. A friend's screen is told where a loose hat is, but net.js only takes its kind and design again when it has moved: take them from the newest, and time the flight here
  function hats(S, dt) {
    if (mode === 'net' && !Net.host) { var n = Net.newest && Net.newest.S.props; S.props.forEach(function (b, j) { if (n && n[j]) { b.k = n[j].k; b.down = n[j].down; } if (b.k === 13) b.age = (b.age || 0) + dt; else b.age = 0; }); }
    // one that has just dropped from above gets a puff
    var seen = V.fallen || {}, now = {}; S.props.forEach(function (b) { if (b.k !== 12) return; var k = b.x + ',' + b.z; now[k] = 1; if (V.fallen && !seen[k] && S.ph === 'go') puff(b, 4, '#fff2cf'); }); V.fallen = now;
  }
  var counted = 0, liveT = 0, lineAt = -1;
  function tick(dt) {
    var S = M.S, ps = S.ps; V.star = S.star; V.props = S.props; V.hold = S.kind === 'selfie' ? S.hold : -1; if (SQ.BITS[S.kind]) { changed(S); extras(S, dt); } if (S.kind === 'ducks') herd(S); if (S.kind === 'fans') mob(S); if (S.kind === 'sneeze') itch(S); if (S.kind === 'seesaw') tip(S); if (S.kind === 'who') puffSound(S); V.phone = S.phone; V.order = SQ.told(S) ? SQ.asks(S).join('+') : ''; V.photoOn = S.ph === 'show'; ps.forEach(function (p, i) { p.holds = V.hold === i; p.clutch = S.ph === 'go' ? Math.max(0, (p.clutch || 0) - dt) : 0; p.cling = p.clutch > 0.15 && SQ.slot(S, i) > 0; spring(p, dt); }); V.give = S.ph === 'go' ? clamp(S.t * 5 - 0.6, 0, 1) : S.ph === 'show' ? 0 : 1; D.poses(V); Mv.tick(V, dt); S.props.forEach(function (b) { if (b.fall != null) b.fall = Math.min(1.5, b.fall + dt * 3.6); });
    var g = SQ.gust(S), q = g > 0 ? 1 : g < 0 ? -1 : 0; if (q !== (V.gq || 0)) { V.gq = q; if (q) Snd.play(q > 0 ? 'whoosh' : 'fan'); } g = SQ.heel(S); q = g > 0.1 ? 1 : g < -0.1 ? -1 : g ? V.hq || 0 : 0; if (q !== (V.hq || 0)) { V.hq = q; if (q) Snd.play('creak'); }
    if (S.ph === 'go' || S.ph === 'ready') {
      $('say').hidden = false; var cake = S.kind === 'cake', hush = cake || S.kind === 'mirror', strips = S.kind === 'pano' ? SQ.PANO.n : 1, mid = S.shot % strips > 0, n = S.ph === 'go' && !hush && !mid ? Math.ceil(S.t) : 9, told = SQ.told(S); if (n <= 3 && n > 0 && n !== counted) { counted = n; put($('count'), String(n)); again($('count'), 'hit'); Snd.play(n === 1 ? 'one' : 'three'); } if (n > 3) { counted = 0; put($('count'), ''); }
      if (told) { if (asked !== V.order) { asked = V.order; Snd.play('order'); Snd.shake(20); } var said = W.SAY[S.order.indexOf(V.order + '>') === 0 ? V.order : S.order]; say('Photographer', said[0], said[1]); } else if (cake && (V.woke || V.stir)) say('Grandma', V.woke ? 'WHO\'S THERE?' : 'Mmmf… who…', V.woke ? 'Don\'t move a muscle' : ''); else if (S.kind === 'camera' && S.hold === me && me >= 0) say('You have the camera', SQ.ready(S) ? 'Jump to snap!' : 'Steer it away from them!'); else if (S.kind === 'camera' && V.names[S.hold]) say(V.names[S.hold] + ' has the camera', S.t < 1.15 && S.ph === 'go' ? 'Say SQUISH!' : W.LINES.camera[S.shot % 5]); else if (S.t < 1.15 && !cake && !mid && S.ph === 'go' && S.kind !== 'orders') say('Photographer', 'Say SQUISH!'); else say('Photographer', me < 0 ? 'You\'re in the next round.' : S.shot >= S.shots - strips && S.shot ? 'Last one. Make it count!' : W.LINES[S.kind][Math.floor(S.shot / strips) % 5]);
    } else counted = 0; Snd.music(S.ph === 'over' || S.kind === 'cake' && V.woke ? '' : SQ.place(S), S.ph === 'go' && S.kind !== 'cake' && S.kind !== 'mirror' && S.t < 3.05);
    if (!$('hint').hidden) { var th = input(); if (th.mx || th.mz) moved += dt; if (moved > 0.6) { hint(false); store.set('moved', 1); } } liveT -= dt; if (liveT <= 0) { liveT = 0.12; live(S); }
  }
  function live(S, P) {
    if (me < 0 || !P && (S.ph === 'show' && S.kind !== 'fans' && S.kind !== 'mirror' && S.kind !== 'who' || S.ph === 'over')) return; var p = S.ps[me], os = S.ps.map(SQ.outline), k = S.kind, r = SQ.look(S.ps, os, me, S.frame, S.props, S.props.map(SQ.cutout)), t, cls = 'ok', sc = r.see * (0.5 + 0.5 * p.smile), by = r.by >= 100 ? 'a cutout' : r.by >= 0 ? V.names[r.by] : '';
    if (SQ.behind(S, me)) { var end = M.pics[M.pics.length - 1]; if (!P && end && end.r === M.at && end.s === S.shot) P = end; var lost = SQ.missed(P || { rows: SQ.judge(S.ps, S.frame, S.props), hold: me }), most = S.n - 1; sc = lost / most; cls = lost ? 'ok' : 'bad'; t = lost === most ? P ? 'Not one of them made it!' : 'Nobody in it. ' + (SQ.ready(S) ? 'Snap!' : 'Keep it there!') : lost + ' of ' + most + ' cut out'; }
    else if (p.off) { t = 'You fell off!'; cls = 'gone'; }
    else if (k === 'camera' && S.ph === 'ready') t = 'Stay in the picture!';
    else if (k === 'camera' && r.see < SQ.CAM.out && !(r.out < 0.5 && by)) { t = 'Chase the frame!'; cls = 'gone'; sc = 0; }
    else if (k === 'hide') { sc = 1 - r.see; if (r.see < 0.2) t = 'Hidden! Stay there'; else { t = Math.round(r.see * 100) + '% of you is showing'; cls = r.see > 0.5 ? 'bad' : 'ok'; } }
    else if (k === 'orders') { if (!SQ.told(S)) { t = 'Wait for the order'; sc = 0; } else { var ok = SQ.obeyed(S, p); sc = ok ? 1 : 0.15; cls = ok ? 'ok' : 'bad'; var L = SQ.asks(S), last = L[L.length - 1], calm = p.calm || 0;
        t = last === 'jump' ? (L.length > 1 && !SQ.does(S, p, L[0]) ? 'Get there first' : S.t < 0.55 ? 'NOW!' : 'Jump just before the flash') : last === 'freeze' ? (calm > 0 && calm + S.t < 1 ? 'Yes! Like that' : calm > 0.3 ? 'Too early! Move!' : S.t > 0.9 ? 'Keep moving!' : 'STOP!') : ok ? 'Yes! Like that' : 'Not yet!';
        if (last === 'jump' && !ok) sc = 0; if (last === 'freeze' && calm + S.t >= 1) { sc = 0.15; cls = 'bad'; } } }
    else if (k === 'cake') { var v = SQ.slot(S, me), safe = v >> 1; sc = safe / 3; if (V.woke) { t = SQ.froze(p) ? 'Not a muscle…' : 'FREEZE!'; cls = SQ.froze(p) ? 'ok' : 'bad'; } else t = v & 1 ? 'Now to a basket!' : safe > 2 ? SQ.cakeLeft(S) ? 'Basket full. Stand very still' : 'Basket full. Keep away from the others!' : !SQ.cakeLeft(S) ? 'Plate’s empty. Hop into someone to nick a slice!' : safe ? safe + (safe > 1 ? ' slices' : ' slice') + ' safe. More!' : 'Grab a slice!'; }
    else if (k === 'stools') { var free = S.props.some(function (b, j) { return !SQ.above(S, j) && !S.ps.some(function (q) { return q.sat && Math.hypot(q.x - b.x, q.z - b.z) < 0.5; }); }); sc = p.sat ? 1 : 0; cls = p.sat || p.duck ? 'ok' : 'bad'; t = p.duck ? 'Up you go!' : p.sat ? p.cd > 0.25 ? 'Seated! Get your breath back' : 'Seated! Hop to dodge them' : free ? 'Quick, sit down!' : S.props.every(function (b, j) { return !SQ.above(S, j); }) ? 'All taken. Hop in and steal one!' : 'Watch for the shadows'; }
    else if (k === 'pano') {
      var got = V.film && V.film.g === M.at * 100 + Math.floor(S.shot / SQ.PANO.n) ? V.film.l.filter(function (q) { return q.mine; }).length : 0, hit = r.see >= SQ.PANO.face, had = got - (S.ph === 'show' && hit && got ? 1 : 0); h = S.shot % SQ.PANO.n; sc = hit ? 1 : 0.35; cls = hit ? 'ok' : r.out > 0.5 ? 'gone' : 'bad';
      if (S.ph === 'show' && h === SQ.PANO.n - 1) { cls = got ? 'ok' : 'gone'; t = got === SQ.PANO.n ? 'All four of you made it!' : got ? got + (got > 1 ? ' of you in it' : ' of you in it. Run faster!') : 'You missed all of it!'; }
      else t = S.ph === 'ready' ? 'Run with the camera. Be in all four!' : hit ? (had ? had + 1 + ' of you!' : 'In it!') + (h < SQ.PANO.n - 1 ? ' Now run ahead!' : ' Hold it!') : h && !had ? 'Get in the next bit!' : r.out > 0.5 ? 'Run! It\'s over there!' : 'You\'re hidden! Move!';
    }
    else if (k === 'wedding') {
      h = SQ.team(S, me); var ld = leader(S), inn = r.see >= SQ.WED.face; sc = !inn ? 0.1 : ld === h ? 1 : 0.5; cls = !inn ? 'gone' : ld === h ? 'ok' : 'bad';
      t = S.ph === 'ready' ? 'You are a ' + (h ? 'Flower Hat' : 'Top Hat') + '. Get your lot in!' : !inn ? (r.out > 0.5 ? 'Get in the photo!' : 'You\'re hidden! Move!') : (h ? 'Flower Hats' : 'Top Hats') + (ld === h ? ' are winning. Stay in!' : ' are losing. Shove one out!');
    }
    else if (k === 'ball') { h = SQ.team(S, me); var there = SQ.home(S, p), dirty = SQ.spoilt(S) === h; var edge = SQ.front(S) === me; sc = there && !dirty ? edge ? 1 : 0.7 : there ? 0.3 : 0.1; cls = !there ? 'gone' : dirty ? 'bad' : 'ok'; t = S.ph === 'ready' ? 'You are ' + (h ? 'Stripes. The right towel is yours' : 'Dots. The left towel is yours') : !there ? 'Get back to the ' + (h ? 'right' : 'left') + ' towel!' : dirty ? 'Ball on your towel! Boot it!' : edge ? 'Nearest the line! Hold it!' : 'Clean towel. Get nearer the line!'; }
    else if (k === 'seesaw') {
      sc = r.see; if (r.out > 0.6) { t = p.x * S.props[0].x < 0 ? 'You\'re down low! Run to the high end' : 'Not high enough yet'; cls = 'gone'; }
      else if (r.see > 0.5) { t = 'Up high. Stay up there!'; cls = 'ok'; } else { t = r.see > 0.2 ? 'Only a bit of you is in' : 'Up high, but hidden. Budge along'; cls = 'bad'; }
    }
    else if (k === 'sneeze') {
      var slot = SQ.slot(S, me), R = SQ.reach(S), near = function (i) { var q = S.ps[i]; return i !== me && !q.off && Math.hypot(q.x - p.x, q.z - p.z) < R; }, go = S.ps.map(function (q, i) { return i; }).filter(function (i) { return SQ.ahh(S, i); });
      if (slot & 1) {
        var crowd = S.ps.filter(function (q, i) { return near(i); }).length; sc = slot & 4 ? 0.05 : slot & 2 ? 1 : clamp(0.15 + crowd * 0.85 / Math.min(3, S.n - 1), 0, 1); cls = slot & 4 ? 'bad' : 'ok';
        t = S.ph === 'ready' ? 'It’s you! Your nose is tickling. Tell nobody' : slot & 4 ? 'Squashed! It never came out' : slot & 2 ? 'AH-CHOO!' : go.indexOf(me) >= 0 ? 'Ahh… ahh… ' + (crowd ? crowd + ' close enough' : 'get closer!') : crowd ? crowd + ' close enough. Act normal' : 'Get close to people. Act normal';
      } else {
        var by1 = go.filter(near)[0], src = by1 != null ? by1 : go[0]; sc = slot & 2 ? 0.05 : slot & 4 ? 1 : by1 != null ? 0.15 : go.length ? 1 : 0.6; cls = slot & 2 || by1 != null ? 'bad' : 'ok';
        t = S.ph === 'ready' ? 'Somebody here is about to sneeze' : p.off ? 'You’re out of the photo!' : slot & 2 ? 'Blown over!' : slot & 4 ? 'You squashed the sneeze!' : by1 != null ? 'It’s ' + V.names[src] + '! Run, or jump on them' : go.length ? 'It’s ' + V.names[src] + '! You’re far enough away' : r.out > 0.6 && S.ph === 'go' ? 'Get in the frame!' : 'Watch their noses. Stay in the photo'; if (S.ph === 'go' && !go.length && r.out > 0.6 && !(slot & 6)) cls = 'gone';
      }
    }
    else if (k === 'fans') {
        var idol = SQ.idol(S, me), who = V.names[idol], shot = S.ph === 'show' && M.pics[M.pics.length - 1], by = shot && shot.rows ? shot.rows[me].pts >= SQ.FANS.got : SQ.got(S, me), hot = SQ.caught(S, me); sc = hot ? 0.05 : by ? 1 : clamp(0.75 - Math.hypot(p.x - S.ps[idol].x, p.z - S.ps[idol].z) * 0.14, 0.12, 0.7); cls = hot ? 'bad' : by ? 'ok' : 'gone';
        t = S.ph === 'ready' ? 'You’re a big fan of ' + who : S.ph === 'show' ? by ? 'You got your photo with ' + who + '!' : hot ? who + ' spotted you!' : 'No photo with ' + who : hot ? who + ' spotted you! No photo now' : by ? S.t < 1.6 ? 'Stay right there!' : 'Too early! ' + who + ' will spot you' : SQ.keen(S, me) ? 'Your own fan is beside you!' : S.t > 2.4 ? 'Keep your distance from ' + who : 'Now! Get beside ' + who;
      } else if (k === 'ducks') { var mine = SQ.line(S, me).length, seen = SQ.brings(S, me), best = 0; S.ps.forEach(function (q, i) { best = Math.max(best, SQ.line(S, i).length); }); sc = Math.min(1, 0.1 + seen * 0.22); cls = p.down > 0 || mine > seen + 1 ? 'bad' : mine ? 'ok' : 'gone'; t = S.ph === 'ready' ? 'Ducklings! Get to them first' : p.down > 0 ? 'They ran off! Round them up!' : !mine ? 'Go and meet a duckling' : mine > seen + 1 ? 'Some are out of the picture!' : mine + (mine > 1 ? ' ducklings. ' : ' duckling. ') + (mine === best ? 'Longest line! Stay up' : 'Longest line is ' + best); }
    else if (k === 'scarf') { var mt = SQ.mate(S, me), pal = mt === me ? 'a coat stand' : (M.seats[mt] || {}).name || 'somebody', cnt = SQ.tripped(S, me), firm = SQ.strung(S, me); sc = p.down > 0 ? 0.05 : Math.min(1, (firm ? 0.5 : 0.35) + cnt * 0.3); cls = p.down > 0 ? 'bad' : firm || cnt ? 'ok' : 'gone'; t = S.ph === 'ready' ? 'You are tied to ' + pal : p.down > 0 ? 'Tangled! Hop, hop, hop!' : cnt ? cnt + (cnt > 1 ? ' people' : ' person') + ' in your scarf. Stay up!' : firm ? 'Nice and tight. Sweep them up!' : 'Too loose. Pull away from ' + pal; }
    else if (k === 'pie') { var h = SQ.slot(S, me), won = inMyCream(S), got = won ? won + (won > 1 ? ' faces' : ' face') + ' in your cream. ' : ''; sc = Math.min(1, (h > 1 ? 0 : 0.4) + 0.3 * won); cls = h > 1 ? 'bad' : 'ok'; t = h > 1 && !(h & 1) ? 'Pie in the face!' : h & 1 ? got + 'Throw it!' : got ? got + 'More pie!' : 'Grab a pie from a trolley'; if (!(h & 1) && !got && h < 2) cls = 'gone'; }
    else if (k === 'mirror') {
      var of = SQ.cast(S), his = of[me], mates = S.ps.filter(function (q, i) { return of[i] === me && !q.off; }).map(function (q) { return q.i; });
      var snap = S.ph === 'show' && M.pics[M.pics.length - 1];
      if (snap && snap.rows && snap.rows[me]) { sc = clamp(snap.rows[me].pts / S.dbl / SQ.MIRROR.pay, 0, 1); cls = sc >= 0.5 ? 'ok' : 'bad'; t = his >= 0 ? sc >= 0.75 ? 'A perfect reflection!' : sc >= 0.5 ? 'Nearly ' + V.names[his] : sc > 0 ? 'Not much of a reflection' : V.names[his] + ' got away' : sc >= 0.5 ? 'You shook them off!' : 'They copied you'; }
      else if (his >= 0) { sc = SQ.likeness(S, me); cls = sc >= 0.75 ? 'ok' : sc > 0 ? 'bad' : 'gone'; t = S.ph === 'ready' ? 'You are the reflection. Copy ' + V.names[his] + '!' : sc >= 0.75 ? 'Spot on! Stick with ' + V.names[his] : 'Get into ' + V.names[his] + '’s outline'; }
      else { sc = mates.length ? 1 - mates.reduce(function (a, i) { return a + SQ.likeness(S, i); }, 0) / mates.length : 0; cls = sc >= 0.75 ? 'ok' : sc >= 0.35 ? 'bad' : 'gone'; var them = mates.map(function (i) { return V.names[i]; }).join(' and '); t = S.ph === 'ready' ? 'You are the real one. Shake off ' + them + '!' : sc >= 0.75 ? 'They’ve lost you. Keep it up!' : them + (mates.length > 1 ? ' are' : ' is') + ' copying you. Dodge!'; }
    }
    else if (k === 'who') {
      // this line is on your own phone only. Nothing in it may tell an innocent who it is before the flash
      var its = SQ.culprit(S), pic = S.ph === 'show' && M.pics[M.pics.length - 1];
      if (pic && pic.rows && pic.rows[me]) {
        var src = its < S.n ? pic.at[its] : (pic.props || []).filter(function (b) { return b.k === 15; })[0], held = src ? pic.at.filter(function (q, i) { return i !== its && SQ.fumed(null, q, src); }).length : 0;
        if (its === me) { sc = held / Math.max(1, S.n - 1); cls = held ? 'ok' : 'bad'; t = held ? 'You got ' + (held > 1 ? held + ' of them!' : 'one of them!') : 'Nobody was near enough'; }
        else { var hit2 = src && SQ.fumed(null, pic.at[me], src); sc = hit2 ? 0.1 : 1; cls = hit2 ? 'bad' : 'ok'; t = (hit2 ? 'Phew-ee! You were caught. ' : 'You got clear! ') + (its < S.n ? 'It was ' + V.names[its] : 'It was the dog'); }
      } else if (its === me) {
        var due = SQ.nextPuff(S), reachers = S.ps.filter(function (q) { return q !== p && SQ.fumed(S, q, p); }).length; sc = reachers / Math.max(1, S.n - 1); cls = 'ok';
        t = S.ph === 'ready' ? 'It\u2019s you. Act normal.' : due !== null && due < SQ.WHO.warn ? 'It\u2019s you. Here comes one\u2026' : 'It\u2019s you. Act normal. ' + reachers + ' in reach';
      } else {
        var friend = SQ.company(S, p); sc = friend ? 1 : 0.5; cls = r.out > 0.6 && S.ph === 'go' ? 'gone' : 'ok';
        t = S.ph === 'ready' ? 'Who keeps doing that? Watch the puffs' : cls === 'gone' ? 'Get in the photo!' : friend ? 'You have company. Is it safe company?' : 'Find somebody safe to stand by';
      }
    }
    else if (k === 'hats') { var on = SQ.slot(S, me), top = 0; S.ps.forEach(function (q, i) { top = Math.max(top, SQ.slot(S, i)); }); sc = on / Math.max(1, top); cls = !on ? 'gone' : on === top ? 'ok' : 'bad'; t = S.ph === 'ready' ? 'Grab hats. Bump into people to knock theirs off' : !on ? 'No hats! Walk over one' : on >= SQ.HATS.max ? 'No more room up there. Keep away!' : on === top ? on + (on > 1 ? ' hats' : ' hat') + ', the most. Don’t get bumped!' : on + (on > 1 ? ' hats. ' : ' hat. ') + 'Go for the tallest pile!'; }
    else if (k === 'pile') { var lv = SQ.slot(S, me), most = 0; S.ps.forEach(function (q, i) { most = Math.max(most, SQ.slot(S, i)); }); sc = lv / 3; cls = lv || p.under ? 'ok' : 'gone'; t = lv ? (lv === most ? 'Top of the pile! ' : 'Level ' + lv + '. ') + (p.under ? 'Hold them up!' : lv === most ? 'Stay up!' : 'Go higher!') : p.under ? 'Carrying. Stand still!' : 'Hop onto somebody!'; }
    else if (k === 'selfie' && S.hold === me) t = p.smile > 0.8 ? 'Your photo! Hold it!' : 'You have the phone!'; else if (k === 'selfie' && S.hold < 0) { t = 'Grab the phone!'; cls = 'gone'; }
    else if (r.out > 0.6) { t = k === 'selfie' ? V.names[S.hold] + ' has the phone' : p.z > 0 && Math.abs(p.x - S.frame.x) < S.frame.w / 2 ? 'Wrong row!' : 'Get in the frame!'; cls = 'gone'; } else if (r.see < 0.35 && by) { t = 'Hidden behind ' + by; cls = 'bad'; } else if (p.held > SQ.F.tired) { t = 'Cheeks tired! Wiggle!'; cls = 'bad'; } else if (p.smile > 0.9) t = 'Perfect. Hold it!'; else t = 'Hold still to smile';
    put($('meTxt'), t); $('me').className = cls; $('meBar').style.width = Math.round(sc * 100) + '%'; var arm = k === 'pie' && SQ.slot(S, me) & 1 ? 'THROW' : k === 'ball' && !(S.props[0].down > 0) && Math.hypot(S.props[0].x - p.x, S.props[0].z - p.z) < 1.5 ? 'BOOT' : SQ.behind(S, me) ? 'SNAP' : 'HOP'; if ($('hop').textContent !== arm) { $('hop').textContent = arm; $('hop').classList.toggle('throw', arm === 'THROW'); } $('hop').classList.toggle('wait', SQ.behind(S, me) ? !SQ.ready(S) : p.cd > 0 && !p.air || p.down > 0 || p.off > 0);
  }
  function tag(x, y, t, col) { c.font = '400 ' + Math.round(clamp(view.U * 0.2, 13, 19)) + 'px "Titan One",sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = C.ink; c.strokeText(t, x, y); c.fillStyle = col || C.paper; c.fillText(t, x, y); }
  // Which wedding family is ahead right now (-1: neither). Worked out a few times a second, so the badge doesn't flicker.
  var ahead = {};
  function leader(S) { var k = S.ph + S.shot + '|' + Math.floor(S.t * 7); if (k !== ahead.k || S !== ahead.S) ahead = { k: k, S: S, v: SQ.won(SQ.turnout(S, SQ.judge(S.ps, S.frame, S.props))) }; return ahead.v; }
  function draw(dt) {
    var U = view.U, i, play = V.kind !== 'crowd', S = play ? M && M.S : null, f = S ? S.frame : null, want = f && (V.kind === 'class' || V.kind === 'selfie') ? f.x : 0; view.x += (want - view.x) * Math.min(1, dt * 7); shake = Math.max(0, shake - dt * 4); if (S && S.kind === 'pile') { view.zoom += (Math.min(1, 3.9 / (f.h + 0.4)) - view.zoom) * Math.min(1, dt * 5); U = view.U = view.U0 * view.zoom; } else if (view.zoom !== 1) { view.zoom = 1; if (play) U = view.U = view.U0; } var sx = calm ? 0 : Math.sin(now * 61) * shake * shake * 5;
    c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); var rim = D.around(V.set); c.fillStyle = rim[0]; c.fillRect(0, 0, view.W, view.y - U * 1.4); c.fillStyle = rim[1]; c.fillRect(0, view.y - U * 1.4, view.W, view.H);
    // at sea the whole picture rolls with the ship (never for anybody who asked for less motion); a photo is always level
    if (S && S.tw === 'sea' && !calm) { c.translate(view.cx, view.y - U * 1.6); c.rotate(SQ.heel(S) * 0.04); c.scale(1.09, 1.09); c.translate(-view.cx, U * 1.6 - view.y); }
    var o = { x: view.x + sx / U, y: view.y, U: U, W: view.cx * 2, all: view.W, pr: view.dpr, H: view.H, t: now, soft: view.zoom < 0.999, me: me }, vv = Object.assign({}, V, play ? {} : { kind: V.set, tw: '' }), m = D.scene(c, vv, o);
    fx = fx.filter(function (q) { q.a += dt; if (q.a > q.life) return false; if (q.k === 'p') { q.x += q.vx * dt; q.z += q.vz * dt; q.y = Math.max(0.03, q.y + q.vy * dt); q.vy -= 5 * dt; } else q.y += dt * 1.1; var s = SQ.project(q.x, q.y + (V.kind === 'seesaw' && V.props && V.props[0] ? SQ.height(V, q.x) : 0), q.z), k = 1 - q.a / q.life; c.save(); c.translate(m.X(s.x), m.Y(s.y)); if (q.k === 'p') { c.globalAlpha = k * 0.8; c.fillStyle = q.c; D.ell(c, 0, 0, q.r * U * (1.4 - k * 0.4), q.r * U * (1.4 - k * 0.4)); c.fill(); } else { c.rotate(q.r); var g = Math.min(1, q.a * 9) * (0.9 + 0.1 * k); c.scale(g, g); c.globalAlpha = Math.min(1, k * 3); c.font = '400 ' + Math.round(U * 0.36 * (q.small || 1)) + 'px "Titan One",sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = U * 0.12 * (q.small || 1); c.strokeStyle = C.ink; c.strokeText(q.t, 0, 0); c.fillStyle = q.c; c.fillText(q.t, 0, 0); } c.restore(); return true; });
    if (!play) { if (page === 'lobby') V.ps.forEach(function (p, i) { var q = SQ.project(p.x, p.y + (p.flat > 0 ? 0.75 : 1.62), p.z); tag(m.X(q.x), m.Y(q.y), V.names[i], i === V.names.length ? C.star : C.paper); }); return; }
    if (S && S.ph !== 'show' && S.ph !== 'over') {
      if (S.star && S.kind === 'class') { var q = SQ.project(S.star.x, 0, S.star.z), x = m.X(q.x), y = m.Y(q.y + 2.05 * q.s) + Math.sin(now * 3) * U * 0.05; c.strokeStyle = C.star; c.lineWidth = 3; c.setLineDash([3, 7]); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y + U * 0.2); c.lineTo(x, m.Y(q.y)); c.globalAlpha = 0.75; c.stroke(); c.setLineDash([]); c.globalAlpha = 1; D.star(c, x, y, U * (0.3 + 0.03 * Math.sin(now * 6)), Math.sin(now * 2) * 0.2); c.fillStyle = C.star; c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = C.ink; c.fill(); c.stroke(); c.fillStyle = C.ink; c.font = '400 ' + Math.round(U * 0.2) + 'px "Titan One",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('x2', x, y + 1); c.textBaseline = 'alphabetic'; }
      if (S.kind === 'sneeze') { // pollen round your own nose if it's you, and how far a sneeze will reach once it's on its way
        S.ps.forEach(function (p, i) {
          if (p.off || !SQ.itchy(S, i) || SQ.slot(S, i) & 6) return; var h = SQ.project(p.x, p.y + 1.05, p.z), k = p.tick > 0 && p.tick <= 1 ? p.tick : 0, n, a;
          if (i === me && !k) for (n = 0; n < 6; n++) { a = n * 1.047 + (calm ? 0 : now * 2.4); c.fillStyle = n % 2 ? C.star : '#fff3b0'; c.strokeStyle = C.ink; c.lineWidth = 1.5; c.beginPath(); c.arc(m.X(h.x) + Math.cos(a) * U * 0.62 * h.s, m.Y(h.y) + Math.sin(a) * U * 0.2 * h.s, U * 0.055 * h.s, 0, 7); c.fill(); c.stroke(); }
          if (!k) return; var R = SQ.reach(S), q; c.save(); c.beginPath(); for (n = 0; n <= 40; n++) { q = SQ.project(p.x + Math.cos(n * 0.15708) * R, 0, p.z + Math.sin(n * 0.15708) * R); c[n ? 'lineTo' : 'moveTo'](m.X(q.x), m.Y(q.y)); }
          c.globalAlpha = 0.16 + k * 0.2; c.fillStyle = '#ff6b57'; c.fill(); c.globalAlpha = 1; c.setLineDash([12, 9]); if (!calm) c.lineDashOffset = -now * 40; [[C.ink, 6], ['#ff6b57', 3]].forEach(function (z) { c.strokeStyle = z[0]; c.lineWidth = z[1]; c.stroke(); }); c.restore();
          tag(m.X(h.x) + U * 0.75 * h.s, m.Y(h.y) - U * (0.25 + k * 0.15) * h.s, k < 0.5 ? 'ahh…' : 'AHH…', C.paper);
        });
        (V.choo || []).forEach(function (q) { var k = (performance.now() - q.at) / 420, p = S.ps[q.p]; if (k >= 1 || !p) return; var h = SQ.project(p.x, p.y + 0.95, p.z); D.spray(c, m.X(h.x), m.Y(h.y), U * SQ.reach(S) * h.s, calm ? 0.6 : k); });
      }
      if (S.kind === 'fans') { // a big heart over your idol, only on your own screen: it runs out while you hang about. Little ones over anybody whose fan is close
        S.ps.forEach(function (p, i) { if (p.off || !SQ.keen(S, i)) return; var h = SQ.project(p.x, p.y + (p.flat > 0 ? 0.5 : 1.25), p.z); for (var n = 0; n < 3; n++) { var a = calm ? 0.35 + n * 0.2 : (now * 0.9 + n / 3 + i * 0.17) % 1; c.globalAlpha = Math.min(1, (1 - a) * 2.2); D.heart(c, m.X(h.x) + (n - 1) * U * 0.34 * h.s + Math.sin(a * 5 + n) * U * 0.05, m.Y(h.y) - a * U * 0.55, U * 0.075); } c.globalAlpha = 1; });
        if (me >= 0) { var idol = S.ps[SQ.idol(S, me)], up = SQ.project(idol.x, idol.y + (idol.flat > 0 ? 1.05 : 1.95), idol.z), hot = SQ.caught(S, me), by = SQ.got(S, me), hx = clamp(m.X(up.x), 24, view.W - 24), hy = m.Y(up.y) + (calm ? 0 : Math.sin(now * 5) * U * 0.04); if (!idol.off) D.heart(c, hx, hy, U * (0.24 + (by && !calm ? 0.05 * Math.abs(Math.sin(now * 9)) : 0)), 1 - S.ps[me].held / SQ.FANS.nosy, hot); }
      }
      if (S.kind === 'pie' && me >= 0 && SQ.slot(S, me) & 1 && !(S.ps[me].arm > 0) && !S.ps[me].off) { // who your pie would go for
        var aim = SQ.target(S, S.ps[me]).q; if (aim) { var ta = SQ.project(aim.x, aim.y + (aim.flat > 0 ? 0.35 : 0.8), aim.z), R = U * 0.52 * ta.s; c.save(); c.translate(m.X(ta.x), m.Y(ta.y)); if (!calm) c.rotate(now * 1.6); c.lineCap = 'round'; [[C.ink, 7], [C.star, 3.5]].forEach(function (z) { c.strokeStyle = z[0]; c.lineWidth = z[1]; for (var w = 0; w < 4; w++) { c.beginPath(); c.arc(0, 0, R, w * Math.PI / 2 + 0.3, w * Math.PI / 2 + 1.27); c.stroke(); } }); c.restore(); }
      }
      var of = S.kind === 'mirror' && me >= 0 ? SQ.cast(S) : null;
      if (of) { // with an odd number two people can be copying you: side by side one name goes above the other
        var tags = []; S.ps.forEach(function (p, i) { if (p.off || i !== of[me] && of[i] !== me) return; var a = SQ.project(p.x, p.y + 1.62, p.z); tags.push([m.X(a.x), m.Y(a.y), i === of[me] ? 'COPY ' + V.names[i] : V.names[i] + ' copies you']); });
        if (tags.length > 1) { tags.sort(function (a, b) { return b[1] - a[1]; }); var near = clamp((190 - Math.abs(tags[0][0] - tags[1][0])) / 50, 0, 1); tags[1][1] -= near * Math.max(0, 24 - (tags[0][1] - tags[1][1])); }
        tags.forEach(function (z) { tag(z[0], z[1], z[2], C.star); });
      }
      if (mode === 'net' && !(S.tw === 'dark' && S.ph === 'go')) S.ps.forEach(function (p, i) { if (of && (i === of[me] || of[i] === me)) return; if (i === me || p.off || SQ.behind(S, i) || M.seats[i].bot) return; var a = SQ.project(p.x, p.y + (p.flat > 0 ? 0.78 : 1.62), p.z); tag(m.X(a.x), m.Y(a.y), V.names[i]); });
      if (me >= 0) { var p = S.ps[me], a = SQ.project(p.x, p.y + (p.flat > 0 ? 0.8 : 1.62), p.z), ax = m.X(a.x), ay = m.Y(a.y) + Math.sin(now * 7) * 3, L = 26, off = ax < L || ax > view.W - L; if (!p.off && !SQ.behind(S, me)) { ax = clamp(ax, L, view.W - L); c.save(); c.translate(ax, ay); if (off) c.rotate(ax < view.W / 2 ? Math.PI / 2 : -Math.PI / 2); c.beginPath(); c.moveTo(-11, -13); c.lineTo(11, -13); c.lineTo(0, 5); c.closePath(); c.fillStyle = '#fff'; c.strokeStyle = C.ink; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); c.fill(); c.restore(); } }
    }
    // the viewfinder
    if (f && S.ph !== 'over') {
      var x0 = m.X(f.x - f.w / 2), x1 = m.X(f.x + f.w / 2), y0 = m.Y(f.y + f.h / 2), y1 = m.Y(f.y - f.h / 2), late = S.kind === 'pano' && (S.shot % SQ.PANO.n || S.ph === 'show') ? 1 : S.ph !== 'go' ? 0 : S.kind === 'cake' ? (V.woke ? 1 : 0) : S.kind === 'mirror' ? 0 : clamp((3.2 - S.t) / 2, 0, 1), b = Math.min(26, (x1 - x0) * 0.2); c.fillStyle = 'rgba(43,33,64,' + (S.kind === 'pano' ? 0.14 + 0.12 * late : 0.26 + 0.3 * late) + ')'; c.beginPath(); c.rect(0, 0, view.W, view.H); c.rect(x0, y1, x1 - x0, y0 - y1); c.fill('evenodd');
      c.lineCap = c.lineJoin = 'round'; for (i = 0; i < 2; i++) { c.lineWidth = i ? 5 : 10; c.strokeStyle = i ? '#fff' : C.ink; c.beginPath(); [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]].forEach(function (k) { c.moveTo(k[0] + k[2] * b, k[1]); c.lineTo(k[0], k[1]); c.lineTo(k[0], k[1] + k[3] * b); }); c.stroke(); }
    if (S.kind === 'pano') film(c, S, m, f, x0, x1, y0, y1);
    if (S.kind === 'camera' && S.ph !== 'show') shooter(S, m, f, dt);
    if (S.kind === 'wedding') { var cr = Math.max(13, (m.X(1) - m.X(0)) * 0.27); SQDraw.crest(c, (x0 + x1) / 2, y0 - cr * 0.95, cr, leader(S)); } }
  }
  // Bad Photographer: whoever has the camera, with their back to us in front of the stage, under the picture they are taking. Their name is on their back
  function shooter(S, m, f, dt) {
    if (!S.ps[S.hold]) return; var U = view.U; if (V.lagOf !== S.shot) { V.lagOf = S.shot; V.lag = f.x; } V.lag += (f.x - V.lag) * Math.min(1, dt * 8); var x = clamp(m.X(f.x), U * 0.6, view.W - U * 0.6), y = view.y + U * 2.25;
    D.snapper(c, V, S.hold, x, y, U, calm ? 0 : clamp((f.x - V.lag) * 1.6, -1, 1), now); tag(x, Math.min(y - U * 1.05, view.H - 46), S.hold === me ? 'YOU' : V.names[S.hold], C.star);
  }
  // The Panorama: the strips taken so far, over the stage in the order they will hang, and arrows on the side the camera is off to.
  // where the bubble at the top ends. Asked for twice a second, because asking makes the page lay itself out
  var sayAt = -1, sayEnd = 0; function underSay() { var t = performance.now(), s; if (t - sayAt > 500 || sayAt < 0) { s = $('say'); sayAt = t; sayEnd = s.offsetHeight ? $('tops').offsetTop + s.offsetTop + s.offsetHeight : 0; } return sayEnd; }
  function film(c, S, m, f, x0, x1, y0, y1) {
    var P = SQ.PANO.n, k = S.shot % P, U = m.X(1) - m.X(0), F = V.film && V.film.g === M.at * 100 + Math.floor(S.shot / P) ? V.film.l : [], w = f.w, e = S.half + 0.2 - w / 2, sh = Math.min(clamp(U * 0.3, 30, 58) * f.h / w, Math.max(50, y0 - 30 - underSay())), sw = sh * w / f.h, gap = 4, mid = m.X(0), top = y0 - 22 - sh, first = F[0] ? F[0].x : (S.to || f).x, dir = first < 0 ? 1 : -1, now = performance.now();
    for (var i = 0; i < P; i++) {
      var x = mid + (i - P / 2) * (sw + gap) + gap / 2, got = F.filter(function (q) { return Math.round((q.x + e) / w) === i; })[0], next = dir > 0 ? i === F.length : i === P - 1 - F.length; c.save(); D.rr(c, x, top, sw, sh, 6); c.fillStyle = 'rgba(43,33,64,.35)'; c.fill();
      if (got) { c.save(); c.clip(); c.drawImage(got.c, x, top, sw, sh); var a = clamp(1 - (now - got.at) / 260, 0, 1); if (a > 0) { c.fillStyle = 'rgba(255,253,242,' + a * 0.8 + ')'; c.fillRect(x, top, sw, sh); } c.restore(); }
      D.rr(c, x, top, sw, sh, 6); c.lineWidth = got && got.mine || next ? 4 : 2.5; c.strokeStyle = got && got.mine ? '#ffd23f' : next ? '#fff' : 'rgba(255,255,255,.45)'; c.stroke(); c.restore();
    }
    if (S.ph === 'over' || k === P - 1) return; var ex = dir > 0 ? x1 : x0, cy = (y0 + y1) / 2, b = clamp(U * 0.13, 11, 24);
    for (i = 0; i < 3; i++) { var ph = calm ? 1 : 0.35 + 0.65 * Math.max(0, Math.sin(now / 130 - i * 1.1)), px = ex + dir * (b * 0.9 + i * b * 1.15); for (var j = 0; j < 2; j++) { c.beginPath(); c.moveTo(px, cy - b); c.lineTo(px + dir * b * 0.8, cy); c.lineTo(px, cy + b); c.lineWidth = j ? b * 0.36 : b * 0.7; c.globalAlpha = ph; c.strokeStyle = j ? '#ffd23f' : '#2b2140'; c.stroke(); } } c.globalAlpha = 1;
  }
  /* On the see-saw a person's own y counts from the plank. For drawing, everybody is lifted onto it; what comes back puts them down again. */
  function lift(S) {
    var ys = S.ps.map(function (p) { var y = p.y; if (!p.off) p.y += SQ.height(S, p.x); return y; });
    return function () { S.ps.forEach(function (p, i) { p.y = ys[i]; }); };
  }
  function frame(t) {
    requestAnimationFrame(frame); var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; now += dt; hopT = Math.max(0, hopT - dt);
    if (mode === 'solo' && M && page !== 'pause') { if (M.ph === 'intro' && !tapped) acc = 0; else acc = Math.min(0.1, acc + dt); while (acc >= SQ.DT) { acc -= SQ.DT; Sh.step(M, [input()], tapped); if (M.ph === 'play' && M.S.ev.length) { if (V.S !== M.S) turnTo(); M.S.ev.slice().forEach(event); } if (M.ph !== 'play') { acc = 0; break; } } }
    if (mode === 'net') Net.frame(dt, input);
    if (mode === 'net' && !Net.host && M && M.S && M.S.kind === 'camera') SQ.sight(M.S, me);   // my own hand on the camera, before the host has heard of it
    if (M && !over && page !== 'pause') turnTo(); if (!V) return; var up = V.kind === 'seesaw' && M && M.S && V.S === M.S ? lift(M.S) : null;
    try {
    if (V.kind === 'crowd') fidget(dt); else if (M && M.S && V.S === M.S) tick(dt);
    if (page === 'end') Al.draw(M, now, calm); if (page === 'intro' && mode === 'net') put($('ready'), tapped ? 'Waiting… ' + Math.ceil(M.t) : 'Ready ' + Math.ceil(M.t)); draw(dt);
    } finally { if (up) up(); }
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { letGo(); if (mode === 'solo' && playing()) pause(); } });

  // ------------------------------------------------------------------ what net.js needs to know
  Net.start({ get M() { return M; }, get me() { return me; }, get name() { return myName(); }, get look() { return look; }, people: people, event: event, words: words,
    // hearts: mine as text for my node, and somebody else's as it comes in
    get fav() { return M && M.favs && mode === 'net' ? M.id % 1e6 + ':' + (M.favs[Net.uid] || '') : ''; },
    voted: function (u, t) { var a = String(t || '').split(':'); if (!M || +a[0] !== M.id % 1e6 || a.length !== 2) return; var f = M.favs = M.favs || {}, k = /^\d\.\d$/.test(a[1]) ? a[1] : ''; if ((f[u] || '') === k) return; if (k) f[u] = k; else delete f[u]; if (page === 'end') { Snd.play('join', 0.6); liked(''); } }, swap: function (still) { swap(); Snd.quiet = !!still; }, freeLook: freeLook,
    follow: function (m) { if (!m) { if (page !== 'end' && (M || page !== 'lobby')) lobby(); return; } if (page === 'end' && M && M.id === m.id || over && !M && m.ph === 'end') return; if (!M || M.id !== m.id) { if (m.ph === 'end') return; begin(m); } else { var was = me; M = m; me = M.seats.findIndex(function (s) { return s.uid === Net.uid; }); if (V && V.S) { V.names = M.seats.map(function (s) { return s.name; }); if (M.S) { V.S = M.S; if (me !== was) seated(); } } } } });
  Net.set.r = 5; if (!ONLINE) alone(); size(); menu(); if (/^sq-[a-z]{3,8}-\d{3}$/.test(HASH)) { if (!ONLINE) { msg('Playing with friends isn\'t open yet. Bots are.'); try { history.replaceState(null, '', location.pathname); } catch (e) {} } else if (GUEST) guestMenu(); else { $('goFriends').textContent = 'Join ' + HASH.slice(3).replace('-', ' '); $('goFriends').onclick = function () { enter(HASH.slice(3)); }; } go('menu'); }
  requestAnimationFrame(frame);
  window.__sq = { get M() { return M; }, get S() { return M && M.S; }, get V() { return V; }, get me() { return me; }, get page() { return page; }, get mode() { return mode; }, view: view, input: input, stick: stick, hop: hopNow, net: Net, sound: Snd, begin: function (o) { mode = 'solo'; job = null; begin(Sh.make(o)); }, cast: cast };
})();
