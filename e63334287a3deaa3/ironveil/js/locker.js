/* WWII: Frontline and WWII Frontline: Crossroads: THE LOCKER. The screen where looks are tried on, worn and, once the shop is open, bought. What
   there is to wear and how it is drawn: looks.js (and looks-mp.js in Warzone). Both load only for a player who may see
   the Locker (the end of index.html: IV_LOCKER); nobody else gets a button, a file or a storage key.

   SAVED: localStorage 'ironveil:locker' = {v: 1, wear: {<slot>: <item id>}, kept: [<item id>]}, shared by both games. An id
   that no longer exists, or anything malformed, is the plain look. An item won in the shop is owned in the site's own locker
   (../cosmetics.js), so it is worn in both games. No look is earned by playing. Fifteen were, until 24 December 2026: `kept` is
   which of them this player had, written once from the old records (HAD below) and never added to, and they stay theirs.

   MONEY. While the game's shop is shut (IV_LOCKER false: captains only) everything can be worn free and each sold item
   says "Not on sale yet". Once it is open: what you own you wear; the rest can be tried on here only, and comes out of
   the game's drops: the card says the chance and what a drop costs, and its button opens the shop over the game
   (../gameshop.js). Nothing is sold on this screen. No timers and no pop-ups: outside it there is one quiet line on a won
   mission's results, and the menu's own button. */
