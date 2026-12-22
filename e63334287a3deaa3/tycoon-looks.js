/*
 * Tycoon looks: the clothes, pets and paint of Idle Woodshop Tycoon, Idle Mine Tycoon and Idle Garage Tycoon, and the
 * Looks part of the shop panel (tycoon-shop.js) where they are tried on, put on and bought. LOOKS ONLY: nothing here is
 * read by a game's economy, and a look never changes what anything earns.
 *
 * WHO SEES THEM. tycoon-shop.js fetches this file, and the game's own js/looks.js, only when its shop is open to this
 * player AND the game's looks are on sale (`live: true` in shop/catalog/<game>.js) or the player is a captain. For everyone
 * else neither file is fetched and the game looks as it always did. So putting a game's looks on sale is one step: add
 * `live: true` to its catalogue file, run  node e63334287a3deaa3/shop/tools/server-data.js  and commit what it writes.
 *
 * A LOOK is { id, slot, name, desc, c: [colour, colour], ... } in the game's js/looks.js, plus whatever that file needs to draw
 * it. Two kinds:
 *   for sale   its id is an item of shop/catalog/<game>.js ('hw-worker-green-overalls'), which gives its rarity and price
 *              (cosmetics.js itemPrice, live prices too); the account owns it (the wallet's `owned`).
 *   earned     it has `earn: { txt, v, done(core) }` and an id with no price ('hw-worker-camp-founder'): doing what txt says
 *              gives it, for good. It is never sold. About a quarter of each game's looks are these.
 * Captains own them all, unless they switched their free passes off for the game (captains.js perksOn).
 *
 *   TycoonLooks.register({ game, slots: [[slot, label, icon]], looks: [...], apply: fn(worn), clear: [a, b] })   called by js/looks.js.
 *       apply gets { slot: look or null } whenever what is worn changes, trying on included, and draws it.
 *       clear: two selectors for what the "Trying on" bar must not cover (place below): a, the controls and buttons, never;
 *       b, words on the screen, whenever there is room for that.
 *   TycoonLooks.wear(id) / .takeOff(slot) / .tryOn(id) / .stopTry() / .worn() / .owns(id)
 *
 * What is worn and which looks were earned are kept in this browser: localStorage 'tycoonlooks:v1'
 * { worn: { game: { slot: id } }, earned: { id: 1 } }. Trying on is never saved, and ends by itself after a minute.
 */
