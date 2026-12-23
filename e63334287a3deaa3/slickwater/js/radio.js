/*
 * The car radio (RP.Radio): seven stations that go on whether you listen or not. All of it was written for this game: the music
 * (tools/sound/songs.py), the hosts, the adverts and the news (tools/sound/words.py), spoken by a computer voice.
 *
 *   RP.Radio.next(1 or -1)   the next station, 'off' among them (N, or Shift+N; the button on a phone)      RP.Radio.tune('blue')
 *   RP.Radio.station         what is on, or 'off' · RP.Radio.STATIONS  their names and pieces · RP.Radio.now()  the piece that is playing
 *
 * Each station keeps its own place: a piece, then the host, a piece, an advert, a piece ... in an order of its own. It is only worked out
 * when somebody listens (`catchUp`), so six silent stations cost nothing. Hosts know when it rains, when it is night, and when the police
 * have been busy. Songs are streamed (nothing loads before you turn it on); what is said comes in one small pack for each station.
 * Out of the car it plays on, muffled, as long as you're near. The choice is kept in the save (RP.save.radio).
 */
(function () {
  'use strict';
  var A = RP.Audio, R = RP.Radio = { station: 'off' }, S = R.STATIONS = {
    stoop: { name: 'Stoop', at: '98.3', what: 'Beats from the front steps', ads: 'ads', songs: { stoop1: ['Kitchen Table', 'Low Counter'], stoop2: ['Alternate Side', 'Benny Ohm'], stoop3: ['Second Kettle', 'Low Counter'] } },
    night: { name: 'Night Line', at: '102.3', what: 'Synths for empty bridges', ads: 'ads', songs: { night1: ['Lower Level', 'Glass Harbor'], night2: ['Toll Plaza', 'Vanta Row'], night3: ['Window 9000', 'Glass Harbor'] } },
    blue: { name: 'Blue Window', at: '88.6', what: 'Jazz, small room', ads: 'ads', songs: { blue1: ['Coat Check', 'The Hartwell Four'], blue2: ['Last Umbrella', 'Ida Marsh Trio'], blue3: ['Seven Stairs Down', 'The Hartwell Four'] } },
    fuego: { name: 'Fuego', at: '94.3', what: 'Música para la calle', ads: 'adsES', songs: { fuego1: ['La Acera', 'Orquesta Alto Manhattan'], fuego2: ['Dale Verde', 'Nico Salas'], fuego3: ['Carta sin Sello', 'Los Primos Duarte'] } },
    base: { name: 'Basement', at: '105.5', what: 'House and techno, mind the pipe', ads: 'ads', songs: { base1: ['Boiler Love', 'Odd Basement'], base2: ['Sump', 'KRANK 5'], base3: ['Sunday Freight', 'Odd Basement'] } },
    grate: { name: 'The Grate', at: '92.7', what: 'Loud guitars from below', ads: 'ads', songs: { grate1: ['Express Track', 'Dead Token'], grate2: ['Fire Escape', 'The Loose Bolts'], grate3: ['Heavy Door', 'Dead Token'] } },
    desk: { name: 'City Desk', at: '1370', what: 'News, traffic and shouting', ads: 'ads', songs: null }
  }, IDS = Object.keys(S), T = 0, st = {}, el = null, node = null, lp = null, speech = null, gain = null, bed = null, talk = null, cur = null, mineCar = null, box = null, shown = 0, hot = -999, loading = {}, level = 0, keep = null;
  function rnd(s) { s.seed = (s.seed * 16807 + 11) % 2147483647; return s.seed / 2147483647; }
  function pickFrom(s, list, tag) { var L = list.filter(function (x) { return s.last.indexOf(x) < 0; }); if (!L.length) { s.last = s.last.filter(function (x) { return list.indexOf(x) < 0; }); L = list; } var x = L[Math.floor(rnd(s) * L.length)]; s.last.push(x); if (s.last.length > 40) s.last.shift(); return x; }
  function lines(k) { var I = A.index ? A.index() : null, P = I && I['talk.' + k]; return P ? Object.keys(P.clips) : []; }
  function secs(name) { var I = A.index(), k = 'talk.' + name.split('.')[1]; return I[k].clips[name][0][1]; }
  function over() { var d = (RP.save.story || {}).done; return !!(d && d['the-quiet-room']); }                       // the story is finished: Hale is no longer news, and the bridge inspector is back
  function hour() { return RP.Clock ? RP.Clock.h : 12; }
  // what comes after what: S a piece, h the host, a an advert
  var ORDER = ['S', 'h', 'S', 'a', 'i', 'S', 'h', 'a'], TALK = ['i', 'n', 'n', 'a', 'n', 'n', 'a', 'a'];
  function follow(id, s) {
    var kind = (S[id].songs ? ORDER : TALK)[s.i++ % 8], all = lines(id), is = function (re) { return all.filter(function (n) { return re.test(n.split('.')[2]); }); }, I = A.index();
    if (kind === 'S') { var n = pickFrom(s, Object.keys(S[id].songs)); return { song: n, d: I.songs && I.songs[n] ? I.songs[n][0] : 60 }; }
    var L = kind === 'a' ? lines(S[id].ads) : kind === 'i' ? is(/^id/) : null, extra;
    if (!L) { extra = T - hot < 240 && rnd(s) < 0.7 ? is(/^hot/) : RP.Weather && RP.Weather.rain > 0.2 && rnd(s) < 0.5 ? is(/^rain/) : RP.night > 0.5 && rnd(s) < 0.4 ? is(/^night/) : []; if (!extra.length && id === 'desk' && rnd(s) < 0.25) extra = is(over() ? /^rivet/ : hour() < 5 || hour() >= 20 ? /^shut3/ : hour() < 12 ? /^shut1/ : /^shut2/).filter(function (x) { return s.last.slice(-9).indexOf(x) < 0; });      // (the bridges)
      L = extra.length ? extra : is(over() ? /^(?!id|hot|rain|night|shut|rivet|hale)/ : /^(?!id|hot|rain|night|shut|rivet)/); }
    if (!L.length) return { d: 0.1 }; var c = pickFrom(s, L); return { say: c, d: secs(c) + 0.35 };
  }
  function catchUp(id) {
    var s = st[id]; if (!s) { s = st[id] = { seed: 1000 + IDS.indexOf(id) * 7919 + Math.floor(Math.random() * 1e6), i: Math.floor(Math.random() * 8), last: [], t: 0 }; s.item = follow(id, s); s.t = T - Math.random() * s.item.d * 0.7; }
    if (T - s.t > 1200) s.t = T - Math.random() * 60;                    // (long away: no need to count every piece)
    for (var n = 0; T >= s.t + s.item.d && n < 60; n++) { s.t += s.item.d; s.item = follow(id, s); } return s;
  }
  R.now = function () { if (R.station === 'off' || !st[R.station]) return null; var i = st[R.station].item, x = i.song && S[R.station].songs[i.song]; return x ? { title: x[0], by: x[1] } : { say: i.say }; };

  // ------------------------------------------------------------------ the set itself
  function wire() {
    var c = A.ctx; if (gain && gain.context === c) return; lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 16000; gain = c.createGain(); gain.gain.value = 0; lp.connect(gain); gain.connect(A.music);
    speech = c.createGain(); speech.gain.value = 1; speech.connect(lp);
    el = new Audio(); el.preload = 'auto'; el.crossOrigin = 'anonymous'; node = c.createMediaElementSource(el); node.connect(lp); c.addEventListener('statechange', function () { if (c.state !== 'running') el.pause(); else if (cur && cur.song && level > 0) go(); });
  }
  function go() { var p = el.play(); if (p && p.catch) p.catch(function () {}); }
  function hush() { if (el) el.pause(); if (talk) { try { talk.stop(); } catch (e) {} talk = null; } cur = null; }
  function sound(s) {                                    // puts on what the station is at just now
    var i = s.item, at = Math.max(0, T - s.t); if (i.song && i.d - at < 25 && level > 0) fetchTalk(S[R.station].ads);      // (the adverts are only fetched when one is near)
    if (cur === i) { if (i.song && !el.seeking && el.readyState > 2 && Math.abs(el.currentTime - at) > 1.5) s.t = T - el.currentTime; return; }      // (a slow line, or a server that can't jump into a file: the station waits for its song)
    hush(); cur = i; if (i.song) { var v = A.index().songs[i.song]; el.src = A.base + i.song + '.mp3?v=' + (v ? v[1] : 0); el.onloadedmetadata = function () { if (cur === i) { var a = T - s.t; if (a > 0.4) el.currentTime = Math.min(a, i.d - 0.5); } }; go(); }
    else if (i.say) { var c = A.clips[i.say]; if (!c) { fetchTalk(i.say.split('.')[1]); cur = null; return; } c = c[0]; if (at > c.d) return; talk = A.ctx.createBufferSource(); talk.buffer = c.b; talk.connect(speech); talk.start(0, c.t + at, c.d - at); }
    if (level > 0.5) { label(); if (at < 2 && i.song && shown < T) show(3.2); }
  }
  function fetchTalk(k) { if (loading[k] || A.has(lines(k)[0])) return; loading[k] = 1; A.load(['talk.' + k]).then(function () { loading[k] = 0; }); }
  R.tune = function (id, quietly) {
    if (id !== 'off' && !S[id]) return; R.station = id; if (!keep || RP.save.radio !== keep) keep = RP.part ? RP.part('radio', { station: 'night' }) : {}; keep.station = id; hush(); if (A.ok && !quietly) { A.ui && A.play('mech.dry', { bus: 'ui', gain: 0.25 }); }
    if (id !== 'off') { if (A.ok) fetchTalk(id); } if (!quietly) { label(); show(4); }
  };
  R.next = function (d) { var L = IDS.concat('off'), i = L.indexOf(R.station); R.tune(L[(i + (d || 1) + L.length) % L.length]); };

  // ------------------------------------------------------------------ what you see: the station's name for a few seconds, and on a phone a button to change it
  function make() {
    if (box || !document.body) return; var css = document.createElement('style'); css.textContent = '#radioTag{position:fixed;left:50%;top:max(70px,calc(env(safe-area-inset-top) + 62px));transform:translate(-50%,-8px);display:flex;gap:12px;align-items:baseline;padding:9px 16px;border-radius:10px;background:rgba(12,14,18,.78);color:#fff;font:600 16px/1.25 inherit;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;z-index:6;max-width:86vw;white-space:nowrap}#radioTag.on{opacity:1;transform:translate(-50%,0)}#radioTag i{font-style:normal;font-weight:500;opacity:.72;overflow:hidden;text-overflow:ellipsis}#radioTag b{font-variant-numeric:tabular-nums;color:#ffcf6b}#radioBtn{position:fixed;left:max(14px,env(safe-area-inset-left));top:44%;width:46px;height:46px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(12,14,18,.5);color:#fff;font-size:20px;z-index:7;display:none;touch-action:manipulation}#radioBtn.on{display:block}#radioTag.by{left:max(70px,calc(env(safe-area-inset-left) + 56px));top:calc(44% + 2px);transform:translateX(-8px);max-width:calc(100vw - 84px);font-size:14px;box-sizing:border-box}#radioTag.by.on{transform:none}@media (prefers-reduced-motion:reduce){#radioTag{transition:none}}'; document.head.appendChild(css);
    box = document.createElement('div'); box.id = 'radioTag'; if (RP.touch) box.className = 'by';      // (on a phone: beside its button, clear of the objective)
    box.setAttribute('role', 'status'); box.setAttribute('data-noi18n', ''); document.body.appendChild(box);
    if (RP.touch) { R.btn = document.createElement('button'); R.btn.id = 'radioBtn'; R.btn.setAttribute('data-no-ad-refresh', ''); R.btn.setAttribute('aria-label', RP.t ? RP.t('Radio') : 'Radio'); R.btn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:auto"><path d="M5 8 17 3"/><rect x="3" y="8" width="18" height="12" rx="2"/><circle cx="8.5" cy="14" r="2.5"/><path d="M14 12h4M14 16h4"/></svg>'; R.btn.addEventListener('touchstart', function (e) { e.stopPropagation(); e.preventDefault(); R.next(1); }, { passive: false }); document.body.appendChild(R.btn); }
  }
  function label() {
    make(); if (!box) return; var id = R.station, t = RP.t || String; box.textContent = ''; function add(tag, x) { var e = document.createElement(tag); e.textContent = x; box.appendChild(e); }
    if (id === 'off') { add('span', t('Radio off')); return; } add('b', S[id].at); add('span', S[id].name); var n = R.now(); add('i', n && n.title ? n.title + ' · ' + n.by : t(S[id].what));
  }
  function show(s) { make(); if (box) { shown = T + s; box.classList.add('on'); } }

  // ------------------------------------------------------------------ every frame
  R.step = function (dt, car, pos) {                     // car: the one you sit in, or null; pos: where you are
    T += dt; if (box && shown && T > shown) { shown = 0; box.classList.remove('on'); } if (!A.ok || !A.ready) return;
    if (car) { if (mineCar !== car) { mineCar = car; if (!keep) { keep = RP.part ? RP.part('radio', { station: 'night' }) : { station: 'night' }; R.station = S[keep.station] ? keep.station : keep.station === 'off' ? 'off' : 'night'; } if (R.station !== 'off' && !(car.ty && (car.ty.water || car.ty.two))) { fetchTalk(R.station); label(); show(4); } } }
    var water = car && car.ty && (car.ty.water || car.ty.two || car.ty.engine === 'bike');      // (a boat or a bike has no radio)
    if (R.btn) R.btn.classList.toggle('on', !!car && !water); var near = 0, d; if (!car && mineCar && pos && !mineCar.dead) { d = Math.hypot(mineCar.pos.x - pos.x, mineCar.pos.z - pos.z); near = d < 16 ? Math.pow(1 - d / 16, 1.6) * 0.5 : 0; if (d > 60) mineCar = null; }
    var  want = R.station === 'off' || !A.index() || (car && car.dead) || water ? 0 : car ? 1 : near; level = want; RP.Music.radio = car && want ? 1 : 0;
    if (!want) { if (cur) { gain.gain.setTargetAtTime(0, A.ctx.currentTime, 0.1); hush(); } return; }
    wire(); var t = A.ctx.currentTime, v = RP.Music.vol(); gain.gain.setTargetAtTime(want * v * 1.7, t, 0.12); lp.frequency.setTargetAtTime(car ? (car.ty && car.ty.open ? 13000 : 16000) : 700, t, 0.15); if (!v) { hush(); return; } sound(catchUp(R.station));
  };
  if (RP.on) RP.on('heat', function (l) { if (l > 1) hot = T; });
  RP.sys.add('radio', { order: 93, clear: function () { hush(); mineCar = null; if (gain) gain.gain.value = 0; }, frame: function (dt, sdt, on) { if (!on || !sdt) return; var p = RP.G.player; R.step(sdt, p && (p.vehicle || p.car) || null, p && p.pos); } });
})();
