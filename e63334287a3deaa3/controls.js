/* =====================================================================
   controls.js: controllers, and keys that never stick, for the Back Room games.
   Plain JavaScript, no dependencies. A game opts in: load it before the game's script.
     <script src="../controls.js"></script>

   const PAD = Controls.pad({
     playing: () => state === 'playing' && !paused,       // true: the controller plays. false: it moves through the menus
     move: (x, y) => {},                                  // left stick, -1 to 1, y down. (0, 0) once when it is let go
     look: (x, y, dt) => {},                              // right stick, -1 to 1 with a soft start, every frame it is held
     buttons: {a: 'jump', rt: 'fire', lt: 'aim'},         // button -> the game's own action
     press: (action, down) => {},                         // that action begins (true) or ends (false)
     labels: {jump: 'Jump', fire: 'Fire'},                // words for the list of buttons, in English (lang.js puts them in Spanish); also move, look and pause
     words: {rt: 'Sprint'},                               // the list of buttons for a game without `buttons` (see PAD.me)
     table: '#help td:nth-child(3)',                      // cells written with Xbox names (A, LB, RT, Back, Start, or just View or Menu): they get the names on the player's own
     pause: () => {},                                     // Menu button while playing, and when the controller is unplugged
     resume: () => {},                                    // Menu button while paused (left out: nothing)
     back: () => {},                                      // B in a menu (left out: resume, and if that does nothing, the Esc key is sent; return false to send it too)
     first: '#play, #resume',                             // what a menu starts on: the first of these that can be seen
     players: () => 2,                                    // two at one screen (see PAD.seat); then pulling out either controller pauses
     change: on => {}                                     // the player picked up the controller, or put it down for keys, mouse or touch
   });
     PAD.poll()      call it at the top of the game's frame, so a press counts in that very frame
     PAD.on          true while the controller is what the player is using
     PAD.value('rt') how far that button is pressed, 0 to 1 (a throttle on a trigger); 0 unless the controller is playing
     PAD.me          the same for the one controller in use, with `up` too (let go since the last frame); null unless it is playing. For a
                     game whose buttons mean something else from moment to moment (Blitzline), which then leaves `buttons` out
     PAD.seat        with `players`: the first two controllers, each {x, y, rx, ry, is: {a: true}, hit: {a: true}, name(btn)}: its sticks, what is held
                     and what was pressed since the last frame. The game asks these itself while playing() is true
   Any element with data-pad-list is filled with the buttons and what they do, and only shown while a controller is in use.
   An element with data-pad-key="lb" shows that button's name, also only then (for a hint in the game itself). One with
   data-pad-name="lb" shows a key the rest of the time, and only changes to the button's name ("stick" is the left stick).

   Controls.letGo(fn)   fn has to let go of every held key: runs when the page loses the keyboard (another tab or window), and when
                        Cmd is let go, because a Mac never says that a key held together with Cmd came up.
   Controls.pair(left, right, fn)   two touch buttons side by side under one thumb, which may slide from one to the other: fn(-1), fn(1), fn(0).
                        Gives back a function that lets go of both.
   The word WASD anywhere on the page is shown with the letters of the player's own keyboard, in browsers that tell them.

   Buttons are named by where they are (a: bottom, b: right, x: left, y: top), and shown by what is printed on the player's own
   controller: Xbox, PlayStation or Nintendo. Nothing is saved, and nothing here touches Firebase.
   ===================================================================== */
