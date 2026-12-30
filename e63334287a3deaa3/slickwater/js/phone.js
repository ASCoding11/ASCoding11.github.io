/*
 * The phone (RP.Phone). T, up on the d-pad or its button by the map brings it up from the corner; the city goes on behind it and you can
 * still walk and drive. Its home screen is our dial: the apps stand round it and turn to the lamp at the top. (Under a finger they stand in rows, with their names.)
 *
 *   RP.Phone.up · open(app) · close() · toggle()        apps: mail people jobs map camera news bank gear (and radio, once RP.Radio is there)
 *   RP.Phone.text('nell', 'Your bill is on the counter.', { p: { n: 3 }, quiet, who: 'mara' })    a message comes in (who: only on that one's phone)
 *   RP.Phone.news('Gull found', 'It was in the ceiling.', { p: {} })                               a story in the paper
 *   RP.Phone.contact('nell', { name: 'Nell', role: 'The diner', when: fn, acts: [{ t: 'Order', sub: fn or text, no: fn (why not), fn: fn }] })
 *        Somebody with a scene called 'calls/<id>' (js/talk.js) can be rung as well.
 *   Give all of these plain English: they are kept as they are and put into the language of the moment when they are shown.
 *
 * Save: RP.save.phone = { msgs: [{ f, t, p, h, d, n: unread, w }], news: [{ t, b, p, d, n }], bank: [{ n, y, d }] }. Pictures stay in this browser only
 * (IndexedDB 'slickwater', store 'pics'), 60 at most. A page is a list of rows, { t, s, r, dot, img, sel, fn, adj }, so keys, wheel, pad and fingers
 * all work the same way in every app.
 */