(function () {
  'use strict';
  const MO = window.MO, L = MO.looks, T = MO.T, $ = (id) => document.getElementById(id); if (!L || !L.ITEMS || !MO.menu || MO.locker) return;
  const KEY = 'ironveil:locker', K = MO.locker = {}, PUBLIC = !!window.IV_LOCKER, GAME = MO.mp ? 'warzone' : 'ironveil';
  let may = false, tab = L.SLOTS[0][0], sel = null, from = 'title', seen = false;

  /* ---------------------------------------------------------------- what is worn */
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return s && s.v === 1 && s.wear && typeof s.wear === 'object' ? s.wear : {}; } catch (e) { return {}; } };
  /* the looks once earned by playing, and what each took: read once, while the Locker is still the captains' alone, then never again */
  const HAD = () => { const M = MO.save.missions || {}, n = (f) => MO.missions.list.filter((d) => f(M[d.id] || {})).length, best = (g) => n((r) => (r.best | 0) >= g), rm = M.radiomast || {}; let t = {}; try { t = JSON.parse(localStorage.getItem('ironveil:mptally') || '{}') || {}; } catch (e) {} const c = (k) => t[k] | 0;
    return { 'iv-camo-long-march': n((r) => r.done) >= 8, 'iv-camo-case-hardened': best(4) >= 5, 'iv-camo-veteran-black': n((r) => r.vet) >= 8, 'iv-charm-clover-leaf': n((r) => r.done) >= 4, 'iv-charm-silver-dove': best(5) >= 1, 'iv-sleeve-snow-smock': rm.done && (rm.best | 0) >= 3, 'iv-sleeve-airborne-camouflage': best(3) >= 6, 'iv-tracer-violet-line': n((r) => r.vet) >= 3,
      'wz-outfit-hamlet-guard': c('w') >= 25, 'wz-card-crossroads': c('m') >= 20, 'wz-card-long-night': c('w') >= 10, 'wz-card-iron-ring': c('k') >= 250, 'wz-emblem-able-and-baker': c('a') >= 5 && c('b') >= 5, 'wz-emblem-steady-hand': c('h') >= 50, 'wz-emblem-fifty-wins': c('w') >= 50 }; };
  const wear = load(), save = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, wear: wear, kept: kept })); } catch (e) {} };
  let kept = null; try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (s && Array.isArray(s.kept)) kept = s.kept.filter((x) => typeof x === 'string'); } catch (e) {}
  if (!kept) { const h = PUBLIC ? {} : HAD(); kept = Object.keys(h).filter((k) => h[k]); save(); }
  const had = (it) => kept.indexOf(it.id) >= 0, list = (slot) => L.of(slot).filter((i) => !i.hid || had(i));      // (hid: looks.js)
  const Cos = () => window.BackRoomCosmetics || null, Wal = () => window.BackRoomWallet || null;
  const selling = (it) => { const C = Cos(); return !!(PUBLIC && C && C.on() && C.BACKEND[it.game] && C.BACKEND[it.game].live); };
  const owned = (it) => { const C = Cos(); return !!(C && C.on() && (window.GameShop && GameShop.OPEN && GameShop.can(it.id) || C.owned().items.indexOf(it.id) >= 0)); };   // (GameShop.can: just won in the shop, while the wallet here is still catching up)
  const mine = (it) => had(it) || !it.hid && (!PUBLIC || owned(it));      // (shut: a captain tries anything)
  const worn = (slot) => { const it = L.byId[wear[slot]]; return it && it.slot === slot ? it : null; };
  /* what is drawn: what is worn and yours, with whatever is being looked at on this screen over it */
  K.apply = () => { const w = {}; if (may) L.SLOTS.forEach((s) => { const it = worn(s[0]); if (it && mine(it)) w[s[0]] = it; }); if (stage.on && sel) w[sel.slot] = sel; L.set(w); };
  /* Warzone: what the others see (never what is only being looked at), and who may open the Locker */
  K.wearing = () => { const w = {}; if (may) L.SLOTS.forEach((s) => { const it = worn(s[0]); if (it && mine(it)) w[s[0]] = it; }); return w; };
  K.may = () => may; K.onWear = K.onClose = () => { if (MO.mp && MO.mp.newLook) MO.mp.newLook(); };
  K.allow = (ok) => { may = !!ok; button(); if (!may && MO.screen === 'locker') close(); K.apply(); K.onWear(); if (may && PUBLIC && L.SLOTS.some((s) => { const it = worn(s[0]); return it && !had(it); })) shop(); };

  /* the shop's own files, only when this screen opens (prices), or when something bought is worn (is it still yours?) */
  let shopP = null; const js = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  function shop() { return shopP || (shopP = (Cos() ? Promise.resolve() : js('../cosmetics.js')).then(() => (Wal() ? 0 : js('../wallet.js'))).then(() => js('../shop/catalog/ironveil.js')).then(() => (MO.mp ? js('../shop/catalog/warzone.js') : 0)).then(() => { K.apply(); draw(); K.onWear(); }, () => { shopP = null; })); }
  const inShop = (it) => { const C = Cos(); return C && (C.GAME_ITEMS_BY_ID[it.id] || C.SOON_BY_ID[it.id]) || null; };
  const odds = (it) => { const C = Cos(); return C && inShop(it) ? C.odds(it.id) : null; };
  ['backroom:cosmetics', 'backroom:wallet', 'backroom:prices'].forEach((e) => document.addEventListener(e, () => { K.apply(); draw(); }));
  document.addEventListener('gameshop:wear', (e) => { const it = e.detail && L.byId[e.detail.id]; if (!it) return; e.preventDefault(); wear[it.slot] = it.id; save(); K.apply(); draw(); K.onWear(); });

  /* ---------------------------------------------------------------- the screen */
  const css = document.createElement('style'); css.textContent = `
#locker{flex-direction:row;background:none}
#locker .lk-side{position:relative;z-index:1;width:min(410px,44vw);height:100%;display:flex;flex-direction:column;background:linear-gradient(90deg,rgba(8,10,12,.96) 82%,rgba(8,10,12,.78));border-right:1px solid var(--line);padding:var(--gt) 14px var(--gb) var(--gl)}
#locker h2{font-family:var(--f-stencil);font-weight:400;font-size:30px;line-height:1;margin:8px 0 10px;text-transform:uppercase;letter-spacing:.03em}
.lk-tabs{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px}
.lk-tabs button{font-family:var(--f-ui);font-weight:500;font-size:12px;letter-spacing:.09em;text-transform:uppercase;color:var(--dim);background:rgba(232,227,214,.06);border:0;border-bottom:2px solid transparent;padding:0 9px;min-height:36px}
.lk-tabs button[aria-selected=true]{color:var(--ink);border-bottom-color:var(--brass);background:rgba(232,227,214,.13)}
.lk-list{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:7px;align-content:start;grid-auto-rows:max-content;padding:2px 6px 8px 2px}
.lk-it{position:relative;display:flex;flex-direction:column;text-align:left;background:rgba(232,227,214,.06);border:1px solid var(--line);border-bottom:3px solid var(--rc,#8b8f93);color:var(--ink);padding:0;min-height:44px}
.lk-it canvas{display:block;width:100%;height:56px;object-fit:cover;background:#15181b}
.lk-it.lk-t-charm canvas,.lk-it.lk-t-emblem canvas,.lk-it.lk-t-outfit canvas{object-fit:contain}
.lk-it b{font-family:var(--f-ui);font-weight:500;font-size:12.5px;line-height:1.2;letter-spacing:.03em;padding:5px 7px 6px}
.lk-it.sel{outline:2px solid var(--ink);outline-offset:0}.lk-it.on::after{content:'\\2713';position:absolute;right:4px;top:4px;width:20px;height:20px;line-height:20px;border-radius:50%;text-align:center;font:700 13px/20px system-ui,sans-serif;background:var(--brass);color:#14110a}
#locker .lk-main{position:relative;flex:1;min-width:0;height:100%;touch-action:none;cursor:grab}#locker .lk-main:active{cursor:grabbing}
.lk-card{position:absolute;left:16px;right:var(--gr);bottom:var(--gb);display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px 20px;background:rgba(8,10,12,.86);border-left:3px solid var(--rc,#8b8f93);padding:12px 16px;cursor:default}
.lk-txt{flex:1 1 250px;min-width:0}.lk-txt h3{font-family:var(--f-ui);font-weight:600;font-size:20px;line-height:1.15;letter-spacing:.04em;margin:0}
.lk-txt p{font-family:var(--f-text);font-weight:500;font-size:16px;line-height:1.35;color:var(--dim);margin:3px 0 0}.lk-txt p.r{font-family:var(--f-ui);font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--rc);margin:0 0 3px}.lk-txt p.m{color:var(--ink)}
.lk-go{display:flex;flex-wrap:wrap;gap:6px}.lk-go .btn{letter-spacing:.12em;padding:0 18px;background:rgba(232,227,214,.15)}.lk-go .btn.go{background:var(--lit);color:#0c0d0e}.lk-go .btn:disabled{opacity:.5}
.lk-guns{position:absolute;right:var(--gr);top:var(--gt);display:flex;gap:4px;cursor:default}.lk-guns button{font-family:var(--f-ui);font-weight:500;font-size:13px;color:var(--dim);background:rgba(8,10,12,.7);border:1px solid var(--line);min-height:36px;padding:0 12px}.lk-guns button[aria-pressed=true]{color:var(--ink);border-color:var(--brass)}
#lk-back{margin-top:10px;width:100%}
#locker button:focus-visible,.lk-line button:focus-visible{outline:2px solid var(--brass-hot);outline-offset:1px}
.card p.lk-line{margin:12px 0 0;font-size:15px}.lk-line button{font:inherit;color:var(--brass);background:none;border:0;padding:0 0 0 8px;min-height:36px;text-decoration:underline;text-underline-offset:3px}
@media (max-width:640px) and (orientation:portrait){#locker{flex-direction:column-reverse}#locker .lk-side{width:100%;height:46%;padding:8px var(--gr) var(--gb) var(--gl);border-right:0;border-top:1px solid var(--line);background:rgba(8,10,12,.96)}#locker .lk-main{width:100%;height:54%;flex:none}
 #locker h2{display:none}.lk-guns{flex-direction:column}.lk-tabs{margin-bottom:8px;flex-wrap:nowrap;overflow-x:auto}.lk-tabs button{flex:none;min-height:40px}.lk-card{left:0;right:0;bottom:0;padding:9px 14px;gap:7px 12px}.lk-txt{flex-basis:180px}#lk-back{margin-top:6px}}
@media (max-height:460px){#locker .lk-side{width:min(400px,46vw)}#locker h2{font-size:20px;margin:0 0 6px}.lk-tabs{margin-bottom:6px;flex-wrap:nowrap;overflow-x:auto}.lk-tabs button{flex:none}.lk-it canvas{height:42px}.lk-card{padding:7px 12px;gap:6px 14px}.lk-txt h3{font-size:17px}.lk-txt p{font-size:14px}#lk-back{margin-top:6px;min-height:40px}}
`; document.head.appendChild(css);
  const RC = { common: '#a3a7ab', uncommon: '#6fae5c', rare: '#5b9be0', epic: '#b07ae0', legendary: '#e8ab3c' }, RN = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const btn = (cls, txt, fn) => { const b = el('button', cls, txt); b.type = 'button'; b.addEventListener('click', () => { if (MO.audio && MO.audio.ready) MO.audio.play('ui_click'); fn(); }); return b; };
  const scr = el('div', 'screen'); scr.id = 'locker'; scr.setAttribute('data-noi18n', ''); scr.innerHTML = '<div class="lk-side"><h2></h2><div class="lk-tabs" role="tablist"></div><div class="lk-list"></div></div><div class="lk-main"><div class="lk-guns"></div><div class="lk-show"></div><div class="lk-card" aria-live="polite"></div></div>';
  $('done').parentNode.insertBefore(scr, $('done')); const Q = (s) => scr.querySelector(s); Q('h2').textContent = T('Locker');
  const backB = btn('btn', T('Back'), () => close()); backB.id = 'lk-back'; Q('.lk-side').appendChild(backB);
  MO.menu.screens.push('locker'); MO.menu.MAIN.locker = 'lk-back';

  function open(where, it) { if (!may) return; from = where; if (it) { tab = it.slot; sel = it; } else sel = worn(tab) || list(tab)[0]; seen = true; stage.enter(); MO.menu.show('locker'); K.apply(); draw(); shop(); }
  function close() { sel = null; stage.leave(); K.apply(); MO.menu.show(from); if (K.onClose) K.onClose(); }
  K.open = open; K.close = close;
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && MO.screen === 'locker') { e.preventDefault(); e.stopPropagation(); close(); } }, true);

  const swatch = {}; const pic = (it) => { const c = swatch[it.id] || (swatch[it.id] = L.swatch(it)); return c; };
  function draw() { if (MO.screen !== 'locker') return; const act = document.activeElement, keep = act && act.dataset && act.dataset.k;
    const tabs = Q('.lk-tabs'); tabs.textContent = ''; L.SLOTS.forEach((s) => { const b = btn('', T(s[1]), () => { tab = s[0]; sel = worn(tab) || list(tab)[0]; stage.look(); K.apply(); draw(); Q('.lk-list').scrollTop = 0; }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(tab === s[0])); b.dataset.k = 't' + s[0]; tabs.appendChild(b); });
    const box = Q('.lk-list'), top = box.scrollTop; box.textContent = '';
    list(tab).forEach((it) => { const b = btn('lk-it lk-t-' + it.slot + (sel === it ? ' sel' : '') + (worn(tab) === it && mine(it) ? ' on' : ''), undefined, () => { sel = it; stage.look(); K.apply(); draw(); });
      b.style.setProperty('--rc', RC[it.rarity]); b.dataset.k = it.id; b.appendChild(pic(it)); b.appendChild(el('b', '', T(it.name))); b.setAttribute('aria-pressed', String(sel === it)); box.appendChild(b); }); box.scrollTop = top;
    const guns = Q('.lk-guns'), G = MO.weapon.models(); guns.textContent = ''; if (G.length > 1 && (tab === 'camo' || tab === 'charm')) G.forEach((m, i) => { const b = btn('', MO.TUNE.guns[m.id].name, () => { stage.gun = i; draw(); }); b.setAttribute('aria-pressed', String(stage.gun === i)); b.dataset.k = 'g' + i; guns.appendChild(b); });
    if (tab === 'outfit') ['Your side', 'Their side'].forEach((n, i) => { const b = btn('', T(n), () => { stage.side = i; draw(); }); b.setAttribute('aria-pressed', String((stage.side || 0) === i)); b.dataset.k = 'g' + i; guns.appendChild(b); });
    const show = Q('.lk-show'); show.textContent = ''; if (sel && L.plate && (tab === 'card' || tab === 'emblem')) { const w = K.wearing(), p = L.plate({ card: tab === 'card' ? sel : w.card, emblem: tab === 'emblem' ? sel : w.emblem }); if (p) show.appendChild(p); }
    card(); if (keep) { const b = scr.querySelector('[data-k="' + keep + '"]'); if (b) b.focus({ preventScroll: true }); } }
  function card() { const box = Q('.lk-card'), it = sel; box.textContent = ''; if (!it) return; box.style.setProperty('--rc', RC[it.rarity]);
    const tx = el('div', 'lk-txt'), go = el('div', 'lk-go'), p = (cls, s) => tx.appendChild(el('p', cls, s)), sell = selling(it), on = worn(it.slot) === it && mine(it);
    p('r', T(RN[it.rarity])); tx.appendChild(el('h3', '', T(it.name)));
      p('', T(it.desc)); const od = sell ? odds(it) : null;
      if (!had(it) && !owned(it) && (od || !sell)) p('m', od ? T('{p}% chance in {drop}, {n} to open.', { p: od.pct, drop: od.name, n: Wal() ? Wal().format(od.price) : '' }) : T('Not on sale yet.'));
      if (MO.mp && it.game === 'ironveil') p('', T('Only you see this one.'));
      if (on) go.appendChild(btn('btn', T('Take off'), () => { delete wear[it.slot]; save(); K.apply(); draw(); if (K.onWear) K.onWear(); }));
      else if (mine(it)) go.appendChild(btn('btn go', T('Wear'), () => { wear[it.slot] = it.id; save(); K.apply(); draw(); if (K.onWear) K.onWear(); }));
      else if (sell && window.GameShop && GameShop.on()) go.appendChild(btn('btn', T('Open the shop'), () => GameShop.open('game', it.game)));
    box.appendChild(tx); if (go.firstChild) box.appendChild(go); go.querySelectorAll('button').forEach((b, i) => { b.dataset.k = 'a' + i; }); }

  /* ---------------------------------------------------------------- the stage: the real gun and hands (or, in Warzone, the real soldier), drawn by
     the gun's own camera with the world left out, under lights that do not depend on the mission outside */
  const stage = K.stage = { on: false, gun: 0, yaw: 0, tilt: 0, zoom: 1 }, R = MO.R; let was = null, env = null, back = null, streak = null, tt = 0, turn = 0, idle = 0;
  const POSE = { camo: { c: [0, -0.02, -0.06], d: 1.15, w: 0.98, h: 0.42, yaw: 1.32, tilt: 0.1 }, charm: { c: [0, -0.03, -0.14], d: 0.36, w: 0.3, h: 0.17, yaw: 0.72, tilt: 0.16 }, sleeve: { c: [0, -0.1, 0.02], d: 0.8, w: 0.72, h: 0.44, yaw: 0.95, tilt: 0.28 }, tracer: { c: [0, -0.02, -0.35], d: 1.4, w: 1.3, h: 0.5, yaw: 1.1, tilt: 0.06 }, outfit: { c: [0, 1.0, 0], d: 3, w: 1.0, h: 2.1, yaw: 0.35, tilt: 0.02 } };
  function studio() {      // soft panels to reflect: one wide above, one cool on the left, one warm low on the right
    const s = new THREE.Scene(), p = (r, g, b, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new THREE.Color(0.1, 0.105, 0.115); p(3.4, 3.4, 3.3, 7, 3, 0, 5, 1.5); p(1.6, 1.9, 2.4, 2.5, 6, -5, 1, 2); p(2.4, 1.7, 1.0, 2.5, 5, 5, 0, 2); p(0.5, 0.5, 0.5, 8, 1.4, 0, 0.4, 6);
    const g = new THREE.PMREMGenerator(R.renderer), t = g.fromScene(s, 0.03).texture; g.dispose(); s.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); return t; }
  K.studio = () => env || (env = studio());
  function drop() { const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.ShaderMaterial({ depthWrite: false, fog: false, uniforms: {}, vertexShader: 'varying vec2 v; void main(){ v = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; void main(){ float d = length(v * vec2(1.6, 2.0)); vec3 c = mix(vec3(0.075, 0.082, 0.086), vec3(0.012, 0.014, 0.018), smoothstep(0.0, 0.8, d)); gl_FragColor = vec4(c * (1.0 + 0.35 * v.y), 1.0); }' })); m.position.z = -5.6; m.layers.set(1); m.renderOrder = -20; m.frustumCulled = false; return m; }
  function streaks() { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.012), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color() } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; uniform vec3 c; void main(){ float a = pow(max(0.0, 1.0 - abs(v.y - 0.5) * 2.0), 1.5) * smoothstep(0.0, 0.75, v.x) * smoothstep(1.0, 0.93, v.x); gl_FragColor = vec4(c * a, 1.0); }' })); m.layers.set(1); m.frustumCulled = false; g.add(m); } return g; }
  stage.enter = () => { if (stage.on) return; stage.on = L.stage = true; const S = R.scene, K0 = MO.sky.light, H = MO.sky.hemi, sh = MO.shared; K.studio(); if (!back) back = drop(); if (!streak) streak = streaks(); R.camera.add(back); R.camera.add(streak);
    was = { env: S.environment, ei: S.environmentIntensity, exp: R.exposure, lift: R.lift, cool: R.cool, hide: R.hideWeapon, mask: R.camera.layers.mask, li: K0.intensity, lc: K0.color.clone(), lp: K0.position.clone(), lt: K0.target.position.clone(), hi: H.intensity, hc: H.color.clone(), hg: H.groundColor.clone(), wet: sh.uWet.value, snow: sh.uSnow.value,
      m: MO.weapon.models().map((m) => ({ m: m, v: m.root.visible, r: m.rhand.visible, l: m.lhand.visible, p: m.root.position.clone(), q: m.root.quaternion.clone(), s: m.root.scale.clone() })), roll: R.wcam.rotation.clone(), fov: R.wcam.fov };
    S.environment = env; S.environmentIntensity = 0.7; R.exposure = 0.72; R.lift = 1; R.cool = 0.25; R.camera.layers.mask = 0; sh.uWet.value = 0; sh.uSnow.value = 0; stage.gun = Math.max(0, was.m.findIndex((m) => m.m === MO.weapon.model)); stage.look(); };
  stage.leave = () => { if (!stage.on) return; stage.on = L.stage = false; const S = R.scene, K0 = MO.sky.light, H = MO.sky.hemi, sh = MO.shared; stage.man(null);
    S.environment = was.env; S.environmentIntensity = was.ei; R.exposure = was.exp; R.lift = was.lift; R.cool = was.cool; R.hideWeapon = was.hide; R.camera.layers.mask = was.mask; K0.intensity = was.li; K0.color.copy(was.lc); K0.position.copy(was.lp); K0.target.position.copy(was.lt); H.intensity = was.hi; H.color.copy(was.hc); H.groundColor.copy(was.hg); sh.uWet.value = was.wet; sh.uSnow.value = was.snow;
    was.m.forEach((q) => { q.m.root.visible = q.v; q.m.root.position.copy(q.p); q.m.root.quaternion.copy(q.q); q.m.root.scale.copy(q.s); q.m.rhand.visible = q.r; q.m.lhand.visible = q.l; }); R.wcam.clearViewOffset(); R.wcam.rotation.copy(was.roll); R.camera.remove(back); R.camera.remove(streak); was = null; };
  stage.look = () => { const P = POSE[tab] || POSE.camo; stage.yaw = P.yaw; stage.tilt = P.tilt; turn = 0; idle = 0; };
  /* Warzone's outfits: the real soldier of the match, in the side's own uniform, stood on the stage. One figure is kept while the screen is open. */
  let man1 = null, manK = ''; stage.man = (it, q, c, d, dt) => { const kind = stage.side ? 's' : 'f', key = it ? it.id + kind : ''; if (key !== manK) { manK = key; if (man1) { R.camera.remove(man1.group); man1.remove(); man1 = null; }
      if (it) { MO.gear.next = 100 + it.no; man1 = MO.enemies.actor(kind, 0, 0); man1.close = true; man1.group.scale.setScalar(1); man1.group.traverse((o) => { if (o.isMesh) o.layers.set(1); o.frustumCulled = false; }); man1.sh.layers.set(2); R.camera.add(man1.group); } }
    if (!man1) return; man1.h = 0; man1.aim = 0; man1.pose(dt, 0, 0); man1.group.quaternion.copy(q); man1.group.position.set(-c.x, -c.y, -d - c.z); man1.group.updateMatrixWorld(true); };
  const eu = new THREE.Euler(0, 0, 0, 'XYZ'), cv = new THREE.Vector3(), fw = new THREE.Vector3(), qq = new THREE.Quaternion();
  /* once a frame, after the game has moved everything and before it is drawn */
  R.hooks.unshift((r, time, dt) => { if (!stage.on) return; const P = POSE[tab] || POSE.camo, W = innerWidth, H = innerHeight, box = Q('.lk-main').getBoundingClientRect(), cardH = Q('.lk-card').offsetHeight, fw0 = Math.max(80, box.width), fh = Math.max(80, box.height - cardH - 8);
    R.hideWeapon = false; R.mFinal.uniforms.uFade.value = 1; tt += dt; idle += dt; const calm = MO.shakeK === 0;
    const K0 = MO.sky.light, Hm = MO.sky.hemi; R.wcam.rotation.set(0, 0, 0); R.wcam.updateMatrixWorld(); fw.set(-0.5, 0.75, 0.9).applyQuaternion(R.camera.quaternion); K0.target.position.copy(R.camera.position); K0.position.copy(R.camera.position).addScaledVector(fw, 60); K0.intensity = tab === 'outfit' ? 2.6 : 1.25; K0.color.setRGB(1, 0.96, 0.9); Hm.intensity = tab === 'outfit' ? 1.3 : 0.4; Hm.color.setRGB(0.9, 0.95, 1); Hm.groundColor.setRGB(0.35, 0.3, 0.26);
    (MO.level.lights || []).forEach((l) => { l.intensity = 0; });
    // how far back it must stand to fit the free part of the screen, whose middle becomes the middle of the picture
    const long = (tab === 'camo' || tab === 'tracer') && stage.gun > 0, pw = P.w * (long ? 1.18 : 1), t = Math.tan(R.wcam.fov * Math.PI / 360), need = Math.max(P.h * H / (fh * 2 * t), pw * H / (fw0 * 2 * t)), d = Math.max(P.d * 0.6, need) * 1.06; R.wcam.setViewOffset(W, H, W / 2 - (box.left + fw0 / 2), H / 2 - (box.top + fh / 2), W, H); if (R.wcam.far < d + 2) { R.wcam.far = d + 3; }
    const sway = calm || idle < 2.5 ? 0 : Math.sin((idle - 2.5) * 0.45) * 0.22; eu.set(stage.tilt, stage.yaw + sway, 0); qq.setFromEuler(eu); cv.fromArray(P.c); if (long) cv.z -= 0.09; cv.applyQuaternion(qq);
    const man = tab === 'outfit' || tab === 'card' || tab === 'emblem', G = MO.weapon.models(); G.forEach((m, i) => { m.root.visible = !man && i === stage.gun; if (m.root.visible) { m.root.quaternion.copy(qq); m.root.position.set(-cv.x, -cv.y, -d - cv.z); } }); stage.man(tab === 'outfit' ? sel : null, qq, cv, d, dt); MO.weapon.model = G[stage.gun] || MO.weapon.model;
    const arms = tab !== 'camo' && tab !== 'tracer'; G.forEach((m) => { m.rhand.visible = m.lhand.visible = arms; });      // (a gun on its own shows its paint best)
    streak.visible = tab === 'tracer' && !!sel && !man; if (streak.visible) { const m = G[stage.gun], lk = L.tracer; streak.position.copy(m.muzzle).applyQuaternion(qq).add(m.root.position); streak.quaternion.copy(qq); streak.children.forEach((s, i) => { const k = ((tt * 1.1 + i / 3) % 1); s.position.set(0, 0, -0.25 - k * 1.6); s.rotation.set(0, Math.PI / 2, 0); if (lk) s.material.uniforms.c.value.setRGB(lk.r, lk.g, lk.b); const z = lk ? lk.size / 0.42 : 1; s.scale.set(z, z * z, 1); }); }
  });
  // drag (or the arrow keys) to turn it
  const mainEl = Q('.lk-main'); let px = 0, py = 0, pid = null; mainEl.addEventListener('pointerdown', (e) => { if (e.target !== mainEl) return; pid = e.pointerId; px = e.clientX; py = e.clientY; try { mainEl.setPointerCapture(pid); } catch (x) {} });
  mainEl.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; stage.yaw += (e.clientX - px) * 0.01; stage.tilt = MO.clamp(stage.tilt + (e.clientY - py) * 0.006, -0.7, 0.9); px = e.clientX; py = e.clientY; idle = 0; }); ['pointerup', 'pointercancel'].forEach((n) => mainEl.addEventListener(n, () => { pid = null; }));

  /* ---------------------------------------------------------------- the way in: a button on the title menu (Warzone's is in its lobby: mp.js), and
     one line on a won mission's results until this screen has been opened: where the looks are */
  let b0 = null; function button() { if (MO.mp) { if (MO.mp.lockerBtn) MO.mp.lockerBtn(may, () => open('title')); return; }
    if (!b0 && may) { b0 = document.createElement('button'); b0.className = 'btn'; b0.id = 'b-locker'; b0.textContent = T('Locker'); b0.setAttribute('data-noi18n', ''); b0.addEventListener('click', () => open('title')); $('t-menu').insertBefore(b0, $('b-settings')); } if (b0) b0.hidden = !may; }
  MO.on('state', (s) => { const old = document.querySelector('#done .lk-line'); if (old) old.remove(); if (s === 'done' && !MO.mp) K.line($('done').querySelector('.card')); });
  /* the line itself; Warzone's results (mp.js) ask for it with `go`: back to the room first */
  K.line = (box, go) => { const old = box.querySelector('.lk-line'); if (old) old.remove(); if (!may || seen) return;
    const p = el('p', 'lk-line', T('There are looks for your gun in the Locker.')); p.setAttribute('data-noi18n', ''); p.appendChild(btn('', T('Open it'), () => { if (go) { go(); open('title'); } else open('done'); })); box.appendChild(p); };
})();