(function () {
  'use strict';
  if (window.TycoonLooks) return;
  var KEY = 'tycoonlooks:v1', TRY = 60000;
  var H = null;                // the shop's side: see tycoon-shop.js looksHost()
  var R = null, BY = {};       // what the game registered, and its looks by id
  var trying = '', tryT = 0, sure = false, askT = 0, bar = null, placeT = 0, last = '';

  function load() { var o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} o = o && typeof o === 'object' ? o : {}; ['worn', 'earned'].forEach(function (k) { if (!o[k] || typeof o[k] !== 'object') o[k] = {}; }); return o; }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function done(l) { if (load().earned[l.id]) return true; try { return !!l.earn.done(H.core); } catch (e) { return false; } }
  function owns(id) { var l = BY[id]; return !!l && (H.all() || (l.earn ? done(l) : H.has(id))); }
  function worn() {
    var w = load().worn[R.game] || {}, out = {};
    R.slots.forEach(function (s) { var l = BY[w[s[0]]]; out[s[0]] = l && l.slot === s[0] && H.on() && owns(l.id) ? l : null; });
    if (trying && H.on()) out[BY[trying].slot] = BY[trying];
    return out;
  }
  function apply(force) {
    if (!R) return;
    var w = worn(), k = R.slots.map(function (s) { return w[s[0]] ? w[s[0]].id : ''; }).join('|');
    if (k === last && !force) return;
    last = k; try { R.apply(w); } catch (e) { if (window.console) console.error(e); }
  }
  function put(slot, id) { var o = load(), g = o.worn[R.game] || (o.worn[R.game] = {}); if (id) g[slot] = id; else delete g[slot]; save(o); apply(); }
  function wear(id) { if (!owns(id)) return false; stopTry(true); put(BY[id].slot, id); return true; }
  function takeOff(slot) { stopTry(true); put(slot, ''); }

  // ---------------------------------------------------------------- trying on: the shop closes, the look is on in the live game
  // for a minute, and a small bar says what it is, with its price (tap twice to buy), the way back and a way out.
  function tryOn(id) {
    if (!BY[id] || !H.on()) return false;
    stopTry(true); trying = id; sure = false; H.close(); apply(); drawBar();
    clearTimeout(tryT); tryT = setTimeout(function () { stopTry(); }, TRY);
    return true;
  }
  function stopTry(quiet) { if (!trying) return; trying = ''; sure = false; clearTimeout(tryT); if (bar) { bar.remove(); bar = null; clearInterval(placeT); } if (!quiet) apply(); }
  function swatch(l, cls) { return '<i class="' + (cls || 'tl-sw') + '" style="background:linear-gradient(135deg,' + l.c[0] + ' 0 50%,' + l.c[1] + ' 50%)">' + H.svg(slotOf(l)[2], 'tl-ic') + '</i>'; }
  function slotOf(l) { return R.slots.filter(function (s) { return s[0] === l.slot; })[0]; }
  function earnTxt(l) { return H.L(l.earn.txt, l.earn.v); }
  function drawBar() {
    var l = BY[trying], L = H.L, e = H.esc; css();
    if (!bar) {
      bar = document.createElement('div'); bar.className = 'tl-bar'; bar.setAttribute('data-no-ad-refresh', ''); document.body.appendChild(bar); placeT = setInterval(place, 250);
      ['pointerdown', 'mousedown', 'touchstart'].forEach(function (t) { bar.addEventListener(t, function (ev) { ev.stopPropagation(); }, { passive: true }); });
      bar.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-t]'), id = trying; if (!b || !id) return;
        var a = b.getAttribute('data-t');
        if (a === 'x') return stopTry();
        if (a === 'shop') { stopTry(); H.open('look:' + id); return; }
        if (a === 'wear') { wear(id); return; }
        if (a === 'buy') { if (!sure) { sure = true; drawBar(); clearTimeout(askT); askT = setTimeout(function () { if (sure) { sure = false; if (trying) drawBar(); } }, 4000); return; } sure = false; stopTry(); H.open('look:' + id); H.buy(id, price(l)); }
      });
    }
    var p = price(l), mine = owns(l.id);
    bar.innerHTML = swatch(l) + '<span><small>' + e(L(mine ? 'Wearing' : 'Trying on')) + '</small><b>' + e(L(l.name)) + '</b></span>' +
      (mine ? '<button type="button" class="tl-b" data-t="wear">' + e(L('Keep it on')) + '</button>'
        : l.earn ? '<em>' + e(earnTxt(l)) + '</em>'
          : p ? '<button type="button" class="tl-b' + (sure ? ' sure' : '') + '" data-t="buy">' + e(sure ? H.sure(H.words(p)) : H.chip(p)) + '</button>' : '') +
      (sure ? '' : '<button type="button" class="tl-b alt" data-t="shop">' + e(L('Shop')) + '</button>') + '<button type="button" class="tl-x" data-t="x" aria-label="' + e(L('Take it off')) + '">&times;</button>'; place(true);
  }
  /* The bar goes where the game's own controls are not: a player has to be able to walk about in what they try on. It
     looks at where they are now (R.clear), takes the free spot nearest its usual place low in the middle, narrower if it
     must, and stays there until something moves under it. A menu over the whole screen is not in the way: it is over it. */
  function rectsOf(sel) {
    var out = []; if (sel) document.querySelectorAll(sel).forEach(function (el) {
      if (bar.contains(el) || !el.getClientRects().length) return; var b = el.getBoundingClientRect(), c = getComputedStyle(el);
      if (b.width > 1 && b.height > 1 && b.width * b.height < innerWidth * innerHeight * 0.7 && c.visibility !== 'hidden' && c.display !== 'none') out.push([b.left, b.top, b.right, b.bottom]);
    });
    return out;
  }
  function free(list, x, y, w, h, gap) { return !list.some(function (o) { return x < o[2] + gap && x + w > o[0] - gap && y < o[3] + gap && y + h > o[1] - gap; }); }
  function spot(list, w, h, box, ty) {
    var GAP = 8, best = null;
    for (var y = box[3] - h; y >= box[1]; y -= 4) {
      var xs = [innerWidth / 2 - w / 2]; list.forEach(function (o) { xs.push(o[2] + GAP, o[0] - GAP - w); });
      xs.forEach(function (x) {
        x = Math.round(Math.max(box[0], Math.min(box[2] - w, x))); if (!free(list, x, y, w, h, GAP - 1)) return;
        var c = Math.abs(y - ty) + Math.abs(x + w / 2 - innerWidth / 2) * 0.4 + (y < innerHeight * 0.68 && y + h > innerHeight * 0.4 ? 400 : 0);   // (not over the player, in the middle)
        if (!best || c < best.c) best = { x: x, y: y, c: c };
      });
    }
    return best;
  }
  function place(fresh) {
    if (!bar || !R) return;
    var cs = getComputedStyle(bar), px = function (k) { return parseFloat(cs.getPropertyValue(k)) || 0; }, clear = R.clear || [], hard = rectsOf(clear[0]), all = hard.concat(rectsOf(clear[1]));
    var box = [8 + px('--tl-l'), 8 + px('--tl-t'), innerWidth - 8 - px('--tl-r'), innerHeight - 8 - px('--tl-b')], b = bar.getBoundingClientRect();
    if (fresh !== true && bar.style.visibility !== 'hidden' && b.left >= box[0] - 1 && b.right <= box[2] + 1 && b.bottom <= box[3] + 1 && free(all, b.left, b.top, b.width, b.height, 4)) return;
    var best = null, wide = box[2] - box[0], widths = [Math.min(560, wide), 340, 300, 260, 220];
    [all, hard].forEach(function (list) {
      if (best) return;
      widths.forEach(function (mw, i) {
        if (mw > wide) return; bar.style.maxWidth = mw + 'px'; bar.style.left = bar.style.top = '0px'; b = bar.getBoundingClientRect(); if (b.width > mw + 1 || bar.scrollWidth > bar.clientWidth + 1) return;
        var low = innerWidth > 700 && innerHeight > 480 ? 84 : 0, at = spot(list, Math.ceil(b.width), Math.ceil(b.height), box, box[3] - low - b.height);
        if (at && (at.c += i * 30) >= 0 && (!best || at.c < best.c)) { best = at; best.w = mw; }
      });
    });
    bar.style.visibility = best ? '' : 'hidden'; if (!best) return;
    bar.style.maxWidth = best.w + 'px'; bar.style.left = best.x + 'px'; bar.style.top = best.y + 'px';
  }
  window.addEventListener('resize', function () { place(true); });

  // ---------------------------------------------------------------- prices and names come from the catalogue
  // A price in whole mangos (0 while cosmetics.js, which knows them, is still on its way).
  function item(l) { var C = window.BackRoomCosmetics; return !l.earn && C && C.catalogItems ? C.catalogItems(R.game, l.slot).filter(function (i) { return i.id === l.id; })[0] || null : null; }
  function price(l) { var i = item(l); return i ? window.BackRoomCosmetics.itemPrice(i) : 0; }

  // ---------------------------------------------------------------- the Looks part of the shop panel
  var sureId = '', sureT = 0, was = {};
  function html(busy) {
    if (!R || !H.on()) return '';
    css();
    var L = H.L, e = H.esc, w = worn(), h = '<div class="ts-h3" data-sec="looks">' + e(L('Looks: they change how things look and nothing else')) + '</div>';
    R.slots.forEach(function (s) {
      h += '<div class="tl-h">' + e(L(s[1])) + '</div><div class="tl-grid">';
      R.looks.forEach(function (l) {
        if (l.slot !== s[0]) return;
        var mine = owns(l.id), on = w[l.slot] === l, p = price(l), i = item(l), k = l.id;
        was[k] = p;
        h += '<div class="tl-it' + (on ? ' on' : '') + '" data-sec="look:' + k + '">' + swatch(l) + '<div><b>' + e(L(l.name)) + '</b><small class="tl-r ' + (i ? i.rarity : 'earned') + '">' + e(L(l.earn ? (mine ? 'Earned' : 'Earn it') : i ? i.rarity.charAt(0).toUpperCase() + i.rarity.slice(1) : '')) + '</small>' +
          '<small>' + e(l.earn && !mine ? earnTxt(l) : L(l.desc)) + '</small><div class="tl-row">' +
          (mine ? '<button type="button" class="ts-b' + (on ? ' own' : '') + '" data-a="look" data-v="' + (on ? 'off' : 'wear') + '" data-k="' + k + '">' + e(L(on ? 'Take off' : 'Wear')) + '</button>'
            : '<button type="button" class="ts-b alt" data-a="look" data-v="try" data-k="' + k + '">' + e(L('Try on')) + '</button>' +
              (l.earn ? '' : p ? '<button type="button" class="ts-b' + (sureId === k ? ' sure' : '') + '" data-a="look" data-v="buy" data-k="' + k + '"' + (busy ? ' disabled' : '') + '>' + e(sureId === k ? H.sure(H.words(p)) : H.chip(p)) + '</button>' : '')) +
          '</div></div></div>';
      });
      h += '</div>';
    });
    return h;
  }
  // a click on one of the buttons above (tycoon-shop.js hands them over)
  function click(b) {
    var id = b.getAttribute('data-k'), a = b.getAttribute('data-v'), l = BY[id]; if (!l) return;
    if (a === 'try') return void tryOn(id);
    if (a === 'wear') { wear(id); H.render(); return; }
    if (a === 'off') { takeOff(l.slot); H.render(); return; }
    if (a === 'buy') {
      if (sureId !== id) { sureId = id; clearTimeout(sureT); sureT = setTimeout(function () { sureId = ''; H.render(); }, 4000); H.render(); return; }
      sureId = ''; if (was[id] !== price(l)) { H.render(); return; }   // the price moved under the button: show the new one, charge nothing
      H.buy(id, was[id]);
    }
  }

  // Earned looks: noted for good the moment they are done, and said once. (A camp or mine that starts over can't lose one.)
  function watch() {
    if (!R || !H.on()) return;
    var o = load(), n = 0;
    R.looks.forEach(function (l) {
      if (!l.earn || o.earned[l.id]) return; var ok = false; try { ok = !!l.earn.done(H.core); } catch (e) {}
      if (!ok) return; o.earned[l.id] = 1; n++;
      H.say(H.L('New look earned: {n}. Put it on in the shop.', { n: H.L(l.name) }));
    });
    if (n) { save(o); H.render(); }
  }

  var CSS = '.tl-h{margin:12px 2px 7px;font:700 15px/1.2 var(--f-d,var(--f-b,system-ui,sans-serif))}.tl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(225px,1fr));gap:11px}' +
    '.tl-it{display:flex;gap:11px;background:var(--ts3,#f3f5f9);border:var(--tsb,2px solid #1f2a44);border-radius:16px;box-shadow:var(--tss,none);padding:11px}.tl-it.on{background:#fff3c4}' +
    '.tl-it>div{min-width:0;flex:1;display:flex;flex-direction:column}.tl-it b{font:700 16px/1.15 var(--f-d,var(--f-b,system-ui,sans-serif))}.tl-it small{color:#4d5670;font-weight:700;font-size:13px;line-height:1.3;margin:2px 0}.tl-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:auto;padding-top:7px}.tl-row .ts-b{padding:5px 11px;min-width:0}' +
    '.tl-sw{flex:none;width:48px;height:48px;border-radius:13px;display:grid;place-items:center;box-shadow:inset 0 0 0 2px rgba(20,16,40,.55)}.tl-ic{width:26px;height:26px;color:#fff;filter:drop-shadow(0 1px 1px rgba(0,0,0,.75))}' +
    '.tl-it .tl-r{font-weight:900;font-size:11.5px;text-transform:uppercase;letter-spacing:.04em}.tl-it .common{color:#566074}.tl-it .uncommon{color:#176b33}.tl-it .rare{color:#1a57b5}.tl-it .epic{color:#7a2cc0}.tl-it .legendary{color:#8a5200}.tl-it .earned{color:#a3400a}' +
    '.tl-bar{--tl-t:env(safe-area-inset-top,0px);--tl-r:env(safe-area-inset-right,0px);--tl-b:env(safe-area-inset-bottom,0px);--tl-l:env(safe-area-inset-left,0px);position:fixed;left:0;top:0;z-index:60;display:flex;align-items:center;gap:9px;width:max-content;max-width:calc(100vw - 20px);box-sizing:border-box;padding:8px 10px;border-radius:16px;background:#14201a;border:2px solid #ffd34d;box-shadow:0 10px 30px rgba(0,0,0,.45);color:#fff;font:700 14px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;user-select:none;-webkit-user-select:none}' +
    '.tl-bar .tl-sw{width:36px;height:36px;border-radius:10px}.tl-bar span:not(.tl-sw){min-width:92px;overflow-wrap:break-word}.tl-bar small{display:block;font-size:11px;color:#ffd77a}.tl-bar em{font-style:normal;font-weight:600;font-size:12px;color:#c9d6cf;max-width:170px}' +
    '.tl-b{border:0;border-radius:10px;min-height:38px;padding:7px 12px;font:inherit;font-weight:800;cursor:pointer;background:#2fd384;color:#06210f}.tl-b.alt{background:rgba(255,255,255,.14);color:#fff}.tl-b.sure{background:#ffcf4a;color:#2a1c00}' +
    '.tl-x{flex:none;width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:#fff;font-size:20px;line-height:1;cursor:pointer}@media (max-width:520px){.tl-grid{grid-template-columns:1fr}.tl-bar{gap:7px;font-size:13px}.tl-bar .tl-sw{display:none}}' +
    '@media (max-height:480px){.tl-bar{padding:5px 8px}.tl-bar .tl-sw{display:none}}';
  function css() { if (document.getElementById('tl-css')) return; var s = document.createElement('style'); s.id = 'tl-css'; s.textContent = CSS; document.head.appendChild(s); }

  window.TycoonLooks = {
    host: function (h) { H = h; if (R) { apply(); watch(); } },
    register: function (r) { R = r; BY = {}; r.looks.forEach(function (l) { BY[l.id] = l; }); if (H) { apply(); watch(); } setInterval(watch, 4000); },
    // the wallet, the captain or the free passes changed: what may be worn may have too
    refresh: function () { if (R && H) { if (!H.on()) stopTry(true); apply(); if (trying) drawBar(); } },
    bought: function (id) { if (BY[id]) wear(id); },
    html: html, click: click, wear: wear, takeOff: takeOff, tryOn: tryOn, stopTry: stopTry,
    worn: function () { return R && H ? worn() : {}; }, owns: function (id) { return !!(R && H) && owns(id); }, looks: function () { return R ? R.looks : []; }, trying: function () { return trying; }, price: function (id) { return BY[id] ? price(BY[id]) : 0; }
  };

  // ---------------------------------------------------------------- Spanish
  if (window.BackRoomLang) BackRoomLang.add({
    'Looks: they change how things look and nothing else': 'Estilos: cambian cómo se ve todo y nada más', 'Looks': 'Estilos', 'Try on': 'Probar', 'Wear': 'Ponérselo', 'Take off': 'Quitar',
    'Earned': 'Ganado', 'Earn it': 'Gánalo', 'Trying on': 'Probando', 'Wearing': 'Puesto', 'Keep it on': 'Dejarlo puesto', 'Take it off': 'Quitarlo', 'Shop': 'Tienda', 'Confirm: {p}': 'Confirmar: {p}',
    'Common': 'Común', 'Uncommon': 'Poco común', 'Rare': 'Raro', 'Epic': 'Épico', 'Legendary': 'Legendario',
    'New look earned: {n}. Put it on in the shop.': 'Nuevo estilo ganado: {n}. Póntelo en la tienda.'
  });
})();