(function () {
  'use strict';
  var G = RP.G, M = RP.M, $ = function (id) { return document.getElementById(id); }, t = function (s, p) { return RP.t(s, p); };
  var P = RP.Phone = { up: false, who: {}, page: null, all: {} }, S, el, scr, pageEl, stack = [], sel = 0, rows = [], rot = 0, home = 0, dirty = true;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function part() { return (S = RP.part('phone', { msgs: [], news: [], bank: [] })); }
  function me() { return G.player && G.player.who || 'jonah'; }
  function es() { return !!(window.BackRoomLang && BackRoomLang.get && BackRoomLang.get() === 'es'); }
  function clock(h) { h = (h % 24 + 24) % 24; var m = Math.floor(h % 1 * 60), k = Math.floor(h), mm = (m < 10 ? '0' : '') + m; return es() ? k + ':' + mm : (k % 12 || 12) + ':' + mm + (k < 12 ? ' AM' : ' PM'); }
  function money(n) { return (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US'); }
  function name(id) { var c = P.who[id]; return c ? t(c.name) : t(RP.Talk && RP.Talk.NAMES[id] || id); }
  function when(o) { var d = RP.Clock.day - (o.d || 0); return d <= 0 ? o.h == null ? t('Today') : clock(o.h) : d === 1 ? t('Yesterday') : t('{n} days ago', { n: d }); }

  // ------------------------------------------------------------------ what comes in
  P.text = function (from, text, o) {
    o = o || {}; part(); S.msgs.push({ f: from, t: text, p: o.p, h: Math.round(RP.Clock.h * 60) / 60, d: RP.Clock.day, n: 1, w: o.who }); if (S.msgs.length > 90) S.msgs.splice(0, S.msgs.length - 90); RP.writeSave();
    if (!o.quiet) ping('mail', name(from), t(text, o.p), 'mail'); dirty = true;
  };
  P.news = function (title, body, o) {
    o = o || {}; part(); S.news.unshift({ t: title, b: body || '', p: o.p, d: RP.Clock.day, n: 1 }); if (S.news.length > 24) S.news.length = 24; RP.writeSave(); if (!o.quiet) ping('news', t('News'), t(title, o.p), 'news'); dirty = true;
  };
  P.contact = function (id, o) { P.who[id] = Object.assign(P.who[id] || {}, o); dirty = true; };
  function mine(m) { return !m.w || m.w === me(); }
  P.unread = function (app) { part(); return (app !== 'news' ? S.msgs.filter(function (m) { return m.n && mine(m); }).length : 0) + (app !== 'mail' ? S.news.filter(function (m) { return m.n; }).length : 0); };
  // the note beside the picture: who, the first words, and how to look
  var pingT = 0, pingTo = null;
  function ping(icon, who, text, app) {
    var e = $('ping'); if (!e || P.up) { if (P.up) RP.Audio.ui('tick'); return; } pingTo = app; pingT = 7; e.innerHTML = '<i>' + RP.Icons.svg(icon) + '</i><b>' + esc(who) + '</b><span>' + esc(text) + '</span>' + (RP.touch ? '' : RP.HUD.keyCap('phone')); e.classList.add('on'); RP.Audio.ui('message');
  }

  // ------------------------------------------------------------------ the people you can ring
  // why not now: a line for the row, or ''
  function busy() { if (RP.Run.cur) return 'Not in the middle of a job'; if (RP.Alert.level > 0 || RP.Police && RP.Police.level > 0) return 'Lose them first'; var p = G.player; return p.vehicle && p.vehicle.ty.water ? 'Get to dry land first' : ''; }
  function goal() { var K = RP.Marks, o = K.all[K.route]; return o && K.where(o); }
  function fare() { var g = goal(), p = G.player; return g ? 6 + Math.round(Math.hypot(g.x - p.pos.x, g.z - p.pos.z) * 1.3 / 1000 * 4) : 0; }
  function curb(x, z, out) { var s = RP.Roads.snap(x, z), o = {}; if (!s) return { x: x, z: z, yaw: 0 }; if (s.e) RP.Roads.at(s.e, s.s, s.e.wr + (out || 1.6), o); else o = s; return { x: o.x, y: o.y, z: o.z, yaw: o.yaw == null ? s.yaw : o.yaw }; }
  function cab() {
    var g = goal(), n = fare(), p = G.player, km = Math.hypot(g.x - p.pos.x, g.z - p.pos.z) / 1000, to = curb(g.x, g.z); if (!RP.Cash.pay(n, 'Cab')) { P.note = 'Not enough money'; dirty = true; return; }
    P.close(); RP.Game.go(to, { then: function () { var C = RP.Clock, h = C.h + km / 15; if (h >= 24) { h -= 24; C.day++; } C.set(h); } });
  }
  var sent = null;   // the car Odell sent last
  function sendCar() {
    var p = G.player, s = RP.Roads.snap(p.pos.x + Math.sin(RP.Cam.yaw) * 22, p.pos.z + Math.cos(RP.Cam.yaw) * 22), V = RP.Vehicles; if (!s) { P.note = 'No street near enough'; dirty = true; return; }
    if (!RP.Cash.pay(40, 'Odell')) { P.note = 'Not enough money'; dirty = true; return; }
    if (sent && V.list.indexOf(sent) >= 0 && sent !== p.vehicle && Math.hypot(sent.pos.x - p.pos.x, sent.pos.z - p.pos.z) > 60) V.remove(sent);
    sent = V.spawn('sedan' in V.TYPES ? 'sedan' : Object.keys(V.TYPES).filter(function (k) { return !V.TYPES[k].water; })[0], s.x, s.z, s.yaw, null, s.y); if (!sent) return; sent.keep = true;
    var car = sent; RP.Marks.add({ id: 'sent', at: function () { return car.pos; }, x: s.x, z: s.z, icon: 'car', name: 'The car Odell sent', edge: true, goal: true }); P.close(); P.text('odell', 'It is on {s}. It has four wheels. I counted.', { p: { s: RP.Roads.name(s.x, s.z) || '…' } });
  }
  RP.on('enter', function (v) { if (v === sent) { RP.Marks.del('sent'); v.keep = false; } });
  P.contact('cab', { name: 'A cab', role: 'Takes you to your mark', icon: 'cab', acts: [{ t: 'Cab to your mark', sub: function () { return goal() ? money(fare()) + ' · ' + RP.HUD.dist(Math.hypot(goal().x - G.player.pos.x, goal().z - G.player.pos.z)) : t('Put a mark on the map first'); }, no: function () { return busy() || (goal() ? '' : 'Put a mark on the map first'); }, fn: cab }] });
  P.contact('odell', { name: 'Odell', role: 'The garage', icon: 'garage', acts: [{ t: 'Send me a car', sub: function () { return money(40); }, no: function () { return busy() || (RP.G.player.vehicle ? 'You are sitting in one' : ''); }, fn: sendCar }] });
  function scene(id) { return RP.Talk && RP.Talk.S && RP.Talk.S['calls/' + id]; }

  // ------------------------------------------------------------------ the news of the city, one a day, when nothing better has happened
  var CITY = [
    ['Pigeon rides the 7 train for a fourth day', 'Witnesses say it gets off at Grand Central, waits, and goes back. It has not paid.'],
    ['Scaffolding on 23rd Street turns forty', 'Nobody remembers what is behind it. The neighbours baked a cake.'],
    ['Corwin Hale opens a door', 'The owner of Hale Meridian held one for a photographer on 57th Street. It was his own door.'],
    ['Man finds parking space', 'He has decided to live there. Friends bring him soup.'],
    ['Bastion wins a prize for safety', 'The prize was in a locked case. It has since gone missing.'],
    ['Ferry on time', 'The captain has apologised and promises it will not happen again.'],
    ['Museum counts its spoons', 'There is one too many. An inquiry begins on Monday.'],
    ['Dog elected to building board', 'It won by nine votes and has already bitten the treasurer.']
  ];
  function paper() { var i = RP.Clock.day % CITY.length; return { t: CITY[i][0], b: CITY[i][1], d: RP.Clock.day }; }
  RP.on('heat', function (n, was) { if (n >= 3 && was < 3) P.hot = n; });
  RP.on('street', function () { if (!P.hot || RP.Police && RP.Police.level) return; P.hot = 0; if (Math.random() < 0.6) P.news('Chase ends, badly for a fruit stand', 'City Patrol lost a car {s} yesterday and would like it back, or at least the driver.', { p: { s: RP.Gps && RP.Gps.district ? t('near {s}', { s: t(RP.Gps.district) }) : '' }, quiet: true }); });
  RP.on('cash', function (n, why) { part(); S.bank.unshift({ n: n, y: why || '', d: RP.Clock.day, h: RP.Clock.h }); if (S.bank.length > 30) S.bank.length = 30; dirty = true; });
  var WHY = { cab: 'Cab', tip: 'A tip', milk: 'Milk', hospital: 'Hospital', job: 'A job', paint: 'Paint' };
  // what was on it already the morning of the funeral: read, a day or more old. The bank's lines come to nothing, which is what is left
  function before() {
    var d = RP.Clock.day; [['odell', 'Thursday, two o’clock. Wear a tie. A real one.', 3, 'jonah'], ['odell', 'Your dad’s car is in the pound. He’d left it on a hydrant. He’d want you to know it was a good hydrant.', 2, 'jonah'], ['nell', 'I’m making sandwiches. Say you’re coming, or I’ll make too few on purpose.', 1, 'jonah'],
      ['odell', 'Your brother says he’s coming. I’m not saying anything else. I’m telling you who’ll be in the room.', 2, 'mara'], ['nell', 'You’ll eat something. That wasn’t a question.', 1, 'mara']].forEach(function (m) { S.msgs.push({ f: m[0], t: m[1], d: d - m[2], h: 12, n: 0, w: m[3] }); });
    if (!RP.Cash.n) S.bank = [['A black tie', -25, 1], ['Coffee, five times', -20, 2], ['Sold: one watch', 45, 3]].map(function (b) { return { y: b[0], n: b[1], d: d - b[2], h: 12 }; });
  }
  // a new game has a new phone
  RP.on('mission', function (id, st) { dirty = true; if (st === 'start' && id === RP.missions.order[0] && RP.Run.cur && !RP.Run.cur.from && !Object.keys((RP.save.story || {}).done || {}).length) { RP.save.phone = null; part(); before(); } });

  // ------------------------------------------------------------------ pictures, kept in this browser
  var DB = null, pics = [], urls = {};
  function db() {
    return DB || (DB = new Promise(function (ok, no) { var q = indexedDB.open('slickwater', 1); q.onupgradeneeded = function () { q.result.createObjectStore('pics', { keyPath: 'id' }); }; q.onsuccess = function () { ok(q.result); }; q.onerror = no; }));
  }
  function store(how, fn) { return db().then(function (d) { return new Promise(function (ok, no) { var x = d.transaction('pics', how), r = fn(x.objectStore('pics')); x.oncomplete = function () { ok(r && r.result); }; x.onerror = x.onabort = no; }); }); }
  function loadPics() { return store('readonly', function (o) { return o.getAll(); }).then(function (L) { var had = {}; (L || []).forEach(function (q) { had[q.id] = 1; }); pics = (L || []).concat(pics.filter(function (q) { return !had[q.id]; })).sort(function (a, b) { return b.id - a.id; }); dirty = true; }, function () {}); }
  function url(q) { return urls[q.id] || (urls[q.id] = URL.createObjectURL(q.blob)); }
  function drop(q) { pics.splice(pics.indexOf(q), 1); if (urls[q.id]) { URL.revokeObjectURL(urls[q.id]); delete urls[q.id]; } store('readwrite', function (o) { o.delete(q.id); }).catch(function () {}); dirty = true; }
  P.pics = function () { return pics; };

  // ------------------------------------------------------------------ the camera: the whole picture is its finder
  var cam = P.cam = { on: false, zoom: 1, self: false, want: false, fp: false, n: 0 };
  function shoot(on, self) {
    if (on === cam.on) return; cam.on = on; cam.zoom = 1; document.body.classList.toggle('shooting', on); $('finder').hidden = !on;
    if (on) { cam.fp = RP.Cam.fp; cam.self = !!self; RP.Cam.fp = !cam.self; finder(); } else { RP.Cam.fp = cam.fp; RP.In.lookK = 1; }
  }
  function flip() { cam.self = !cam.self; cam.zoom = 1; RP.Cam.fp = !cam.self; finder(); }
  function finder() {
    var c = function (k) { return '<kbd>' + esc(k) + '</kbd>'; }, pad = RP.In.lastDevice === 'pad', L = pad ? [['A', 'Take it'], ['↑ ↓', 'Zoom'], ['← →', 'Turn round'], ['B', 'Back']] : [[t('Click'), 'Take it'], [t('Wheel'), 'Zoom'], ['←', 'Turn round'], [t('Right click'), 'Back']];
    $('fWhere').textContent = RP.Gps && RP.Gps.street ? RP.Gps.nice(RP.Gps.street) + (RP.Gps.district ? ', ' + t(RP.Gps.district) : '') : ''; $('fZoom').textContent = (Math.round(cam.zoom * 10) / 10).toFixed(1) + '×'; $('fRing').style.transform = 'rotate(' + -(cam.zoom - 1) * 60 + 'deg)';
    $('fHelp').innerHTML = RP.touch && !pad ? '' : L.map(function (q) { return c(q[0]) + '<span>' + esc(t(q[1])) + '</span>'; }).join('');
  }
  function zoom(d) { cam.zoom = M.clamp(Math.round((cam.zoom + d * (cam.zoom < 2 ? 0.2 : 0.5)) * 10) / 10, 1, cam.self ? 1.6 : 6); finder(); RP.Audio.ui('tick'); }
  var _h = new THREE.Vector3(), _d = new THREE.Vector3();
  function aim() {   // after RP.Cam has placed the camera for this picture
    var c = RP.R.camera, p = G.player, at = p.rpos || p.pos; RP.In.lookK = 1 / cam.zoom;
    if (cam.self) {
      var y = RP.Cam.yaw + Math.PI, yb = p.ryaw == null ? p.yaw : p.ryaw, off = M.clamp(M.wrap(y - Math.PI - yb), -0.9, 0.9) * 0.8, a = yb + off, k = Math.min(1, c.aspect / 1.6) * 0.16; p.actor.head(_h);
      _d.set(Math.sin(a), 0, Math.cos(a)); c.position.set(_h.x + _d.x * 0.92 - _d.z * k * 0.75, _h.y + 0.16, _h.z + _d.z * 0.92 + _d.x * k * 0.75); c.lookAt(_h.x + _d.z * k, _h.y - 0.02, _h.z - _d.x * k);
    }
    c.fov = Math.atan(Math.tan((cam.self ? 62 : 60) * Math.PI / 360) / cam.zoom) * 360 / Math.PI; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    // the picture is drawn after this frame function; it can still be read until the browser shows it
    if (cam.want) { cam.want = false; Promise.resolve().then(grab); }
  }
  function grab() {
    if (RP.R.renderer.getContext().isContextLost()) return;   // (the graphics card is away: the picture would be black)
    var v = $('view'), W = v.width, H = v.height, tall = H > W * 1.05, r = tall ? 3 / 4 : 16 / 9, w = Math.min(W, H * r), h = w / r, k = Math.min(1, (tall ? 960 : 1280) / w), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(v, (W - w) / 2, (H - h) / 2, w, h, 0, 0, c.width, c.height);
    c.toBlob(function (b) {
      if (!b) return; var q = { id: Date.now(), blob: b, st: RP.Gps && RP.Gps.street || '', z: RP.Gps && RP.Gps.district || '', h: RP.Clock.h, d: RP.Clock.day }; pics.unshift(q); cam.n++; while (pics.length > 60) drop(pics[pics.length - 1]); store('readwrite', function (o) { o.put(q); }).catch(function () { P.note = 'No room to keep it: it is here until you leave the page'; });
      $('fLast').style.backgroundImage = 'url(' + url(q) + ')'; $('fLast').classList.add('on');
    }, 'image/jpeg', 0.88);
  }
  function click() { cam.want = true; var f = $('finder'); f.classList.remove('snap'); void f.offsetWidth; f.classList.add('snap'); if (RP.Audio.has && RP.Audio.has('shutter')) RP.Audio.play('shutter', { bus: 'ui' }); else RP.Audio.ui('tick'); }

  // ------------------------------------------------------------------ work you can always do (js/story/errands.js, orders.js, boxes.js, cards.js): when it opens, how it goes, how far you are
  function did(id) { return RP.Run.done(id); } function story(k) { return (RP.part('story', { flags: {} })[k]) || {}; }
  function times(n) { return n ? t('{n} done', { n: n }) : ''; } function mmss(s) { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function icon(d) { return d.kind === 'heist' ? 'heist' : d.kind === 'side' ? 'side' : 'job'; }
  function medal(on) { return '<svg viewBox="0 0 24 24" class="medal' + (on ? ' on' : '') + '" aria-hidden="true"><circle cx="12" cy="12" r="9"/>' + (on ? '<path d="M7.8 12.3l3 3 5.6-6"/>' : '') + '</svg>'; }
  function after(w) { return w.shut && did(w.after) ? w.shut : w.after; }   // (the garage closes for a while late in the story)
  var WORK = [
    { t: 'Cars for Odell', icon: 'garage', after: 'borrowed-time', shut: 'the-quiet-room', open: function () { return did('borrowed-time') && (!did('closing-time') || did('the-quiet-room')); }, s: function () { var q = RP.Story.orders.now; return q ? t(q.text) : t('He writes when somebody is looking for one'); }, say: function () { var q = RP.Story.orders.now; return q ? t(q.text) : ''; },
      r: function () { return times(story('orders').n); }, how: 'Get into a car of the kind he asks for, any one, anywhere, and the way to his garage shows. Dents come off the price.' },
    { t: 'Deliveries for Nell', icon: 'side', after: 'lunch-rush', place: 'diner', open: function () { return did('lunch-rush'); }, s: function () { return t('She always has something that has to be somewhere'); }, r: function () { return times(story('errands').d); },
      how: 'Walk up to the door of the diner and she hands it to you. Some of it has to be quick, some of it must not be shaken.' },
    { t: 'Cab fares', icon: 'car', after: 'wedding-cake', open: function () { return did('wedding-cake'); }, s: function () { return t('Drive any cab and somebody will put a hand up'); }, r: function () { return times(story('errands').f); },
      how: 'Stop beside whoever puts a hand up and take them where they say. One wants it fast, the next one gently. A good ride gets a tip.' },
    { t: 'Walter’s boxes', icon: 'job', open: function () { return did('borrowed-time') && !!RP.Story.boxes; }, s: function () { return t('Little safes in gray boxes that say OUT OF ORDER'); }, r: function () { return t('{n} of {m}', { n: RP.Story.boxes.found(), m: RP.Story.boxes.list.length }); },
      how: 'He hid twelve of them, on the sidewalk at famous places. A dot on the map shows one when you are near. Every lock is different.',
      more: function () { var s = story('boxes'), L = RP.Story.boxes.list.filter(function (b) { return s[b.id]; }); return L.length ? '<ul class="jm">' + L.map(function (b) { return '<li class="on">' + medal(true) + '<span>' + esc(t((RP.PLACES[b.id] || {}).name || b.id)) + '</span></li>'; }).join('') + '</ul>' : ''; } },
    { t: 'Walter’s postcards', icon: 'camera', open: function () { return did('lunch-rush') && !!RP.Story.cards; }, s: function () { return t(story('cards').i >= RP.Story.cards.LIST.length ? 'Nell has them all' : RP.Story.cards.now() ? 'Find where he stood and take the same picture' : 'Nell is looking for the next one'); },
      r: function () { return t('{n} of {m}', { n: story('cards').i || 0, m: RP.Story.cards.LIST.length }); }, pic: function () { var c = RP.Story.cards.now(); return c ? 'assets/story/cards/' + c[0] + '.jpg' : ''; }, say: function () { var c = RP.Story.cards.now(); return c ? t(RP.Story.cards.BACK[c[0]]) : ''; },
      how: 'Stand where he stood and take the same picture with your phone. If it is nearly right, the camera says which way to go.' }
  ];

  // ------------------------------------------------------------------ the apps, each a page of rows
  var APPS = [['mail', 'Messages'], ['people', 'Contacts'], ['jobs', 'Jobs'], ['map', 'Map'], ['camera', 'Camera'], ['news', 'News'], ['bank', 'Bank'], ['gear', 'Settings']], ICON = { jobs: 'job', radio: 'music' };
  var PAGE = {
    mail: function () {
      var by = {}, L = []; part(); S.msgs.forEach(function (m) { if (!mine(m)) return; if (!by[m.f]) L.push(by[m.f] = { f: m.f, n: 0 }); by[m.f].m = m; by[m.f].n += m.n ? 1 : 0; by[m.f].i = S.msgs.indexOf(m); }); L.sort(function (a, b) { return b.i - a.i; });
      return { title: 'Messages', none: 'Nobody has written yet.', rows: L.map(function (o) { return { face: o.f, t: name(o.f), s: t(o.m.t, o.m.p), r: when(o.m), dot: o.n > 0, fn: function () { go('thread', o.f); } }; }) };
    },
    thread: function (f) {
      var L = S.msgs.filter(function (m) { return m.f === f && mine(m); }); L.forEach(function (m) { if (m.n) { m.n = 0; dirty = true; } });
      return { title: name(f), raw: true, end: true, html: L.map(function (m) { return '<p class="say"><span>' + esc(t(m.t, m.p)) + '</span><small>' + esc(when(m)) + '</small></p>'; }).join(''), rows: acts(f).length ? [{ t: t('Call'), icon: 'phone', fn: function () { go('person', f); } }] : [] };
    },
    people: function () {
      return { title: 'Contacts', rows: Object.keys(P.who).filter(function (id) { var c = P.who[id]; return (!c.when || c.when()) && acts(id).length && id !== me(); }).map(function (id) { return { face: id, t: name(id), s: t(P.who[id].role || ''), fn: function () { go('person', id); } }; }) };
    },
    person: function (id) { return { title: name(id), sub: t(P.who[id] && P.who[id].role || ''), rows: acts(id) }; },
    // what waits for you, what you can always do, and what is done. A row opens its own page: all of the words, the medals, the way there
    jobs: function () {
      var c = RP.Run.cur, o = RP.HUD.obj || {}, L = [], p = G.player.pos, D = (RP.save.story || {}).done || {}, had = [], all = P.all;
      function more(k, n) { L.push({ icon: 'plus', t: t('{n} more', { n: n }), fn: function () { all[k] = 1; dirty = true; RP.Audio.ui('tick'); } }); }
      if (c) L.push({ icon: 'goal', t: t(c.def.title), s: t(o.text || '') + (o.sub ? '. ' + RP.HUD.keyed(o.sub) : ''), sel: true, fn: function () { go('job', c.id); } });
      else {
        // the story first, then what is nearest; a long list keeps its end behind one row
        var far = function (q) { return Math.hypot(q.x - p.x, q.z - p.z); }, wait = RP.Run.offers().slice().sort(function (a, b) { return (b.def.num > 0) - (a.def.num > 0) || (RP.Marks.route === 'job.' + b.id) - (RP.Marks.route === 'job.' + a.id) || far(a) - far(b); });
        wait.slice(0, all.wait || wait.length < 6 ? 99 : 4).forEach(function (q) { var d = q.def; L.push({ icon: icon(d), t: t(d.title), s: RP.Run.hour(d) ? t(d.blurb || '') : t('Come back after {h}:00', { h: d.hours[0] }), r: RP.HUD.dist(Math.hypot(q.x - p.x, q.z - p.z)), sel: RP.Marks.route === 'job.' + q.id, fn: function () { go('job', q.id); } }); }); if (!all.wait && wait.length > 5) more('wait', wait.length - 4);
      }
      var free = WORK.filter(function (w) { return w.open(); }), shut = WORK.filter(function (w) { return !w.open() && w.after; });
      free.forEach(function (w, i) { L.push({ cap: i ? '' : t('Whenever you like'), icon: w.icon, t: t(w.t), s: w.s(), r: w.r(), fn: function () { go('work', w); } }); });
      shut.forEach(function (w, i) { L.push({ cap: i ? '' : t('Later'), icon: w.icon, t: t(w.t), s: t('After \u201C{job}\u201D', { job: t(RP.missions.list[after(w)].title) }), dim: true, fn: function () { go('work', w); } }); });
      RP.missions.order.forEach(function (id) { if (D[id] && !(c && c.id === id)) had.unshift(id); });
      had.slice(0, all.done || had.length < 6 ? 99 : 4).forEach(function (id, i) { var d = RP.missions.list[id], M = d.medals || []; L.push({ cap: i ? '' : t('Done'), icon: icon(d), t: t(d.title), s: t('Best {v}', { v: mmss(D[id].best) }), medals: M.map(function (m) { return !!(D[id].medals || {})[m.id]; }), fn: function () { go('job', id); } }); }); if (!all.done && had.length > 5) more('done', had.length - 4);
      return { title: 'Jobs', none: 'Nothing right now. Somebody will ring.', rows: L };
    },
    job: function (id) {
      var d = RP.missions.list[id], o = ((RP.save.story || {}).done || {})[id], c = RP.Run.cur && RP.Run.cur.id === id, way = c ? 'goal' : 'job.' + id, L = [];
      if (RP.Marks.all[way]) L.push({ icon: 'goal', t: t('Show me the way'), sel: RP.Marks.route === way, fn: function () { RP.Marks.goal(way); P.note = 'The way is on your map'; dirty = true; } });
      return { title: t(d.title), sub: (d.kind === 'heist' ? t('Heist') : d.kind === 'side' || !d.num ? t('Side job') : t('Mission {n}', { n: d.num })) + (o ? ' · ' + t('Best {v}', { v: mmss(o.best) }) : ''), raw: true, rows: L,
        foot: '<p class="art">' + esc(t(d.blurb || '')) + '</p>' + ((d.medals || []).length ? '<ul class="jm">' + d.medals.map(function (m) { var w = t(m.text), k = w.indexOf(': '), on = !!(o && o.medals && o.medals[m.id]); return '<li' + (on ? ' class="on"' : '') + '>' + medal(on) + '<span><b>' + esc(k > 0 ? w.slice(0, k) : w) + '</b> ' + esc(k > 0 ? w.charAt(k + 2).toUpperCase() + w.slice(k + 3) : on ? '' : t('Find out')) + '</span></li>'; }).join('') + '</ul>' : '') };
    },
    work: function (w) {
      var on = w.open(), L = []; if (on && w.place) L.push({ icon: 'goal', t: t('Show me the way'), fn: function () { var q = RP.PLACES[w.place]; RP.Map.pin(q.door[0], q.door[1], q.name, w.place); P.note = 'The way is on your map'; dirty = true; } });
      return { title: t(w.t), sub: on ? w.r() : t('After \u201C{job}\u201D', { job: t(RP.missions.list[after(w)].title) }), raw: true, rows: L, foot: (on && w.pic && w.pic() ? '<img class="pic" alt="" src="' + w.pic() + '">' : '') + (on && w.say && w.say() ? '<p class="say"><span>' + esc(w.say()) + '</span></p>' : '') + '<p class="art">' + esc(t(w.how)) + '</p>' + (on && w.more ? w.more() : '') };
    },
    camera: function () {
      var L = [{ icon: 'camera', t: t('Take a picture'), fn: function () { shoot(true); } }, { icon: 'people', t: t('You and the city'), fn: function () { shoot(true, true); } }];
      return { title: 'Camera', rows: L.concat(pics.map(function (q) { return { img: url(q), t: q.st || t('Somewhere'), s: when(q), fn: function () { go('pic', q); } }; })) };
    },
    pic: function (q) {
      return { title: q.st || t('Somewhere'), sub: (q.z ? t(q.z) + ', ' : '') + when(q), raw: true, html: '<img class="pic" alt="" src="' + url(q) + '">', rows: [
        { t: t('Save it to this device'), icon: 'plus', fn: function () { var a = document.createElement('a'); a.href = url(q); a.download = 'grand-burglary-' + q.id + '.jpg'; a.click(); P.note = 'Saved'; dirty = true; } },
        { t: P.sure === q.id ? t('Delete it? Press again') : t('Delete'), icon: 'close', fn: function () { if (P.sure !== q.id) { P.sure = q.id; dirty = true; return; } drop(q); back(); } }] };
    },
    news: function () { var c = paper(), L = S.news.slice(); L.splice(Math.min(1, L.length), 0, c); return { title: 'News', rows: L.map(function (o) { return { t: t(o.t, o.p), r: '', s: when({ d: o.d }), dot: !!o.n, big: true, fn: function () { go('story', o); } }; }) }; },
    story: function (o) { if (o.n) { o.n = 0; RP.writeSave(); } return { title: t(o.t, o.p), sub: when({ d: o.d }), small: true, raw: true, html: '<p class="art">' + esc(t(o.b, o.p)) + '</p>', rows: [] }; },
    bank: function () { return { title: t('Bank'), raw: true, html: '<p class="sum">' + money(RP.Cash.n) + '</p>', none: 'Nothing in, nothing out.', rows: S.bank.map(function (b) { return { t: t(WHY[b.y] || b.y || 'Cash'), s: when(b), r: (b.n > 0 ? '+' : '') + money(b.n), good: b.n > 0 }; }) }; },
    gear: function () {
      var s = RP.settings; function pick(label, k, vals, words, then) { var i = Math.max(0, vals.indexOf(s[k])), adj = function (d) { s[k] = vals[(i + d + vals.length) % vals.length]; RP.saveSettings(); RP.emit('setting', k); if (then) then(); dirty = true; }; return { t: t(label), r: t(words[i]), adj: adj, fn: function () { adj(1); } }; }
      function level(label, k, then) { return { t: t(label), bar: s[k], adj: function (d) { s[k] = M.clamp(Math.round((s[k] + d * 0.1) * 10) / 10, 0, 1); RP.saveSettings(); RP.emit('setting', k); then(); dirty = true; }, fn: function () { s[k] = s[k] > 0.05 ? 0 : 0.6; RP.saveSettings(); then(); dirty = true; } }; }
      return { title: 'Settings', rows: [level('Volume', 'volume', function () { RP.Audio.setVolume(s.volume); }), level('Music', 'music', function () { if (RP.Music && RP.Music.setVolume) RP.Music.setVolume(); }),
        pick('On the screen', 'hud', ['full', 'quiet', 'off'], ['Everything', 'Only what matters', 'Nothing']), pick('Small map', 'mapTurn', [true, false], ['Turns with you', 'North up']), pick('Distances', 'units', ['auto', 'mi', 'km'], ['Automatic', 'Miles', 'Kilometres']), pick('Arrows on the road', 'wayMarks', ['turns', 'all', 'off'], ['At turns', 'All the way', 'Off']),
        pick('Subtitles', 'subtitles', [true, false], ['On', 'Off']), pick('Subtitle size', 'subSize', ['m', 'l', 'xl'], ['Normal', 'Large', 'Largest']), pick('Story scenes', 'scenes', ['full', 'short'], ['Watch them', 'Short version'])] };
    }
  };
  function acts(id) {
    var c = P.who[id], L = []; if (scene(id)) L.push({ t: t('Call'), icon: 'phone', no: busy() && RP.Run.cur ? busy() : '', fn: function () { if (RP.Run.cur || RP.Talk.busy(1)) { P.note = 'Not right now'; dirty = true; return; } P.close(); RP.Talk.play('calls/' + id); } });
    (c && c.acts || []).forEach(function (a) { var no = a.no ? a.no() : ''; L.push({ t: t(a.t), s: no ? t(no) : typeof a.sub === 'function' ? a.sub() : t(a.sub || ''), icon: a.icon || c.icon || 'phone', dim: !!no, fn: function () { var n = a.no ? a.no() : ''; if (n) { P.note = n; dirty = true; return; } a.fn(); } }); }); return L;
  }

  // ------------------------------------------------------------------ showing it
  function go(p, arg) { if (P.page) stack.push([P.page, P.arg, sel]); P.page = p; P.arg = arg; sel = 0; P.note = P.sure = ''; dirty = true; RP.Audio.ui('tick'); }
  function back() {
    if (cam.on) { shoot(false); dirty = true; return; } RP.Audio.ui('tick'); if (!P.page) return P.close(); var o = stack.pop(); P.page = o ? o[0] : null; P.arg = o && o[1]; sel = o ? o[2] : 0; P.note = P.sure = ''; dirty = true;
  }
  function openApp(id) {
    if (id === 'map') { P.close(); RP.In.tap('map'); return; } stack = []; P.all = {}; P.page = null; if (id === 'camera') loadPics(); go(id); stack = [];
  }
  function draw() {
    dirty = false; var h = !P.page, thumbs = !!RP.touch && RP.In.lastDevice !== 'pad'; el.classList.toggle('home', h); el.classList.toggle('thumbs', thumbs); $('tNow').textContent = clock(RP.Clock.h);   // (thumbs: the apps stand in rows with their names, and no row is marked)
    var hint = thumbs ? '<button data-b="back">' + RP.Icons.svg('back') + esc(t(h ? 'Put it away' : 'Back')) + '</button>' : RP.In.lastDevice === 'pad' ? '<kbd>A</kbd><span>' + esc(t('Open')) + '</span><kbd>B</kbd><span>' + esc(t('Back')) + '</span>' : '<kbd>' + esc(t('Click')) + '</kbd><span>' + esc(t('Open')) + '</span><kbd>' + esc(t('Right click')) + '</kbd><span>' + esc(t('Back')) + '</span>'; $('tHelp').innerHTML = hint;
    if (h) {
      var list = apps(), n = list.length; home = (home + n) % n;
      if (pageEl._home !== n + (es() ? 'e' : '')) { pageEl._home = n + (es() ? 'e' : ''); var tk = ''; for (var i = 0; i < 80; i++) tk += '<path d="M0-' + (i % 10 ? 118 : 114) + 'V-124" transform="rotate(' + i * 4.5 + ')"' + (i % 10 ? '' : ' class="ma"') + '/>'; pageEl.innerHTML = '<p class="big"></p><p class="day"></p><div class="ring"><svg viewBox="-128 -128 256 256"><g>' + tk + '</g><path class="ix" d="M-7-129H7L0-117z"/></svg>' + list.map(function (a, j) { return '<button class="app" data-i="' + j + '" tabindex="-1" aria-label="' + esc(t(a[1])) + '">' + RP.Icons.svg(ICON[a[0]] || a[0]) + '<small>' + esc(t(a[1])) + '</small><em></em></button>'; }).join('') + '<div class="mid"><b></b><span></span></div></div>'; }
      var q = pageEl.children, step = 360 / n, cur = list[home]; q[0].textContent = clock(RP.Clock.h).replace(/ [AP]M/, ''); q[1].textContent = t('Day {n}', { n: RP.Clock.day }) + ' · ' + t({ clear: 'Clear', cloud: 'Cloudy', cloudy: 'Cloudy', rain: 'Rain', storm: 'Storm', fog: 'Fog', snow: 'Snow', overcast: 'Overcast' }[RP.Weather && RP.Weather.name] || 'Clear');
      var want = -home * step; rot += M.wrap((want - rot) * Math.PI / 180) * 180 / Math.PI; pageEl.querySelector('g').style.transform = 'rotate(' + rot + 'deg)';
      pageEl.querySelectorAll('.app').forEach(function (b, j) { b.style.setProperty('--a', rot + j * step + 'deg'); b.classList.toggle('sel', j === home); var u = list[j][0] === 'mail' ? P.unread('mail') : list[j][0] === 'news' ? P.unread('news') : 0; b.lastChild.textContent = u || ''; });
      var mid = pageEl.querySelector('.mid'); mid.firstChild.textContent = t(cur[1]); mid.lastChild.textContent = cur[0] === 'bank' ? money(RP.Cash.n) : cur[0] === 'mail' && P.unread('mail') ? t('{n} new', { n: P.unread('mail') }) : cur[0] === 'jobs' ? RP.Run.cur ? t(RP.Run.cur.def.title) : t('{n} waiting', { n: RP.Run.offers().length }) : ''; return;
    }
    pageEl._home = 0; var o = PAGE[P.page](P.arg), body = pageEl.querySelector('.list'), keep = body && pageEl._p === P.page ? body.scrollTop : 0; rows = o.rows; sel = M.clamp(sel, 0, Math.max(0, rows.length - 1)); pageEl._p = P.page;
    pageEl.innerHTML = '<h3' + (o.small ? ' class="small"' : '') + '>' + esc(o.raw || PAGE[P.page].length ? o.title : t(o.title)) + '</h3>' + (o.sub ? '<p class="under">' + esc(o.sub) + '</p>' : '') + '<div class="list">' + (o.html || '') + rows.map(function (r, i) {
      return (r.cap ? '<h4>' + esc(r.cap) + '</h4>' : '') + '<button tabindex="-1" class="lr' + (i === sel ? ' sel' : '') + (r.dim ? ' dim' : '') + (r.big ? ' head' : '') + (r.img ? ' ph' : '') + '" data-i="' + i + '">' + (r.img ? '<img alt="" src="' + r.img + '">' : r.face ? '<i class="face ' + esc(r.face) + '">' + (P.who[r.face] && P.who[r.face].icon && r.face !== 'odell' ? RP.Icons.svg(P.who[r.face].icon) : esc(r.t.charAt(0))) + '</i>' : r.icon ? '<i>' + RP.Icons.svg(r.icon) + '</i>' : '') + '<b>' + esc(r.t) + (r.dot ? '<u></u>' : '') + '</b>' + (r.r ? '<em' + (r.good ? ' class="good"' : '') + '>' + esc(r.r) + '</em>' : r.bar != null ? '<em class="bar"><i style="width:' + r.bar * 100 + '%"></i></em>' : r.medals && r.medals.length ? '<em class="md">' + r.medals.map(medal).join('') + '</em>' : r.sel ? '<em class="on">' + RP.Icons.svg('goal') + '</em>' : '') + (r.s ? '<span>' + esc(r.s) + '</span>' : '') + '</button>';
    }).join('') + (o.foot || '') + (!rows.length && o.none ? '<p class="none">' + esc(t(o.none)) + '</p>' : '') + '</div>' + (P.note ? '<p class="note">' + esc(t(P.note)) + '</p>' : '');
    body = pageEl.querySelector('.list'); body.scrollTop = o.end && !keep ? 1e5 : keep; var at = body.querySelector('.sel'); if (at && !o.end && !thumbs) { var a = at.offsetTop - body.offsetTop, z = a + at.offsetHeight; if (sel === 0 && !o.raw) body.scrollTop = 0; else if (a < body.scrollTop) body.scrollTop = a - 8; else if (z > body.scrollTop + body.clientHeight) body.scrollTop = z - body.clientHeight + 8; }
  }
  function apps() { return RP.Radio ? APPS.slice(0, 5).concat([['radio', 'Radio']], APPS.slice(5)) : APPS; }
  if (!PAGE.radio) PAGE.radio = function () {   // the stations of js/radio.js; they play in the car you are in
    var R = RP.Radio, S = R.STATIONS || {}, v = G.player && G.player.vehicle, can = !!v && !v.ty.water && !v.ty.two, now = R.now && R.now(), L = Object.keys(S).map(function (id) { var on = R.station === id; return { icon: 'music', t: S[id].at + '  ' + S[id].name, s: on && can && now && now.title ? now.title + ' · ' + now.by : t(S[id].what), sel: on, dim: !can, fn: function () { if (can) R.tune(id); dirty = true; } }; });
    L.push({ icon: 'close', t: t('Radio off'), sel: R.station === 'off', dim: !can, fn: function () { if (can) R.tune('off'); dirty = true; } }); return { title: 'Radio', sub: can ? '' : t('Plays when you are in a car'), rows: L };
  };

  // ------------------------------------------------------------------ keys, wheel, pad, fingers: up down left right, choose, back
  function nav(k) {
    if (!P.up) return; if (cam.on) { if (k === 'a') click(); else if (k === 'b') back(); else if (k === 'u') zoom(1); else if (k === 'd') zoom(-1); else flip(); return; } if (k === 'b') return back();
    if (!P.page) { if (k === 'a') return openApp(apps()[home][0]); home += k === 'r' || k === 'd' ? 1 : -1; RP.Audio.ui('tick'); dirty = true; return; }
    var r = rows[sel]; if (k === 'a') { if (r && r.fn) { RP.Audio.ui('tick'); r.fn(); dirty = true; } return; }
    if (k === 'l' || k === 'r') { if (r && r.adj) { r.adj(k === 'r' ? 1 : -1); RP.Audio.ui('tick'); } else if (k === 'l') back(); return; }
    var b = pageEl.querySelector('.list'); if (rows.length < 2) { if (b) b.scrollTop += k === 'd' ? 90 : -90; return; } sel = (sel + (k === 'd' ? 1 : -1) + rows.length) % rows.length; RP.Audio.ui('tick'); dirty = true;
  }
  P.nav = nav;
  P.open = function (app) {
    var p = G.player; if (P.up || !p || !p.alive || p.locked || G.paused || G.loading || G.over || !G.running || RP.HUD.wheelOn) return false; part();
    P.up = true; RP.In.screen = true; stack = []; P.page = null; P.note = ''; dirty = true; document.body.classList.add('phone'); el.classList.add('on'); $('ping').classList.remove('on'); pingT = 0; RP.Audio.ui('tick'); if (app) openApp(app); draw(); RP.emit('phone', true); return true;
  };
  P.close = function () { if (!P.up) return; shoot(false); P.up = false; RP.In.screen = false; document.body.classList.remove('phone'); el.classList.remove('on'); RP.emit('phone', false); };
  P.toggle = function () { if (P.up) P.close(); else P.open(pingT > 0 ? pingTo : null); };

  function init() {
    el = $('tel'); scr = $('tScr'); pageEl = $('tPage'); part();
    var KEY = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', Enter: 'a', NumpadEnter: 'a', Backspace: 'b' };
    document.addEventListener('keydown', function (e) { var k = KEY[e.code]; if (!P.up || !k || G.paused) return; if (RP.Talk && RP.Talk.choice && k !== 'b') return; e.preventDefault(); e.stopPropagation(); RP.In.lastDevice = 'kbm'; nav(k); }, true);
    window.addEventListener('wheel', function (e) { if (!P.up || G.paused || e.target.closest && e.target.closest('#tel')) return; e.stopImmediatePropagation(); nav(cam.on ? e.deltaY < 0 ? 'u' : 'd' : e.deltaY > 0 ? 'd' : 'u'); }, { capture: true, passive: true });
    // the mouse still looks round while the phone is up; its buttons choose and go back
    $('view').addEventListener('mousedown', function (e) { if (!P.up || G.paused || RP.touch || !RP.In.locked && !RP.test) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.button === 0) nav('a'); else if (e.button === 2) nav('b'); }, true);
    // fingers, or a free mouse, on the phone itself. (No focus: Space would press the button again)
    el.addEventListener('mousedown', function (e) { e.preventDefault(); });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'), i; if (!b) return; if (b.dataset.b) return back(); i = +b.dataset.i; if (!P.page) { if (i !== home) { home = i; dirty = true; } nav('a'); } else { sel = i; var r = rows[i]; if (r && r.bar != null) { var q = b.querySelector('.bar').getBoundingClientRect(); r.adj(Math.round(((e.clientX - q.left) / q.width - r.bar) * 10) || 0.0001); } else nav('a'); }
    });
    $('finder').querySelectorAll('[data-ic]').forEach(function (b) { b.innerHTML = RP.Icons.svg(b.getAttribute('data-ic')); }); $('fShot').onclick = click; $('fFlip').onclick = flip; $('fBack').onclick = back; $('fIn').onclick = function () { zoom(1); }; $('fOut').onclick = function () { zoom(-1); }; $('tTel').addEventListener('click', P.toggle); $('ping').addEventListener('click', function () { P.open(pingTo); });
    document.addEventListener('backroom:lang', function () { dirty = true; });
  }
  var slow = 0;
  function frame(dt, sdt, on) {
    if (!on) { if (P.up) P.close(); return; } var p = G.player, I = RP.In, v = p.vehicle; if (I.take('phone') && !G.paused) P.toggle();
    if (I.take('radio') && !G.paused && v && RP.Radio && !v.ty.water && !v.ty.two) RP.Radio.turned = true, RP.Radio.next(I.shift && I.lastDevice === 'kbm' ? -1 : 1);
    if (I.take('horn') && !G.paused && v && !v.ty.water && !RP.Vehicles.horn) { RP.Audio.horn(v.pos, 0.45); RP.emit('horn', v); }   // (until js/vehicles.js has its own)
    if (pingT > 0 && (pingT -= dt) <= 0) $('ping').classList.remove('on');
    if (!P.up) return; if (G.paused || G.over || G.loading || !p.alive || p.locked) return P.close();
    for (var i = 0; i < I.nav.length; i++) nav(I.nav[i]); I.nav.length = 0; if (!P.up) return; if (cam.on) aim();
    if ((slow += dt) > 1) { slow = 0; if (!P.page) dirty = true; else $('tNow').textContent = clock(RP.Clock.h); } if (dirty && !cam.on) draw();
  }
  RP.sys.add('phone', { order: 92, init: init, clear: function () { P.close(); sent = null; pingT = 0; $('ping').classList.remove('on'); }, frame: frame });
})();
