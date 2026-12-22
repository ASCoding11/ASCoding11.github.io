/*
 * The shared Locker: everything about a game's looks that isn't drawing them. A game's own locker.js says what its
 * looks are and draws them; this file does who may see the Locker, what is owned and worn, looks earned by playing, the
 * short string that travels online, buying (two steps), and the Locker screen with its turning preview.
 *
 *   <script src="/e63334287a3deaa3/captains.js"></script>            in the <head>
 *   <script src="/e63334287a3deaa3/shop/catalog/<game>.js"></script> the priced looks: names, rarities, prices, `live`
 *   <script src="/e63334287a3deaa3/lockerkit.js"></script>
 *   <script src="locker.js"></script>                               calls BackRoomLockerKit.create({...})
 *
 * OPENING A GAME'S SHOP IS ONE STEP: `live: true` in shop/catalog/<game>.js, then run shop/tools/server-data.js and
 * commit what it writes. The same line puts the items on sale on the server and shows the Locker to every player, and
 * it only counts once payments are on (wallet.js PAYMENTS.enabled). Until then:
 *   - the site's captains (captains.js) see the Locker and may wear everything, free; so does ?locker=1 on localhost or
 *     in an automated browser;
 *   - nobody else sees any trace of it: no button, no note, plain looks. cosmetics.js and wallet.js are not even fetched.
 *     (What they have done towards earned looks is still counted, in their own browser, so it isn't lost later.)
 *
 * LOOKS ONLY. A game must never read what is worn for anything but drawing.
 *
 * Two kinds of look, by number:
 *   priced   the catalogue file's items, numbered from 1 in the order written. Worn when owned (the shop's locker).
 *   earned   cfg.earned, numbered from 61. Never sold and not in the catalogue: { slot, no, name, rarity, desc, how (what to
 *            do, in words), of (how many), at() (how far the player has got, from the game's own save or count()) }.
 *            Once earned it stays earned.
 * Never renumber either kind once the shop is open: players own them by number.
 *
 * create(cfg) -> kit
 *   cfg: game     folder name, the same as the catalogue's
 *        store    localStorage key: { v: 1, w: what is worn (the wire string), e: ['s61'...] earned, c: { counter: n }, n: [] told, q: 1 quiet }
 *        slots    [{ id (the catalogue's slot), key (one letter for the wire string), label, plain, plainDesc }]
 *        desc     { slot: ['a line for item 1', ...] } for the priced looks
 *        earned   see above
 *        changed(worn)   what this player wears changed: { slot: number }, 0 for plain
 *        button(open)    make and place the Locker button, return it; it is removed again if the player may not see it
 *        stage    the preview: { setup(renderer), show(looks, slot) (dress the model), draw(renderer, slot, yaw, aspect),
 *                 thumbYaw, sway: { slot: radians } (swing to and fro by that much instead of turning right round) } or null for none
 *        THREE()  three.js, when the preview is first opened
 *        show(el), hide(el)   optional: how the game shows a full-screen panel (default: el.hidden)
 *        theme    CSS variables for the screen (see css()), es: { English: Spanish } for the game's own looks
 *   kit.worn()           { slot: number } for this player, only what they may wear right now
 *   kit.wire()           the same as a string, e.g. "s3f61" ('' when plain)
 *   kit.parse(string)    anyone's string to { slot: number }; anything unknown is 0 (plain), so a bad string is harmless
 *   kit.count(name, n)   add to one of this player's counters (for earned looks); kit.best(name, n) keeps the highest
 *   kit.counter(name)
 *   kit.won(el)          on the results screen after a win: records it, and may put one small note in el (an earned look,
 *                        or, from the third win and only until dismissed once, that the Locker is there)
 *   kit.lost(el)         on any other results screen: only takes an old note away
 *   kit.open(), kit.close(), kit.on() (may this player see the Locker?)
 *
 * What it won't do, on purpose: no random boxes, countdowns, badges or pop-ups, nothing during play, and a "no" is only
 * ever a "Not now". A price is always shown in emeralds, and buying always asks once more.
 */