(function () {
  'use strict';
  if (window.Controls) return;

  const tr = (s, v) => { const L = window.BackRoomLang; return L ? L.t(s, v) : String(s).replace(/\{(\w+)\}/g, (m, n) => (v && v[n] != null ? v[n] : m)); };
  if (window.BackRoomLang) BackRoomLang.add({
    'Controller connected': 'Control conectado', 'Controller unplugged': 'Control desconectado', '{k} Select': '{k} Elegir', '{k} Back': '{k} Volver',
    'Left stick': 'Palanca izquierda', 'Right stick': 'Palanca derecha', 'D-pad': 'Cruceta', 'Move': 'Moverse', 'Look': 'Mirar', 'Pause': 'Pausa', 'Controller': 'Control'
  });

  const IDS = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'view', 'menu', 'ls', 'rs', 'up', 'down', 'left', 'right'];
  const NAMES = {
    xbox: { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', view: 'View', menu: 'Menu', ls: 'LS', rs: 'RS' },
    ps: { a: '✕', b: '○', x: '□', y: '△', lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', view: 'Create', menu: 'Options', ls: 'L3', rs: 'R3' },
    nintendo: { a: 'B', b: 'A', x: 'Y', y: 'X', lb: 'L', rb: 'R', lt: 'ZL', rt: 'ZR', view: '−', menu: '+', ls: 'LS', rs: 'RS' }
  };
  const ARROWS = { up: '↑', down: '↓', left: '←', right: '→' };
  const kind = id => (/054c|playstation|dualshock|dualsense|sony|^wireless controller/i.test(id) ? 'ps' : /057e|nintendo|joy-?con|switch|^pro controller/i.test(id) ? 'nintendo' : 'xbox');
  const nameOf = (id, b) => NAMES[kind(id || '')][b] || ARROWS[b] || b;

  // A stick as the thumb means it: nothing near the middle (worn sticks never rest at 0), full before the very edge, any direction alike
  const IN = 0.17, OUT = 0.94;
  function stick(x, y) {
    x = +x || 0; y = +y || 0; const m = Math.hypot(x, y); if (m < IN) return [0, 0];
    const k = Math.min(1, (m - IN) / (OUT - IN)) / m; return [x * k, y * k];
  }
  // slow near the middle to aim, fast at the edge to turn round
  const soft = (x, y) => { const m = Math.hypot(x, y); return m ? [x * Math.pow(m, 0.8), y * Math.pow(m, 0.8)] : [0, 0]; };

  // ---------- keys that never stick ----------
  function letGo(fn) {
    const go = () => { try { fn(); } catch (e) { console.error(e); } };
    addEventListener('blur', go); addEventListener('pagehide', go);
    document.addEventListener('visibilitychange', () => { if (document.hidden) go(); });
    addEventListener('keyup', e => { if (e.key === 'Meta' || /^(Meta|OS)/.test(e.code)) go(); }, true);
  }

  // ---------- two touch buttons side by side (left and right) under one thumb: it can slide from one to the other ----------
  function pair(a, b, fn) {
    const at = new Map(); let now = 0;
    const side = x => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return x < (p.right + q.left) / 2 ? -1 : 1; };
    const tell = () => { let l = 0, r = 0; at.forEach(s => { if (s < 0) l = 1; else r = 1; }); a.classList.toggle('on', !!l); b.classList.toggle('on', !!r); if (r - l !== now) { now = r - l; fn(now); } };
    const end = e => { if (at.delete(e.pointerId)) tell(); };
    for (const el of [a, b]) {
      el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} at.set(e.pointerId, side(e.clientX)); tell(); });
      el.addEventListener('pointermove', e => { if (!at.has(e.pointerId)) return; const s = side(e.clientX); if (s !== at.get(e.pointerId)) { at.set(e.pointerId, s); tell(); } });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => el.addEventListener(n, end)); el.addEventListener('contextmenu', e => e.preventDefault());
    }
    return () => { at.clear(); tell(); };   // lets go of both
  }

  // ---------- "WASD" the way the player's own keyboard prints it (ZQSD on a French one); the keys themselves go by place ----------
  try {
    if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then(m => {
      const own = ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(k => (m.get(k) || '')[0] || '').join('').toUpperCase(); if (own.length !== 4 || own === 'WASD') return;
      const fix = n => { if (n.nodeType === 3) { if (/\bWASD\b/.test(n.data)) n.data = n.data.replace(/\bWASD\b/g, own); } else if (n.nodeType === 1 && !/^(SCRIPT|STYLE)$/.test(n.tagName)) n.childNodes.forEach(fix); };
      const go = () => { fix(document.body); new MutationObserver(l => l.forEach(c => { if (c.type === 'characterData') fix(c.target); else c.addedNodes.forEach(fix); })).observe(document.body, { childList: true, subtree: true, characterData: true }); };
      if (document.body && document.readyState !== 'loading') go(); else addEventListener('DOMContentLoaded', go);
    }, () => {});
  } catch (e) {}

  // ---------- menus: every button that can be seen and pressed, one step in a direction ----------
  const CAN = 'button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=radio],[tabindex]:not([tabindex="-1"])';
  const seen = e => { const b = e.getBoundingClientRect(); return b.width > 5 && b.height > 5 && (!e.checkVisibility || e.checkVisibility({ opacityProperty: true, visibilityProperty: true })); };
  const scroller = e => { for (let p = e.parentElement; p; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p; return null; };
  const hits = (e, h) => !!h && (e.contains(h) || h.contains(e) && getComputedStyle(h).pointerEvents !== 'none' && !!h.closest('label'));
  const under = e => { const b = e.getBoundingClientRect(); return !hits(e, document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)) && !choices().includes(e); };   // something opened on top of it
  function choices() {
    const top = [], off = [];
    for (const e of document.querySelectorAll(CAN)) {
      if (e.disabled || e.closest('[inert],[aria-hidden=true],[data-pad-skip]') || !seen(e) || getComputedStyle(e).pointerEvents === 'none') continue;
      const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, h = x >= 0 && y >= 0 && x < innerWidth && y < innerHeight ? document.elementFromPoint(x, y) : null;
      if (hits(e, h)) top.push(e); else off.push(e);
    }
    const boxes = new Map(top.map(e => [scroller(e), true])), onTop = s => {   // further down in a list that is on top: it can be scrolled to
      const b = s.getBoundingClientRect(), h = document.elementFromPoint((Math.max(0, b.left) + Math.min(innerWidth, b.right)) / 2, (Math.max(0, b.top) + Math.min(innerHeight, b.bottom)) / 2); return !!h && s.contains(h);
    };
    for (const e of off) { const s = scroller(e); if (!s) continue; if (!boxes.has(s)) boxes.set(s, onTop(s)); if (boxes.get(s) || !top.length) top.push(e); }
    return top;
  }
  function nearest(from, list, dx, dy) {
    const a = from.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, off = (v, lo, hi) => Math.max(0, lo - v, v - hi) * 0.3 + Math.abs(v - (lo + hi) / 2) * 0.02; let best = null, bd = Infinity;
    for (const e of list) {
      if (e === from || from.contains(e)) continue;
      const b = e.getBoundingClientRect();
      const gap = dx > 0 ? b.left - a.right : dx < 0 ? a.left - b.right : dy > 0 ? b.top - a.bottom : a.top - b.bottom;
      const on = dx ? (b.left + b.width / 2 - ax) * dx : (b.top + b.height / 2 - ay) * dy; if (on <= 2 || gap < -Math.min(dx ? a.width : a.height, dx ? b.width : b.height) * 0.6) continue;
      const side = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) + off(ay, b.top, b.bottom) : Math.max(0, b.left - a.right, a.left - b.right) + off(ax, b.left, b.right);
      const d = Math.max(0, gap) + side * 2.2; if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  let css = false;
  function style() {
    if (css) return; css = true; const s = document.createElement('style');
    s.textContent = '.pad-at{scroll-margin:64px 24px!important;outline:3px solid #fff!important;outline-offset:2px!important;box-shadow:0 0 0 8px #1f6bff!important}' +
      '.pad-at.pad-in{outline-offset:-7px!important;box-shadow:inset 0 0 0 5px #1f6bff!important}' +   // cut to a shape (clip-path): a ring round it would be cut off, so it goes inside
      '.pad-note{position:fixed;z-index:2147483500;pointer-events:none;box-sizing:border-box;max-width:calc(100vw - 24px);padding:7px 14px;border-radius:999px;background:rgba(12,14,20,.86);color:#fff;font:700 14px/1.3 system-ui,sans-serif;white-space:nowrap;display:flex;gap:14px}' +
      '.pad-note[hidden]{display:none}.pad-tip{left:calc(10px + env(safe-area-inset-left,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px))}.pad-tip.pad-over{left:auto;right:calc(10px + env(safe-area-inset-right,0px))}.pad-say{left:50%;transform:translateX(-50%);top:calc(12px + env(safe-area-inset-top,0px))}' +
      '.pad-list{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;margin:8px 0;font:600 13px/1.35 system-ui,sans-serif}.pad-list[hidden]{display:none}.pad-list span{white-space:nowrap}' +
      '.pad-list b,.pad-note b{display:inline-block;min-width:1.5em;margin-right:5px;padding:1px 6px;border-radius:7px;background:#f2f3f7;color:#14161d;text-align:center;font-weight:800;box-shadow:0 0 0 1px rgba(20,22,29,.3)}';
    document.head.appendChild(s);
  }
  const note = cls => { style(); const d = document.createElement('div'); d.className = 'pad-note ' + cls; d.hidden = true; if (cls === 'pad-say') d.setAttribute('role', 'status'); document.body.appendChild(d); return d; };
  const key = n => '<b>' + n + '</b>';

  function pad(cfg) {
    const P = { on: false, type: 'xbox', seat: [], me: null, name: b => NAMES[P.type][b] || ARROWS[b] || b };
    let idx = -1, was = {}, held = {}, moved = false, mode = null, last = 0, polled = false, looping = false, dir = null, dirT = 0, at = null, looked = 0, tip = null, say = null, sayT = 0, seenAt = {}, now = null, place = null, opened = 0;
    const buttons = cfg.buttons || {}, call = (f, ...a) => { if (f) try { return f(...a); } catch (e) { console.error(e); } };

    const real = g => g && g.connected !== false && (g.mapping === 'standard' || g.buttons.length >= 12 && g.axes.length >= 4);
    const all = () => { try { return Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(real); } catch (e) { return []; } };
    const down = (g, i, w) => { const b = g.buttons[i]; return !!b && (b.value > (w ? 0.2 : 0.35) || b.pressed && !(b.value > 0 && b.value <= 0.2)); };   // (a trigger counts from a third of the way, and lets go lower: it never flickers)
    const busy = g => g.buttons.some((b, i) => i < 16 && down(g, i)) || Math.hypot(g.axes[0] || 0, g.axes[1] || 0) > 0.5 || Math.hypot(g.axes[2] || 0, g.axes[3] || 0) > 0.5;

    // a trigger is a slider: its first few hundredths are play, and the last ones too
    P.value = b => { const q = P.on && mode && now && now.buttons[IDS.indexOf(b)]; return q ? Math.max(0, Math.min(1, ((q.value || (q.pressed ? 1 : 0)) - 0.06) / 0.88)) : 0; };
    const chairs = {};
    function seats(l) {
      P.seat = l.slice(0, 2).map(g => {
        const c = chairs[g.index] || (chairs[g.index] = { is: {} }), s = stick(g.axes[0], g.axes[1]), t = kind(g.id || ''), was = c.is; c.is = {}; c.hit = {};
        IDS.forEach((k, i) => { if (down(g, i, was[k])) { c.is[k] = true; if (!was[k]) c.hit[k] = true; } });
        c.x = s[0]; c.y = s[1]; [c.rx, c.ry] = stick(g.axes[2], g.axes[3]); c.name = b => NAMES[t][b] || ARROWS[b] || b; return c;
      });
    }
    function release() { now = null; P.me = null; P.seat = []; for (const k in held) if (held[k]) { held[k] = false; call(cfg.press, k, false); } if (moved) { moved = false; call(cfg.move, 0, 0); } }
    function use(on) {
      if (P.on === on) return; P.on = on; style(); document.body.classList.toggle('pad', on); if (!on) { release(); mark(null); if (tip) tip.hidden = true; }
      list(); call(cfg.change, on);
    }
    function cut(e) {   // would a ring round it be cut off? (its own shape, or a box round it that hides what sticks out)
      if (getComputedStyle(e).clipPath !== 'none') return true; const b = e.getBoundingClientRect();
      for (let p = e.parentElement, i = 0; p && p !== document.body && i < 3; p = p.parentElement, i++) if (/hidden|clip/.test(getComputedStyle(p).overflow)) { const q = p.getBoundingClientRect(); if (Math.min(b.left - q.left, q.right - b.right, b.top - q.top, q.bottom - b.bottom) < 5) return true; }
      return false;
    }
    function mark(e, quiet) { if (at && at !== e) at.classList.remove('pad-at', 'pad-in'); at = e; if (e) { e.classList.add('pad-at'); e.classList.toggle('pad-in', cut(e)); try { e.focus({ preventScroll: true }); } catch (x) {} if (!quiet) e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } }
    function start(l) {
      for (const s of (cfg.first || '').split(',')) if (s.trim()) for (const e of document.querySelectorAll(s)) if (l.includes(e)) return e;
      const a = document.activeElement; if (a && l.includes(a)) return a;
      return l.slice().sort((p, q) => { const a = p.getBoundingClientRect(), b = q.getBoundingClientRect(); return a.top - b.top || a.left - b.left; })[0] || null;
    }
    function esc() { for (const t of ['keydown', 'keyup']) (document.activeElement && document.activeElement !== document.body ? document.activeElement : document).dispatchEvent(new KeyboardEvent(t, { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true })); }
    function change(e, d) {   // a slider or a list of choices: left and right set it
      if (e.tagName === 'SELECT') { const n = Math.max(0, Math.min(e.options.length - 1, e.selectedIndex + d)); if (n === e.selectedIndex) return; e.selectedIndex = n; }
      else { const lo = +(e.min || 0), hi = +(e.max || 100), st = +e.step || 1, v = Math.max(lo, Math.min(hi, +e.value + d * Math.max(st, Math.round((hi - lo) / 20 / st) * st))); if (v === +e.value) return; e.value = v; }
      e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function menus(g, hit, dt) {
      if (document.querySelector('[data-pad-list][hidden]')) list();   // a menu the game has just written
      const s = stick(g.axes[0], g.axes[1]), d = down(g, 12) || s[1] < -0.55 ? 'u' : down(g, 13) || s[1] > 0.55 ? 'd' : down(g, 14) || s[0] < -0.55 ? 'l' : down(g, 15) || s[0] > 0.55 ? 'r' : '';
      let go = false; if (dir === null) { dir = d; dirT = 0.38; } else if (d !== dir) { dir = d; dirT = 0.38; go = !!d; } else if (d && (dirT -= dt) <= 0) { dirT = 0.12; go = true; }
      let lost = null; if (at && (!at.isConnected || !seen(at) || at.disabled)) { if (!at.isConnected) lost = place; at.classList.remove('pad-at', 'pad-in'); at = null; }
      if (at && !go && (hit.a || performance.now() - looked > 150)) { looked = performance.now(); if (under(at)) { mark(null); hit.a = false; } }
      if (!at || go) {
        const l = choices(); if (at && !l.includes(at)) mark(null);
        if (!at) { const e = lost && l.find(q => { const b = q.getBoundingClientRect(); return Math.abs(b.left + b.width / 2 - lost[0]) + Math.abs(b.top + b.height / 2 - lost[1]) < 24; }) || start(l), s = e && scroller(e); if (e) mark(e, s && !l.some(q => q !== e && s.contains(q))); go = false; }   // (a menu that drew itself again: the same place)
        if (go) { const x = d === 'l' ? -1 : d === 'r' ? 1 : 0; if (x && (at.type === 'range' || at.tagName === 'SELECT')) change(at, x); else {
          const y = d === 'u' ? -1 : d === 'd' ? 1 : 0, e = nearest(at, l, x, y), s = y && scroller(at), more = s && (y < 0 ? s.scrollTop > 4 : s.scrollTop + s.clientHeight < s.scrollHeight - 4);
          if (more && !(e && s.contains(e))) s.scrollTop += y * 140; else if (e) mark(e);   // a long text with one button at its end: up and down scroll it
        } }
      }
      if (at) { const b = at.getBoundingClientRect(); place = [b.left + b.width / 2, b.top + b.height / 2]; }
      if (at && tip) {   // the hint steps aside when it covers the button you are on
        tip.classList.remove('pad-over'); const a = at.getBoundingClientRect(), t = tip.getBoundingClientRect(); tip.classList.toggle('pad-over', a.left < t.right + 8 && a.right > t.left - 8 && a.bottom > t.top - 8 && a.top < t.bottom + 8);
      }
      const r = stick(g.axes[2], g.axes[3]); if (r[1]) { const b = at && scroller(at) || document.scrollingElement; if (b) b.scrollTop += r[1] * 900 * dt; }
      if (hit.a && performance.now() - opened < 250) return;   // the game ended while you were pressing: that press was not for the menu
      if (hit.a && at) { const e = at; if (e.click) e.click(); else e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }   // (a drawing has no click() of its own)
      else if (hit.b) { if (cfg.back) { if (call(cfg.back) === false) esc(); } else { call(cfg.resume); if (!call(cfg.playing)) esc(); } }
      else if (hit.menu) call(cfg.resume);
    }

    function poll() { polled = true; run(); }
    function run() {
      const l = all(); if (!l.length) { P.seat = []; return; }
      if (document.hasFocus && !document.hasFocus()) { if (P.on) release(); P.seat = []; return; }
      if (cfg.players) seats(l);
      let g = l.find(q => q.index === idx); if (!g || !P.on || !busy(g)) { const q = l.find(q => q !== g && busy(q)); if (q) g = q; }
      if (!g) return; if (g.index !== idx) { idx = g.index; was = {}; }
      if (!P.on) {   // picked up: in a menu the first press only shows where you are, it does not press anything yet
        if (!busy(g)) return; P.type = kind(g.id || ''); use(true); if (!call(cfg.playing)) IDS.forEach((k, i) => { was[k] = down(g, i); });
      }
      const n = performance.now(), dt = Math.min(0.05, Math.max(0, (n - last) / 1000)); last = n;
      const hit = {}, up = {}; IDS.forEach((k, i) => { const v = down(g, i, was[k]); if (v && !was[k]) hit[k] = true; if (!v && was[k]) up[k] = true; was[k] = v; });
      const play = !!call(cfg.playing); if (play !== mode) { if (mode) opened = n; mode = play; release(); dir = null; if (play) mark(null); if (tip) tip.hidden = true; }
      if (!play) { if (!tip) tip = note('pad-tip'); if (tip.hidden || tip.dataset.k !== P.type) { tip.dataset.k = P.type; tip.innerHTML = '<span>' + tr('{k} Select', { k: key(P.name('a')) }) + '</span><span>' + tr('{k} Back', { k: key(P.name('b')) }) + '</span>'; tip.hidden = false; } menus(g, hit, dt); return; }
      now = g; const e = stick(g.axes[2], g.axes[3]), m = stick(g.axes[0], g.axes[1]); P.me = { x: m[0], y: m[1], rx: e[0], ry: e[1], is: Object.assign({}, was), hit, up, name: P.name };
      for (const k in buttons) {
        const a = buttons[k]; if (up[k] && held[a]) { held[a] = false; call(cfg.press, a, false); }
        if (hit[k]) { held[a] = true; call(cfg.press, a, true); }
      }
      const s = m; if (s[0] || s[1] || moved) { moved = !!(s[0] || s[1]); call(cfg.move, s[0], s[1]); }
      const r = e; if (r[0] || r[1]) { const q = soft(r[0], r[1]); call(cfg.look, q[0], q[1], dt); }
      if (hit.menu && !buttons.menu) { release(); call(cfg.pause); }
    }
    // its own loop, only while a controller is there: for menus where the game draws nothing, and for a game that never calls poll()
    function loop() { if (!all().length) { looping = false; return; } if (!polled) run(); polled = false; if (say && !say.hidden && performance.now() > sayT) say.hidden = true; requestAnimationFrame(loop); }
    const wake = () => { if (!looping) { looping = true; requestAnimationFrame(loop); } };
    function tell(t) { if (!say) say = note('pad-say'); say.textContent = t; say.hidden = false; sayT = performance.now() + 2600; setTimeout(() => { if (performance.now() >= sayT - 5) say.hidden = true; }, 2600); }

    function list() {
      document.querySelectorAll('[data-pad-key]').forEach(e => { e.hidden = !P.on; const n = P.name(e.dataset.padKey); if (e.textContent !== n) e.textContent = n; });
      document.querySelectorAll('[data-pad-name]').forEach(e => {
        const d = e.dataset; if (P.on) { const n = d.padName === 'stick' ? tr('Left stick') : P.name(d.padName); if (d.key == null) d.key = e.textContent; if (e.textContent !== n) e.textContent = n; } else if (d.key != null) { e.textContent = d.key; delete d.key; }
      });
      if (cfg.table && P.on) document.querySelectorAll(cfg.table).forEach(e => {
        if (e.textContent !== e.dataset.n) e.dataset.w = e.textContent; const n = e.dataset.n = e.dataset.w.replace(/\b(A|B|X|Y|LB|RB|LT|RT|Back|Start)\b|^(View|Menu)$/g, m => P.name(m === 'Back' ? 'view' : m === 'Start' ? 'menu' : m.toLowerCase())); if (e.textContent !== n) e.textContent = n;
      });
      const l = document.querySelectorAll('[data-pad-list]'); if (!l.length) return; style();
      const w = cfg.labels || {}, out = [];
      if (cfg.move || cfg.words) out.push([tr('Left stick'), tr(w.move || 'Move')]); if (cfg.look || w.look) out.push([tr('Right stick'), tr(w.look || 'Look')]);
      for (const k in buttons) { const a = buttons[k], i = Object.keys(w).indexOf(a); if (i < 0) continue; const o = out.find(q => q[2] === a); if (o) o[0] += '</b><b>' + P.name(k); else out.push([P.name(k), tr(w[a]), a]); }
      for (const k in cfg.words || {}) out.push([P.name(k), tr(cfg.words[k])]);
      if (cfg.pause) out.push([P.name('menu'), tr(w.pause || 'Pause')]);
      const h = out.map(([k, t]) => '<span>' + key(k) + t + '</span>').join('');
      l.forEach(e => { e.classList.add('pad-list'); e.hidden = !P.on; if (e.innerHTML !== h) e.innerHTML = h; });
    }

    addEventListener('gamepadconnected', e => { if (!real(e.gamepad)) return; if (!seenAt[e.gamepad.index]) tell(tr('Controller connected')); seenAt[e.gamepad.index] = 1; wake(); });
    addEventListener('gamepaddisconnected', e => {
      const i = e.gamepad.index; delete seenAt[i];
      if (i !== idx) { if (chairs[i] && call(cfg.playing) && call(cfg.players) > 1) { tell(tr('Controller unplugged')); release(); call(cfg.pause); } delete chairs[i]; return; }
      delete chairs[i]; idx = -1; was = {};
      if (!P.on) return; const play = !!call(cfg.playing); release(); use(false); tell(tr('Controller unplugged')); if (play) call(cfg.pause); mode = null;
    });
    // keys, mouse or a finger again: the controller steps back (a mouse that only trembles does not count)
    addEventListener('keydown', e => { if (e.isTrusted && !e.repeat) use(false); }, true);
    addEventListener('pointerdown', e => { if (e.isTrusted) use(false); }, true);
    addEventListener('mousemove', e => { if (e.isTrusted && Math.abs(e.movementX) + Math.abs(e.movementY) > 12) use(false); }, true);
    letGo(release);
    if (all().length) wake();
    list();
    Object.assign(P, { poll, release, list });
    return P;
  }

  window.Controls = { pad, letGo, pair, stick, nameOf, kind };
})();