(function () {
  'use strict';
  if (window.BackRoomLockerKit) return;
  var BASE = '/e63334287a3deaa3/';
  var RAR = { common: ['Common', '#a9b7c6'], uncommon: ['Uncommon', '#5fd07a'], rare: ['Rare', '#5aa2ff'], epic: ['Epic', '#c08bff'], legendary: ['Legendary', '#ffb83d'] };
  var RUN = { c: 'common', u: 'uncommon', r: 'rare', e: 'epic', l: 'legendary' };
  var FIRST_EARNED = 61;

  var ES = {
    'Locker': 'Vestuario', 'Done': 'Listo', 'Plain': 'Original', 'Wearing': 'Puesto', 'Trying on': 'Probando', 'Earned': 'Ganado', 'Not earned': 'Sin ganar', 'Yours': 'Tuyo',
    'Common': 'Común', 'Uncommon': 'Poco común', 'Rare': 'Raro', 'Epic': 'Épico', 'Legendary': 'Legendario',
    'Buy it': 'Comprar', 'Not now': 'Ahora no', 'Buying…': 'Comprando…', 'Wear it': 'Ponértelo', 'Dismiss': 'Cerrar', 'Looks': 'Aspectos',
    'Get emeralds': 'Conseguir esmeraldas', 'Go to the shop': 'Ir a la tienda',
    '{n} emeralds': '{n} esmeraldas', '1 emerald': '1 esmeralda', '{n} mangos': '{n} mangos', 'Buy for {p}': 'Comprar por {p}',
    'Buy {name} for {p}?': '¿Comprar {name} por {p}?', 'You have {p}.': 'Tienes {p}.', '{p} (about ${d})': '{p} (unos ${d})',
    'You need {p} more.': 'Te faltan {p}.', 'To earn it: {how}': 'Para ganarlo: {how}', '{a} of {b}': '{a} de {b}',
    'Buying needs a Google sign-in. Sign in on the shop page.': 'Para comprar hay que iniciar sesión con Google. Hazlo en la página de la tienda.',
    'That didn’t work, and nothing was taken. Try again in a minute.': 'No ha funcionado y no se ha cobrado nada. Inténtalo en un minuto.',
    'The price has just changed. Have another look.': 'El precio acaba de cambiar. Échale otro vistazo.',
    'Captains wear everything free. Players will pay {p}.': 'Los capitanes lo llevan todo gratis. Los jugadores pagarán {p}.',
    'Captains wear everything free. Players will earn it: {how}': 'Los capitanes lo llevan todo gratis. Los jugadores tendrán que ganarlo: {how}',
    'New look earned: {name}': 'Nuevo aspecto ganado: {name}', 'There are other looks to try in the Locker.': 'En el Vestuario hay otros aspectos para probar.',
    'Open Locker': 'Abrir vestuario', 'Turn the preview': 'Girar la vista previa', 'Only how it looks changes, never how it plays.': 'Solo cambia el aspecto, nunca la forma de jugar.'
  };
  function T(s, v) {
    var L = window.BackRoomLang; if (L && L.t) return L.t(s, v);
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; });
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; }
  var loading = {};
  function load(src) {
    if (loading[src]) return loading[src];
    return (loading[src] = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = src; s.onload = ok;
      s.onerror = function () { delete loading[src]; no(new Error(src)); }; document.head.appendChild(s);
    }));
  }
  // the catalogue file's runs ('c: Name, Name #RRGGBB #RRGGBB | u: ...'), numbered the way cosmetics.js numbers them
  function runs(list) {
    var out = [];
    String(list).split('|').forEach(function (run) {
      var m = /^\s*([curel])\s*:([\s\S]*)$/.exec(run); if (!m) return;
      m[2].split(',').forEach(function (raw) { var n = raw.replace(/#[0-9A-Fa-f]{6}\b/g, '').replace(/\s+/g, ' ').trim(); if (n) out.push({ name: n, rarity: RUN[m[1]] }); });
    });
    return out;
  }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  function css() {
    if (document.getElementById('lkCss')) return;
    var st = el('style'); st.id = 'lkCss'; st.textContent = [
      '.lk{--lk-bg:rgba(9,13,24,.86);--lk-panel:#161d2e;--lk-tile:#1f283c;--lk-ink:#f4f1ea;--lk-dim:#b3bac8;--lk-line:rgba(255,255,255,.16);--lk-acc:#e8c46a;--lk-acc-ink:#1d1a10;--lk-stage:radial-gradient(circle at 50% 38%,#3a4763,#161d2e 78%);--lk-title:inherit;--lk-font:system-ui,sans-serif;--lk-r:10px;',
      'position:fixed;inset:0;z-index:70;background:var(--lk-bg);color:var(--lk-ink);font-family:var(--lk-font);font-size:15px;line-height:1.4;display:flex;align-items:center;justify-content:center;text-align:left;',
      'padding:max(16px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))}',
      '.lk[hidden]{display:none!important}.lk *{box-sizing:border-box}.lk [hidden]{display:none!important}',
      '.lk-card{width:min(1080px,100%);height:min(680px,100%);display:grid;grid-template:auto minmax(0,1fr)/minmax(250px,36%) minmax(0,1fr);gap:12px 18px;background:var(--lk-panel);border:1px solid var(--lk-line);border-radius:calc(var(--lk-r) + 4px);padding:16px 18px}',
      '.lk-head{grid-column:1/-1;display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap}.lk-head h2{margin:0;font-family:var(--lk-title);font-size:28px;line-height:1.1;color:inherit}',
      '.lk button,.lk a.lk-b{font:600 15px/1.2 var(--lk-font);color:var(--lk-ink);cursor:pointer;letter-spacing:normal;text-transform:none;text-shadow:none}',
      '.lk-b{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:9px 18px;background:transparent;border:1px solid var(--lk-line);border-radius:var(--lk-r);text-decoration:none}.lk-b:hover{border-color:var(--lk-ink)}',
      '.lk .lk-go{background:var(--lk-acc);border-color:var(--lk-acc);color:var(--lk-acc-ink)}.lk-b:disabled{opacity:.55;cursor:default}',
      '.lk-tabs{display:flex;gap:6px;flex-wrap:wrap}.lk-tabs button{min-height:40px;padding:7px 14px;background:transparent;border:1px solid var(--lk-line);border-radius:var(--lk-r)}.lk .lk-tabs button[aria-selected=true]{background:var(--lk-acc);color:var(--lk-acc-ink);border-color:var(--lk-acc)}',
      '.lk-x{margin-left:auto}',
      '.lk-left{display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0}',
      '.lk-stage{position:relative;flex:1 1 0;min-height:110px;border-radius:var(--lk-r);background:var(--lk-stage);overflow:hidden;touch-action:none;cursor:grab}.lk-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}',
      '.lk-tag{position:absolute;left:10px;top:10px;padding:3px 10px;border-radius:99px;background:rgba(0,0,0,.55);color:#fff;font-size:13px;font-weight:600}',
      '.lk-info{flex:0 0 auto;display:flex;flex-direction:column;gap:6px;min-height:150px}.lk-nm{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.lk-nm b{font-size:19px;line-height:1.2}.lk-nm i{font-style:normal;font-size:13px;font-weight:600;color:var(--rc)}',
      '.lk-info p{margin:0;color:var(--lk-dim)}.lk-info .lk-ask{color:var(--lk-ink);font-weight:600}.lk-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}.lk-err{color:#ffb0a4!important}',
      '.lk-bar{height:6px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden}.lk-bar i{display:block;height:100%;background:var(--lk-acc)}',
      '.lk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(124px,1fr));gap:10px;align-content:start;overflow:auto;min-height:0;padding:3px;margin:-3px;scrollbar-width:thin;scrollbar-color:var(--lk-line) transparent}',
      '.lk .lk-t{display:flex;flex-direction:column;gap:2px;padding:6px 6px 9px;background:var(--lk-tile);border:2px solid transparent;border-radius:var(--lk-r);text-align:left;font-size:14px}.lk-t canvas{width:100%;aspect-ratio:1;display:block;border-radius:calc(var(--lk-r) - 4px);background:var(--lk-stage);margin-bottom:5px}',
      '.lk-t span{padding:0 4px;line-height:1.25}.lk-t small{padding:0 4px;font-size:13px;font-weight:500;color:var(--lk-dim)}.lk-t span::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--rc);margin-right:6px}.lk-t.pl span::before{display:none}',
      '.lk-t:hover{border-color:var(--lk-line)}.lk .lk-t[aria-pressed=true]{border-color:var(--lk-acc)}.lk-t.worn small{color:var(--lk-acc);font-weight:600}',
      '.lk button:focus-visible,.lk a:focus-visible,.padnav .lk button:focus,.padnav .lk a:focus{outline:2px solid var(--lk-ink);outline-offset:2px}',
      '.lk-note{position:relative;z-index:1;display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;justify-content:center;margin:10px 0;padding:8px 10px 8px 14px;border:1px solid rgba(255,255,255,.22);border-radius:10px;font:600 14px/1.35 system-ui,sans-serif;color:#f4f1ea;background:rgba(12,17,30,.78);pointer-events:auto}',
      '.lk-note[hidden]{display:none!important}.lk-note button{font:600 14px/1.2 system-ui,sans-serif;color:inherit;background:transparent;border:1px solid rgba(255,255,255,.3);border-radius:8px;min-height:40px;min-width:40px;padding:6px 12px;cursor:pointer}',
      '@media (max-width:640px) and (min-height:481px),(max-width:640px) and (orientation:portrait){.lk{padding:max(8px,env(safe-area-inset-top)) 8px max(8px,env(safe-area-inset-bottom))}.lk-card{height:100%;grid-template:auto auto minmax(0,1fr)/minmax(0,1fr);gap:10px;padding:12px}.lk-head h2{font-size:23px;flex:1}.lk-x{margin:0}.lk-tabs{order:3;flex:1 0 100%;flex-wrap:nowrap;gap:5px}.lk .lk-tabs button{flex:1 1 auto;padding:7px 6px;font-size:14px}.lk-stage{flex:0 0 auto;height:clamp(64px,46vh - 160px,300px);min-height:0}.lk-info{min-height:112px;max-height:38vh;overflow:auto}.lk-grid{grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:8px}}',
      '@media (max-height:480px) and (orientation:landscape){.lk{padding-top:8px;padding-bottom:8px}.lk-card{height:100%;padding:8px 12px;gap:8px 14px;grid-template-columns:minmax(0,40%) minmax(0,1fr)}.lk-head h2{font-size:21px}.lk-left{gap:8px}.lk-info{min-height:0;max-height:62%;overflow:auto;gap:3px;font-size:14px}.lk-stage{min-height:70px}.lk-nm b{font-size:16px}.lk-tabs button{min-height:40px}.lk-b{min-height:40px;padding:7px 14px}.lk-grid{grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:7px}}',
      '@media (max-height:480px) and (max-width:620px) and (orientation:landscape){.lk-tabs button{padding:7px 9px;font-size:14px}.lk-head{gap:8px}.lk-x{padding:7px 10px}}'
    ].join('\n'); document.head.appendChild(st);
  }

  function create(cfg) {
    var CAP = window.BackRoomCaptains || null;
    var q = window.BACKROOM_CATALOG, def = Array.isArray(q) ? q.filter(function (d) { return d.game === cfg.game; })[0] : null;
    if (!def) throw new Error('lockerkit: load shop/catalog/' + cfg.game + '.js before this file');
    var L = window.BackRoomLang; if (L && L.add) { L.add(ES); if (cfg.es) L.add(cfg.es); }

    // ---------------- the looks: ITEMS[slot][number] ----------------
    var SLOT = {}, KEYS = {}, ITEMS = {}, ORDER = {};
    cfg.slots.forEach(function (s) {
      SLOT[s.id] = s; KEYS[s.key] = s.id; ITEMS[s.id] = {}; ORDER[s.id] = [];
      var c = def.slots.filter(function (x) { return x[0] === s.id; })[0];
      if (c) runs(c[2]).forEach(function (r, i) {
        var no = (c[3] || 1) + i;
        put({ slot: s.id, no: no, id: def.prefix + '-' + s.id + '-' + slug(r.name), name: r.name, rarity: r.rarity, desc: ((cfg.desc || {})[s.id] || [])[i] || '' });
      });
    });
    (cfg.earned || []).forEach(function (e) { if (e.no < FIRST_EARNED) throw new Error('lockerkit: earned looks are numbered from ' + FIRST_EARNED); put(Object.assign({ earn: true }, e)); });
    function put(it) { if (ITEMS[it.slot][it.no]) throw new Error('lockerkit: two looks are ' + it.slot + ' ' + it.no); ITEMS[it.slot][it.no] = it; ORDER[it.slot].push(it); }
    function empty() { var k = {}; cfg.slots.forEach(function (s) { k[s.id] = 0; }); return k; }
    function parse(w) {
      var k = empty();
      if (typeof w !== 'string' || w.length > 40 || !/^([a-z][0-9]{1,3})*$/.test(w)) return k;
      w.replace(/([a-z])([0-9]{1,3})/g, function (m, l, n) { var s = KEYS[l]; if (s && ITEMS[s][+n]) k[s] = +n; return m; });
      return k;
    }
    function wireOf(k) { return cfg.slots.map(function (s) { return k[s.id] && ITEMS[s.id][k[s.id]] ? s.key + k[s.id] : ''; }).join(''); }

    // ---------------- saved in this browser ----------------
    function obj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
    function strs(v) { return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string'; }) : []; }
    function read() {
      var o = null; try { o = JSON.parse(localStorage.getItem(cfg.store) || 'null'); } catch (e) {}
      if (!obj(o) || o.v !== 1) o = {};
      return { v: 1, w: typeof o.w === 'string' ? o.w : '', e: strs(o.e), c: obj(o.c) ? o.c : {}, n: strs(o.n), q: o.q ? 1 : 0 };
    }
    var S = read();
    function save() { try { localStorage.setItem(cfg.store, JSON.stringify(S)); } catch (e) {} }
    function tag(it) { return SLOT[it.slot].key + it.no; }
    function counter(name) { var n = S.c[name]; return typeof n === 'number' && n > 0 && isFinite(n) ? n : 0; }
    function count(name, n) { S = read(); S.c[name] = counter(name) + (n == null ? 1 : n); save(); sync(); }
    function best(name, n) { S = read(); if (n > counter(name)) { S.c[name] = n; save(); sync(); } }
    function far(it) { var n = 0; try { n = +it.at() || 0; } catch (e) {} return Math.max(0, Math.min(it.of || 1, n)); }
    function isEarned(it) { return S.e.indexOf(tag(it)) >= 0; }
    // looks whose work is done become earned, for good
    function sync() {
      var got = false;
      (cfg.earned || []).forEach(function (e) { var it = ITEMS[e.slot][e.no]; if (!isEarned(it) && far(it) >= (it.of || 1)) { S.e.push(tag(it)); got = true; } });
      if (got) { save(); refresh(); }
      return got;
    }

    // ---------------- who may see it, and what they own ----------------
    var cos = function () { return window.BackRoomCosmetics || null; }, wal = function () { return window.BackRoomWallet || null; };
    function free() { return !!CAP && (CAP.captain() || CAP.test('locker', cfg.game + ':locker')); }     // the captains, and the test switch: everything, free
    function shop() { var C = cos(); return !!(def.live && C && C.on && C.on()); }
    function on() { return free() || shop(); }
    function owns(it) {
      if (free()) return true;
      if (it.earn) return isEarned(it);
      if (!shop()) return false;
      try { return cos().owned().items.indexOf(it.id) >= 0; } catch (e) { return false; }
    }
    function worn() {
      var k = parse(S.w), ok = on();
      cfg.slots.forEach(function (s) { if (k[s.id] && !(ok && owns(ITEMS[s.id][k[s.id]]))) k[s.id] = 0; });
      return k;
    }
    var last = null, btn = null;
    function refresh() {
      var k = worn(), w = wireOf(k);
      if (w !== last) { last = w; if (cfg.changed) cfg.changed(k); }
      if (on() && !btn && cfg.button) btn = cfg.button(open) || null;
      if (!on()) { if (btn) { btn.remove(); btn = null; } if (note) dropNote(); if (isOpen()) close(); }
      if (isOpen()) draw();
    }
    // the item names' prices and what is owned: fetched only for someone who may see the Locker, or once the shop is live
    function wake() {
      if (free() || def.live) load1();
      refresh();
    }
    var woke = null;
    function load1() {
      return woke || (woke = (cos() ? Promise.resolve() : load(BASE + 'cosmetics.js')).then(function () { return wal() ? null : load(BASE + 'wallet.js'); }).then(refresh, function () { woke = null; }));
    }
    function wear(slot, no) {
      no = no | 0; if (!on() || !SLOT[slot]) return false;
      if (no && !(ITEMS[slot][no] && owns(ITEMS[slot][no]))) return false;
      S = read(); var k = parse(S.w); k[slot] = no; S.w = wireOf(k); save(); refresh(); return true;
    }

    // ---------------- prices, always in emeralds ----------------
    function mangos(it) { var C = cos(); try { return C.itemPrice(C.GAME_ITEMS_BY_ID[it.id] || C.SOON_BY_ID[it.id]); } catch (e) { return null; } }
    function usd(it) { var C = cos(); try { return C.priceUsd(C.GAME_ITEMS_BY_ID[it.id] || C.SOON_BY_ID[it.id]); } catch (e) { return null; } }
    function money(m) {
      if (m == null) return '…';
      var e = Math.floor(m / 17), r = m % 17, a = [];
      if (e) a.push(e === 1 ? T('1 emerald') : T('{n} emeralds', { n: e })); if (r || !e) a.push(T('{n} mangos', { n: r }));
      return a.join(' + ');
    }

    // ---------------- the screen ----------------
    var ui = null, tab = cfg.slots[0].id, sel = 0, ask = false, busy = false, err = '', yaw = 0, turned = 0, spin = true, R = null, V = null, raf = 0, lastT = 0, back = null, thumbs = {}, queue = [], shown = '', sized = '';
    function isOpen() { return !!ui && !ui.root.hidden; }
    function build() {
      if (ui) return ui; css();
      var r = el('section', 'lk screen'); r.classList.toggle('screen', !!cfg.show); r.id = 'locker'; r.hidden = true; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Locker');
      Object.keys(cfg.theme || {}).forEach(function (k) { r.style.setProperty('--lk-' + k, cfg.theme[k]); });
      var card = el('div', 'lk-card'), head = el('div', 'lk-head'), tabs = el('div', 'lk-tabs'), x = el('button', 'lk-b lk-x', 'Done'), left = el('div', 'lk-left'), stage = el('div', 'lk-stage'), cv = el('canvas'), tg = el('div', 'lk-tag'), info = el('div', 'lk-info'), grid = el('div', 'lk-grid');
      x.id = 'lockerDone'; tabs.setAttribute('role', 'tablist'); info.setAttribute('aria-live', 'polite'); cv.setAttribute('aria-hidden', 'true'); grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', 'Looks');
      head.append(el('h2', '', 'Locker'), tabs, x); stage.append(cv, tg); left.append(stage, info); card.append(head, left, grid); r.appendChild(card); document.body.appendChild(r);
      cfg.slots.forEach(function (s) { var b = el('button', '', s.label); b.setAttribute('role', 'tab'); b.dataset.slot = s.id; b.onclick = function () { pick(s.id, worn()[s.id]); }; tabs.appendChild(b); });
      x.onclick = close;
      r.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (ask) { ask = false; draw(); focusBuy(); } else close(); return; }
        if (e.key === 'Tab') { var f = Array.prototype.filter.call(r.querySelectorAll('button,a'), function (b) { return !b.disabled && b.offsetParent !== null; }), i = f.indexOf(document.activeElement);
          if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
        if (!cfg.show) e.stopPropagation();     // (a game with its own menu keys moves between these controls itself)
      });
      ['keyup', 'pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'wheel', 'click'].forEach(function (n) { r.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
      var drag = null;
      stage.addEventListener('pointerdown', function (e) { drag = e.clientX; spin = false; try { stage.setPointerCapture(e.pointerId); } catch (_) {} });
      stage.addEventListener('pointermove', function (e) { if (drag == null) return; yaw += (e.clientX - drag) * 0.012; drag = e.clientX; });
      ['pointerup', 'pointercancel'].forEach(function (n) { stage.addEventListener(n, function () { drag = null; }); });
      return (ui = { root: r, tabs: tabs, stage: stage, cv: cv, tag: tg, info: info, grid: grid, done: x });
    }
    function open() {
      if (!on()) return; build(); back = document.activeElement; ask = false; err = ''; spin = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); yaw = (cfg.stage && cfg.stage.thumbYaw) || 0; turned = 0;
      sel = worn()[tab]; shown = '';
      if (cfg.show) cfg.show(ui.root); else ui.root.hidden = false;
      load1(); draw(); gridDraw(); ui.done.focus({ preventScroll: true });
      lastT = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    }
    function close() {
      if (!isOpen()) return; cancelAnimationFrame(raf); ask = false;
      if (cfg.hide) cfg.hide(ui.root); ui.root.hidden = true;
      // the preview's graphics memory goes back at once; the thumbnails are plain pictures and stay
      if (R) { if (cfg.stage.free) cfg.stage.free(); R.dispose(); if (R.forceContextLoss) R.forceContextLoss(); R = V = null; var n = el('canvas'); n.setAttribute('aria-hidden', 'true'); ui.cv.replaceWith(n); ui.cv = n; }
      if (back && back.isConnected && back.focus) back.focus({ preventScroll: true });
    }
    function pick(slot, no) {
      if (busy) return; var moved = slot !== tab; tab = slot; sel = no | 0; turned = 0; ask = false; err = '';
      if (!sel || owns(ITEMS[slot][sel])) wear(slot, sel);
      draw(); if (moved) gridDraw();
    }
    function status(it) {
      if (worn()[it.slot] === it.no) return T('Wearing');
      if (it.earn) return isEarned(it) ? T('Earned') : (it.of > 1 ? T('{a} of {b}', { a: Math.floor(far(it)), b: it.of }) : T('Not earned')) ;
      if (!free() && owns(it)) return T('Yours');
      return money(mangos(it));
    }
    function gridDraw() {
      var g = ui.grid, w = worn(); g.textContent = ''; g.scrollTop = 0;
      [null].concat(ORDER[tab]).forEach(function (it) {
        var no = it ? it.no : 0, b = el('button', 'lk-t' + (it ? '' : ' pl')), c = el('canvas'), nm = el('span', '', it ? it.name : SLOT[tab].plain || 'Plain'), sm = el('small');
        c.width = c.height = 160; b.dataset.no = no; b.append(c, nm, sm); if (it) b.style.setProperty('--rc', RAR[it.rarity][1]);
        b.onclick = function () { pick(tab, no); }; g.appendChild(b); paint(tab, no, c);
      });
      marks();
    }
    function marks() {
      var w = worn();
      Array.prototype.forEach.call(ui.grid.children, function (b) {
        var no = +b.dataset.no, it = no ? ITEMS[tab][no] : null; b.setAttribute('aria-pressed', String(no === sel)); b.classList.toggle('worn', w[tab] === no);
        b.lastChild.textContent = it ? status(it) : (w[tab] ? '' : T('Wearing'));
      });
    }
    function line(cls, text) { var p = el('p', cls, text); ui.info.appendChild(p); return p; }
    function draw() {
      if (!isOpen()) return;
      Array.prototype.forEach.call(ui.tabs.children, function (b) { b.setAttribute('aria-selected', String(b.dataset.slot === tab)); });
      var it = sel ? ITEMS[tab][sel] : null, w = worn(), I = ui.info, had = I.contains(document.activeElement);
      I.textContent = ''; ui.tag.textContent = w[tab] === sel ? T('Wearing') : T('Trying on');
      var nm = el('div', 'lk-nm'); nm.appendChild(el('b', '', it ? it.name : SLOT[tab].plain || 'Plain')); if (it) { var i = el('i', '', RAR[it.rarity][0]); i.style.setProperty('--rc', RAR[it.rarity][1]); nm.appendChild(i); } I.appendChild(nm);
      line('', it ? it.desc : SLOT[tab].plainDesc || '');
      if (it && free()) line('', it.earn ? T('Captains wear everything free. Players will earn it: {how}', { how: T(it.how) }) : T('Captains wear everything free. Players will pay {p}.', { p: money(mangos(it)) }));
      else if (it && it.earn && !isEarned(it)) {
        line('', T('To earn it: {how}', { how: T(it.how) }));
        if (it.of > 1) { var bar = el('div', 'lk-bar'), f = el('i'); f.style.width = Math.round(far(it) / it.of * 100) + '%'; bar.appendChild(f); I.appendChild(bar); line('', T('{a} of {b}', { a: Math.floor(far(it)), b: it.of })); }
      } else if (it && !owns(it)) sale(it);
      else if (!it) line('', T('Only how it looks changes, never how it plays.'));
      if (err) line('lk-err', err);
      if (had && !I.contains(document.activeElement)) focusBuy();
      marks(); dressStage();
    }
    function focusBuy() { var b = ui.info.querySelector('button:not(:disabled),a') || ui.done; b.focus({ preventScroll: true }); }
    // Buying: the price, then the question, then the purchase. The "yes" is off for half a second after the question
    // appears, so a double tap on the price can't buy.
    function sale(it) {
      var W = wal(), p = mangos(it), d = usd(it), row = el('div', 'lk-row');
      if (p == null || !W) return;
      if (W.server && W.server() && W.signedIn && W.signedIn() === false) { line('', T('{p} (about ${d})', { p: money(p), d: d.toFixed(2) })); line('', T('Buying needs a Google sign-in. Sign in on the shop page.')); row.appendChild(shopLink('Go to the shop')); ui.info.appendChild(row); return; }
      var have = W.balance(), all = W.unlimited && W.unlimited();
      if (!ask) {
        line('', T('{p} (about ${d})', { p: money(p), d: d.toFixed(2) }));
        if (!all && have < p) { line('', T('You need {p} more.', { p: money(p - have) })); row.appendChild(shopLink('Get emeralds')); }
        else { var b = el('button', 'lk-b lk-go', T('Buy for {p}', { p: money(p) })); b.id = 'lockerBuy'; b.onclick = function () { ask = true; err = ''; draw(); }; row.appendChild(b); }
        ui.info.appendChild(row); return;
      }
      line('lk-ask', T('Buy {name} for {p}?', { name: T(it.name), p: money(p) })); if (!all) line('', T('You have {p}.', { p: money(have) }));
      var no = el('button', 'lk-b', 'Not now'), yes = el('button', 'lk-b lk-go', busy ? 'Buying…' : 'Buy it'); no.id = 'lockerNo'; yes.id = 'lockerYes'; no.disabled = busy; yes.disabled = true;
      if (!busy) setTimeout(function () { yes.disabled = false; }, 500);
      no.onclick = function () { ask = false; draw(); }; yes.onclick = function () { buy(it); }; row.append(no, yes); ui.info.appendChild(row);
    }
    function shopLink(t) { var a = el('a', 'lk-b', t); a.href = BASE + 'shop/'; a.target = '_blank'; a.rel = 'noopener'; return a; }
    function buy(it) {
      if (busy) return; busy = true; err = ''; draw();
      var r; try { r = cos().buy('item:' + it.id); } catch (e) { r = null; }
      Promise.resolve(r).then(function (a) { return a; }, function () { return null; }).then(function (a) {
        busy = false; ask = false;
        if (a && (a.ok || a.reason === 'owned')) wear(it.slot, it.no);
        else err = a && a.reason === 'price' ? T('The price has just changed. Have another look.') : a && a.reason === 'signin' ? T('Buying needs a Google sign-in. Sign in on the shop page.') : a && a.reason === 'funds' ? '' : T('That didn’t work, and nothing was taken. Try again in a minute.');
        draw();
      });
    }

    // ---------------- the preview ----------------
    function stageUp() {
      if (R || !cfg.stage) return !!R;
      try {
        sized = ''; V = cfg.THREE(); R = new V.WebGLRenderer({ canvas: ui.cv, alpha: true, antialias: true, preserveDrawingBuffer: true });
        R.setClearColor(0, 0); cfg.stage.setup(R); shown = '';
      } catch (e) { try { console.error(e); } catch (_) {} R = null; cfg.stage = null; }
      return !!R;
    }
    function looks() { var k = worn(); k[tab] = sel; return k; }
    function dressStage(force) { if (!R) return; var k = looks(), key = tab + wireOf(k); if (force || key !== shown) { shown = key; cfg.stage.show(k, tab); } }
    function paint(slot, no, c) {
      var key = slot + no, g = c.getContext('2d');
      if (thumbs[key]) { g.drawImage(thumbs[key], 0, 0); return; }
      queue.push([slot, no, c]);
    }
    function loop(t) {
      if (!isOpen()) return; raf = requestAnimationFrame(loop);
      var dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0; lastT = t; if (!stageUp()) { queue.length = 0; return; }
      // one thumbnail a frame, drawn by the same code on the same canvas just before the big picture
      var q1 = null; while (queue.length && !q1) { q1 = queue.shift(); if (!q1[2].isConnected) q1 = null; }
      if (q1) {
        var k = empty(); k[q1[0]] = q1[1]; R.setPixelRatio(1); R.setSize(160, 160, false); cfg.stage.show(k, q1[0]); cfg.stage.draw(R, q1[0], cfg.stage.thumbYaw || 0, 1, true);
        var c = el('canvas'); c.width = c.height = 160; c.getContext('2d').drawImage(ui.cv, 0, 0, 160, 160); sized = ''; thumbs[q1[0] + q1[1]] = c; q1[2].getContext('2d').drawImage(c, 0, 0); dressStage(true);
      }
      var w = ui.stage.clientWidth, h = ui.stage.clientHeight, pr = Math.min(2, window.devicePixelRatio || 1); if (!w || !h) return;
      // (what was asked for, not the canvas's own size: on a slow computer autores.js makes that smaller, for the small pictures too)
      if (sized !== w + 'x' + h + 'x' + pr) { sized = w + 'x' + h + 'x' + pr; R.setPixelRatio(pr); R.setSize(w, h, false); }
      dressStage(); if (spin) { var sw = cfg.stage.sway && cfg.stage.sway[tab]; turned += dt; yaw = (cfg.stage.thumbYaw || 0) + (sw ? sw * Math.sin(turned * 0.7) : turned * 0.5); } cfg.stage.draw(R, tab, yaw, w / h, false);
    }

    // ---------------- the results screen ----------------
    var note = null;
    function dropNote() { if (note) { note.remove(); note = null; } }
    function putNote(host, text, act, go, no) {
      css(); dropNote(); note = el('div', 'lk-note'); note.setAttribute('role', 'status'); var b = el('button', '', act), x = el('button', '', '×'); x.setAttribute('aria-label', 'Dismiss');
      b.onclick = function () { dropNote(); go(); }; x.onclick = function () { dropNote(); if (no) no(); }; note.append(el('span', '', text), b, x); host.appendChild(note);
    }
    function won(host) {
      count('wins'); dropNote(); if (!on() || !host) return;
      var fresh = S.e.filter(function (x) { return S.n.indexOf(x) < 0; }), it = null;
      if (fresh.length) { var f = fresh[fresh.length - 1], s = KEYS[f[0]]; it = s && ITEMS[s][+f.slice(1)]; S.n = S.e.slice(); save(); }
      if (it) putNote(host, T('New look earned: {name}', { name: T(it.name) }), 'Wear it', function () { wear(it.slot, it.no); });
      else if (counter('wins') >= 3 && !S.q) { S.q = 1; save(); putNote(host, T('There are other looks to try in the Locker.'), 'Open Locker', open); }   // once, ever
    }

    document.addEventListener('backroom:wallet', refresh); document.addEventListener('backroom:cosmetics', refresh); document.addEventListener('backroom:prices', refresh);
    document.addEventListener('backroom:lang', function () { if (isOpen()) { draw(); marks(); } });
    window.addEventListener('storage', function (e) { if (e.key === cfg.store) { S = read(); refresh(); } });
    if (CAP) { CAP.onChange(wake); CAP.ready.then(wake); }
    sync(); setTimeout(wake, 0);

    var kit = { on: on, worn: worn, wire: function () { return wireOf(worn()); }, parse: parse, wireOf: wireOf, wear: wear, count: count, best: best, counter: counter, won: won, lost: dropNote, sync: sync, open: open, close: close, items: ORDER, cfg: cfg, live: !!def.live };
    if (navigator.webdriver) { (window.__lockers = window.__lockers || {})[cfg.game] = kit; Object.assign(kit, { pick: pick, isOpen: isOpen, owns: owns, state: function () { return JSON.parse(JSON.stringify(S)); }, busyThumbs: function () { return queue.length; }, turn: function (y) { yaw = y; spin = false; } }); }
    return kit;
  }
  window.BackRoomLockerKit = { create: create, FIRST_EARNED: FIRST_EARNED };
})();
