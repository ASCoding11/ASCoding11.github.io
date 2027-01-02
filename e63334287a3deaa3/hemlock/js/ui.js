/*
 * Starving Trials: everything on the page that isn't the 3D view: the HUD (bars, belt, compass, fog-wall line, feed),
 * the logbook, the backpack panel, the menus, and the touch controls.
 * The game tells this file what happened through HK.on(...) events; this file never changes the simulation except
 * through the same calls a key press makes (select a slot, drop, eat).
 */
(function () {
  'use strict';
  const HK = window.HK, T = HK.TUNING, clamp = HK.clamp;
  const UI = HK.UI = { screen: 'loading', packOpen: false, logOpen: false, logPage: 0 };
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const L = HK.t;                          // words in the player's language (core.js)

  // ------------------------------------------------------------------ icons (drawn here, no image files)
  const berries = (a, b, l) => `<circle cx="12" cy="19" r="5" fill="${a}"/><circle cx="20" cy="20" r="5" fill="${b}"/><circle cx="16" cy="13" r="5" fill="${a}"/><ellipse cx="23" cy="8" rx="5" ry="2.4" fill="${l}" transform="rotate(-25 23 8)"/>`;
  const cap = (c, dots) => `<rect x="13.5" y="16" width="5" height="10" rx="2" fill="#e9e2cf" stroke="#8a7f66" stroke-width=".6"/><path d="M5 17c0-12 22-12 22 0z" fill="${c}"/>` + (dots ? '<circle cx="11" cy="12" r="1.6" fill="#fff"/><circle cx="17" cy="9.5" r="1.6" fill="#fff"/><circle cx="21.5" cy="13" r="1.6" fill="#fff"/>' : '');
  const ICON = {
    knife: '<path d="M7 25l3 3 5-5-3-3z" fill="#6a4a30"/><path d="M12 20l3 3L27 8c1-2 0-3-2-2z" fill="#cfd4dc"/>',
    sword: '<path d="M5 27l2 2 4-4-2-2z" fill="#5a3d2a"/><path d="M8 20l6 6 1.5-1.5-6-6z" fill="#8d939c"/><path d="M11 21l2 2L28 6l1-3-3 1z" fill="#cfd4dc"/>',
    axe: '<path d="M6 28l2 2L24 10l-2-2z" fill="#8a6a44"/><path d="M18 5c4-2 8 0 10 4l-6 5-5-5z" fill="#b9bec6"/>',
    spear: '<path d="M4 29l1.5 1.5L24 10l-1.5-1.5z" fill="#8a6a44"/><path d="M22 8l3 3 5-9z" fill="#cfd4dc"/>',
    bow: '<path d="M9 4c12 3 16 15 13 25" fill="none" stroke="#8a6a44" stroke-width="2.6" stroke-linecap="round"/><path d="M9 4L22 29" stroke="#d8cfb8" stroke-width="1"/>',
    arrows: '<path d="M6 27L24 7M9 29L27 10M4 24L21 5" stroke="#8a6a44" stroke-width="1.6"/><path d="M24 7l3-5 1 6zM27 10l3-4v6zM21 5l2-4 2 5z" fill="#b9bec6"/>',
    arrow: '<path d="M6 27L25 7" stroke="#8a6a44" stroke-width="1.8"/><path d="M25 7l3-5 1 7z" fill="#b9bec6"/>',
    backpack: '<rect x="8" y="9" width="16" height="19" rx="5" fill="#8a6a44"/><rect x="11" y="17" width="10" height="7" rx="2" fill="#6b5335"/><path d="M12 9c0-6 8-6 8 0" fill="none" stroke="#5a3d2a" stroke-width="2"/>',
    bandage: '<rect x="6" y="11" width="20" height="11" rx="5.5" fill="#e9e6dc"/><circle cx="11.5" cy="16.5" r="2.4" fill="#b03a30"/>',
    cure: '<path d="M6 22c4-8 9-3 12-8s7-3 8-6" fill="none" stroke="#4a443c" stroke-width="5" stroke-linecap="round"/>',
    ration: '<rect x="6" y="11" width="20" height="12" rx="2" fill="#b89b6a"/><path d="M6 17h20M16 11v12" stroke="#5a3d2a" stroke-width="1.6"/>',
    apple: '<circle cx="16" cy="18" r="8.5" fill="#b5372c"/><path d="M16 10c0-3 2-5 4-5" stroke="#6a4a30" stroke-width="1.6" fill="none"/><ellipse cx="20" cy="15" rx="3" ry="5" fill="#9bb04a" opacity=".55"/>',
    meat: '<ellipse cx="14" cy="17" rx="9" ry="6.5" fill="#a8463f"/><rect x="20" y="15.5" width="9" height="3" rx="1.5" fill="#e9e6dc"/>',
    sunberry: berries('#f2b21c', '#e98a16', '#5d9a3e'), duskberry: berries('#4a3c96', '#2d2466', '#35662c'),
    redcap: cap('#c8382b', true), browncap: cap('#8a5a34', false),
    marshbulb: '<ellipse cx="16" cy="21" rx="7" ry="6" fill="#e8e2c6" stroke="#8a7f66" stroke-width=".6"/><path d="M16 15c-1-5 0-8 1-10M16 15c2-4 4-6 6-7" stroke="#5d9a3e" stroke-width="2" fill="none" stroke-linecap="round"/>',
    thornfruit: '<circle cx="16" cy="17" r="7" fill="#6f8f3a"/><path d="M16 10V5M9 17H4M23 17h5M11 12L7 8M21 12l4-4M11 22l-4 4M21 22l4 4M16 24v5" stroke="#44642a" stroke-width="1.8" stroke-linecap="round"/>'
  };
  UI.icon = t => '<svg viewBox="0 0 32 32" aria-hidden="true">' + (ICON[t] || '') + '</svg>';

  // ------------------------------------------------------------------ messages
  const lastMsg = { text: '', at: 0 };
  UI.msg = function (text, tone, secs) {      // (secs: how long it stays, for a long one)
    const now = performance.now();
    if (text === lastMsg.text && now - lastMsg.at < 1500) return;
    lastMsg.text = text; lastMsg.at = now;
    const box = $('msgs'), d = document.createElement('div');
    d.textContent = text; if (tone) d.className = tone;
    box.prepend(d);
    while (box.children.length > 2) box.lastChild.remove();      // (two at a time: more is a wall of words)
    const ms = secs ? secs * 1000 : tone === 'bad' ? 5200 : 3200;
    setTimeout(() => { d.style.opacity = 0; }, ms);
    setTimeout(() => d.remove(), ms + 600);
  };
  UI.feed = function (text) {
    const box = $('feed'), d = document.createElement('div');
    d.textContent = text;
    box.prepend(d);
    while (box.children.length > 5) box.lastChild.remove();
    setTimeout(() => { d.style.opacity = 0; }, 7000);
    setTimeout(() => d.remove(), 7700);
  };
  let bigT = 0;
  UI.big = function (html, secs) { $('big').innerHTML = html; bigT = secs || 0; document.body.classList.toggle('banner', !!html); };
  function flash(id, cls) { const e = $(id); e.className = ''; void e.offsetWidth; e.className = 'on ' + (cls || ''); }
  UI.ctext = function (text, cls) { $('ctext').textContent = text; flash('ctext', cls); };

  // ------------------------------------------------------------------ belt, backpack, logbook
  let beltSig = '';
  function slotHtml(s, i, sel, key) {
    return '<div class="slot' + (sel ? ' sel' : '') + '" data-i="' + i + '" tabindex="-1">' + (key ? '<em>' + key + '</em>' : '') + (s ? UI.icon(s.type) + (s.n > 1 ? '<b>' + s.n + '</b>' : '') : '') + '</div>';
  }
  UI.belt = function (me) {
    const sig = me.belt.map(s => s ? s.type + s.n : '-').join(',') + '|' + me.sel + '|' + me.arrowsN + '|' + L('Arrows');
    if (sig === beltSig) return;
    beltSig = sig;
    let h = '';
    for (let i = 0; i < 4; i++) h += slotHtml(me.belt[i], i, i === me.sel, i + 1);
    if (me.arrowsN > 0 || me.belt.some(s => s && s.type === 'bow')) h += '<div id="ammo">' + L(me.arrowsN === 1 ? '1 arrow' : '{n} arrows', { n: me.arrowsN }) + '</div>';
    $('belt').innerHTML = h;
    if (UI.packOpen) renderPack();
  };
  let pick = null;                         // the slot clicked first in the backpack panel: [group 0/1, index]
  function renderPack() {
    const me = HK.Match.me;
    if (!me) return;
    let h = '';
    for (let i = 0; i < 4; i++) h += slotHtml(me.belt[i], '0:' + i, i === me.sel, i + 1);
    $('packBelt').innerHTML = h;
    h = '';
    if (me.pack) for (let i = 0; i < me.pack.length; i++) h += slotHtml(me.pack[i], '1:' + i, false, '');
    $('packBag').innerHTML = h;
    $('packBag').hidden = !me.pack;
    let info = L(me.pack ? HK.isTouch ? 'Tap a thing, then another place to move it there.' : 'Click a thing, then another place to move it there.' : 'No backpack yet: you carry four things on your belt. A backpack holds six more.');
    if (pick) {
      const g = pick[0] ? me.pack : me.belt, s = g && g[pick[1]];
      const el = document.querySelector('#pack .slot[data-i="' + pick[0] + ':' + pick[1] + '"]');
      if (el) el.classList.add('pick');
      if (s) { const d = HK.ITEMS[s.type], what = d.kind === 'food' ? (d.forage ? 'food. Check the logbook before you eat it.' : 'food, always safe to eat.') : d.kind === 'heal' ? 'heals a good part of your health.' : d.kind === 'cure' ? 'cures poison.' : ''; info = L(d.name) + (s.n > 1 ? ' ×' + s.n : '') + (what ? ' — ' + L(what) : ''); }
    }
    $('packInfo').textContent = info;
    const s = pick && ((pick[0] ? me.pack : me.belt) || [])[pick[1]];
    $('packUse').disabled = !s; $('packDrop').disabled = !s;
    $('packUse').textContent = L(s ? (HK.ITEMS[s.type].kind === 'food' ? 'Eat' : HK.ITEMS[s.type].kind === 'weapon' ? 'Hold' : 'Use') : 'Use');
  }
  UI.togglePack = function (on) {
    const me = HK.Match.me;
    on = on == null ? !UI.packOpen : on;
    if (on && (!me || !me.alive || UI.screen)) return;
    if (on) { UI.toggleMap(false); if (HK.isTouch) UI.toggleLog(false); }      // (they would lie on top of each other)
    UI.packOpen = on; pick = null; onPack = false;
    $('pack').hidden = !on;
    if (on) { renderPack(); if (document.pointerLockElement) document.exitPointerLock(); }
    else HK.Game.relock();
  };
  // (on a phone the Pack button opens it as the finger comes down, and the click that finger ends with lands on whatever slot is under it by then)
  let onPack = false;
  function packClick(e) {
    if (HK.isTouch && !onPack) return; onPack = false;
    const el = e.target.closest('.slot');
    const me = HK.Match.me;
    if (!el || !me) return;
    const p = el.dataset.i.split(':').map(Number);
    if (pick && (pick[0] !== p[0] || pick[1] !== p[1])) {
      const ga = pick[0] ? me.pack : me.belt, gb = p[0] ? me.pack : me.belt, a = ga[pick[1]], b = gb[p[1]];
      if (a && b && a.type === b.type && (HK.ITEMS[a.type].stack || 1) > 1) { const k = Math.min(HK.ITEMS[a.type].stack - b.n, a.n); b.n += k; a.n -= k; if (a.n <= 0) ga[pick[1]] = null; }
      else { ga[pick[1]] = b; gb[p[1]] = a; }
      pick = null; me.refreshItem(); me.wp.fresh = false; me.changed();
    } else pick = pick ? null : p;
    renderPack();
  }
  function packUse() {
    const me = HK.Match.me;
    if (!pick || !me) return;
    const g = pick[0] ? me.pack : me.belt, s = g[pick[1]];
    if (!s) return;
    const d = HK.ITEMS[s.type];
    if (d.kind === 'weapon') {
      if (pick[0]) { const held = me.belt[me.sel]; me.belt[me.sel] = s; g[pick[1]] = held; me.refreshItem(); me.wp.fresh = false; me.changed(); }
      else me.select(pick[1]);
    } else if (me.consume(d.kind, s.type)) { UI.togglePack(false); return; }
    pick = null; renderPack();
  }
  function packDrop() {
    const me = HK.Match.me;
    if (!pick || !me) return;
    me.dropStack(me.takeFromSlot(pick[0] ? me.pack : me.belt, pick[1]));
    pick = null; renderPack();
  }

  const LOOK = { sunberry: 'yellow-orange berries, by bushes', duskberry: 'dark violet berries, by bushes', redcap: 'red cap with white spots, under trees', browncap: 'plain brown cap, under trees', marshbulb: 'white bulb with green shoots, at the water', thornfruit: 'green and spiky, among rocks' };
  // the kinds of contender (match.js: KINDS): their name, and what the logbook says of one once you have met it
  const KIND = UI.KIND = {
    lurker: ['Lurker', 'leaves on the shoulders. Waits in a thick bush for someone to walk by. Go round big bushes, or strike first.'],
    hunter: ['Hunter', 'red paint on the face and arms. Goes after people by day and rests by night. Keep out of sight until dark.'],
    keeper: ['Crate keeper', 'a broad pale strap across the chest. Heads for every supply crate and stays beside it. Get there first, or come well armed.'],
    wader: ['Wader', 'pale mud up the legs. Keeps to the edge of the water. Run away from the pond and they let you go.']
  };
  const whoHtml = M => '<h3>' + L('Contenders') + '</h3>' + M.KINDS.map(k => '<p>' + (M.met[k] ? '<b>' + L(KIND[k][0]) + '</b>: ' + L(KIND[k][1]) : '<b>?</b> ' + L('A kind you have not met yet.')) + '</p>').join('');
  let logAt = -1;
  UI.logScroll = function (px) { const e = $('logbook').querySelector('.pg'); if (e) e.scrollTop += px; };
  function renderLog() {
    const M = HK.Match, p = UI.logPage;
    let h = '';
    if (p === 0) {
      if (M.mine) M.mine.read = true;      // (entity.js: eatKey)
      h = '<h3>' + L('What you can forage') + '</h3><p class="new">' + L('Which ones are deadly changes every match. Look here each time.') + '</p>';
      for (const t of HK.FORAGE) {
        const tox = M.toxic[t] || 0;
        h += '<div class="row">' + UI.icon(t) + '<div><b>' + L(HK.ITEMS[t].name) + '</b><span class="v ' + (tox === 2 ? 'no">' + L('DEADLY. Do not eat.') : tox === 1 ? 'ill">' + L('Makes you sick.') : 'ok">' + L('Safe to eat.')) + '</span><br><span style="font-size:17px;opacity:.75">' + L(LOOK[t]) + '</span></div></div>';
      }
    } else if (p === 1) {
      const row = (icon, name, line) => '<div class="row">' + UI.icon(icon) + '<div><b>' + L(name) + '</b>' + L(line) + '</div></div>';
      h = '<h3>' + L('Always safe') + '</h3><p class="new">' + L('Safe wild food mends you a little. So does sleep, unless your stomach is empty.') + '</p>' + row('apple', 'Wild apple', 'under oaks') + row('ration', 'Dried ration', 'from the stone ring and caches') + row('meat', 'Raw meat', 'from deer, boar and wolves') +
        '<h3 style="margin-top:10px">' + L('If you eat the wrong thing') + '</h3>' + row('cure', 'Charcoal root', 'cures poison. Deadly food kills in about a quarter of a minute without it.') + row('bandage', 'Bandage', 'mends wounds, not poison.');
    } else if (p === 2) {
      if (M.wild != null) h += whoHtml(M);
      h += '<h3>' + L('Beasts') + '</h3>' + ['<b>Wolves</b> keep their distance by day and hunt at night, in packs. They are faster than you. They cannot climb: get up a tree and wait them out, or stand and fight.',
        '<b>Boars</b> charge anyone who comes close. They cannot turn quickly, so step aside, then strike while they catch their breath.', '<b>Deer</b> run. Their meat is worth the arrow.'].map(t => '<p>' + L(t) + '</p>').join('');
    } else if (p === 4) {
      h = '<h3>' + L('Dangers of the forest') + '</h3>' + (M.wild != null ? '<p class="new">' + L('This match the wild side is the {dir}: most dangers strike there, and supply crates land there. The other side is quieter, with less to find.', { dir: L(HK.Arena.dirName(M.wild)) }) + (M.crows ? ' ' + L('The first crate is different: it can land on either side.') : '') + '</p>' : '') + ['<b>Keep moving.</b> Trouble breaks out where people are, more often near fights and near anyone who stays in one place too long, hiding or not.', '<b>Stormfront.</b> Lightning walks across the ground, and picks out anyone who stands still: a ring of light marks the spot a moment before it lands. It goes for trees and runs through water. Keep moving in the open, or duck.',
        '<b>Scalding vents.</b> Each one hisses, then blows, and new ones open under anyone who lingers. Cross between blasts.', '<b>Wildfire.</b> A line of flame, slower than a run. Get ahead of it or into water. Burnt ground is safe.',
        '<b>Carrion flock.</b> Crows mob anyone in the open. Stand under a tree.', '<b>Hunting pack.</b> Hounds run down whoever is nearest. They cannot climb.',
        '<b>Gale.</b> Trees rock, then fall with the wind where a band of light shows. Open ground is safe.',
        '<b>Stampede.</b> Wild oxen charge through in three groups, each down a lane lit on the ground. Step out of the lane, climb, or tuck in right behind a big rock.',
        '<b>Flash flood.</b> A pond swells into a lake, and a whirlpool opens in the middle: if you swim, its current carries you round, and its eye drags you under. Get to high ground, or up a tree, before the water rises.',
        '<b>Supply crates</b> of good gear drift down a few times a match. Yellow smoke marks where. Do not stand under one.'].map(t => '<p>' + L(t) + '</p>').join('');
    } else {
      h = '<h3>' + L('Staying alive') + '</h3>' + ['A swing must pass through someone to hurt them. Raise your guard as a blade comes in. Raise it at the last moment and you <b>parry</b>: they stagger, and your next cut is quick.',
        'Blocking costs stamina. With none left, your guard breaks.', 'Two swings that meet <b>clash</b>. Nobody is hurt.', 'Sleep at night to rest, somewhere wolves cannot reach.',
        '<b>Hide</b> by crouching in a thick bush: anyone more than a few steps off walks right past. Moving, or a swing, gives you away.',
        '<b>Footsteps carry.</b> Running is heard a long way off, walking closer by. Creep up crouched and nobody hears you until you are at their back.'].map(t => '<p>' + L(t) + '</p>').join('');
    }
    // the page scrolls inside the book when it is taller than the screen (a phone held sideways); the buttons stay put
    h = '<div class="pg">' + h + '</div>';
    h += '<nav><button id="logPrev" aria-label="' + esc(L('Previous page')) + '">&#8249;</button><span>' + L('Page {p} of {n}', { p: p + 1, n: 5 }) + '</span><button id="logShut">' + L('Close') + '</button><button id="logNext" aria-label="' + esc(L('Next page')) + '">&#8250;</button></nav>';
    // with a mouse the game has hold of the pointer, so the buttons can't be clicked: say which keys do it
    if (!HK.isTouch) h += '<div class="how">' + L('← → turn the page · ↑ ↓ or wheel: read on · L: close') + '</div>';
    const was = $('logbook').querySelector('.pg'), top = was && logAt === p ? was.scrollTop : 0; logAt = p;
    $('logbook').innerHTML = h; $('logbook').querySelector('.pg').scrollTop = top; $('logbook').setAttribute('aria-label', L('Logbook'));
  }
  UI.toggleLog = function (on) {
    on = on == null ? !UI.logOpen : on;
    if (on && UI.screen) return;
    UI.logOpen = on;
    if (on) { if (HK.isTouch) { UI.toggleMap(false); if (UI.packOpen) UI.togglePack(false); } renderLog(); }
    $('logbook').classList.toggle('on', on);
  };
  UI.logFlip = function (d) { UI.logPage = (UI.logPage + d + 5) % 5; if (UI.logOpen) renderLog(); };

  // ------------------------------------------------------------------ the map (north up)
  let mapBg = null, mapT = 0;
  UI.mapOpen = false;
  function drawMap() {
    const M = HK.Match, me = M.me, W = HK.World, cv = $('mapCv'), ctx = cv.getContext('2d'), S = cv.width;
    // (a phone shows the picture smaller than it is drawn: the words and what belongs to them grow by as much, to be read at 11 to 12 pixels)
    const k = clamp(S / (cv.clientWidth || S) * 0.92, 1, 2.4), font = (w, px) => w + ' ' + Math.round(px * k) + 'px "Barlow Condensed", sans-serif';
    const words = [], put = (t, x, y, col, must) => { const w = ctx.measureText(t).width / 2 + 2, h = 12 * k; x = clamp(x, w, S - w); if (!must && words.some(q => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y) < h)) return; words.push([x, y, w]); ctx.lineWidth = 3 * k; ctx.lineJoin = 'round'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); };
    if (!mapBg) mapBg = W.mapImage(230);
    const px = v => (v + W.HALF) / W.SIZE * S;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(mapBg, 0, 0, S, S);
    // the stone ring
    ctx.fillStyle = '#e0863a'; ctx.beginPath(); ctx.arc(px(0), px(0), 4, 0, 7); ctx.fill();
    const z = M.zone;
    if (z) {
      // fog outside the wall
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, S, S); ctx.moveTo(px(z.x) + z.r / W.SIZE * S, px(z.z)); ctx.arc(px(z.x), px(z.z), z.r / W.SIZE * S, 0, Math.PI * 2, true); ctx.closePath(); ctx.fillStyle = 'rgba(214,226,230,0.5)'; ctx.fill('evenodd'); ctx.restore();
      ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(px(z.x), px(z.z), z.r / W.SIZE * S, 0, 7); ctx.stroke();
      if (z.nr < z.r - 1) { ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(px(z.nx), px(z.nz), z.nr / W.SIZE * S, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    }
    // what the arena has let loose: a patch in its colour (a wildfire also shows how far its front has come)
    const AR = HK.Arena, tm = M.time();
    ctx.font = font(700, 12); ctx.textAlign = 'center';
    for (const e of AR.events) {
      if (!e.placed || e.done || tm < e.ta || tm > e.te) continue;
      const d = AR.DEF[e.kind], cx = px(e.x), cy = px(e.z), rr = e.r / W.SIZE * S;
      if (d.gift) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = d.map; ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 2; ctx.fillRect(-5, -5, 10, 10); ctx.strokeRect(-5, -5, 10, 10); ctx.restore();
        ctx.strokeStyle = 'rgba(0,0,0,.7)'; put(L(d.name), cx, cy - 8 - 3 * k, d.map, true);
        continue;
      }
      ctx.globalAlpha = 0.3; ctx.fillStyle = d.map; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.fill();
      ctx.globalAlpha = 1; ctx.lineWidth = 2; ctx.strokeStyle = d.map; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.stroke();
      if (e.kind === 'herd' && e.waves) {
        for (const w of e.waves) {
          if (tm > w.t1) continue;
          const half = Math.sqrt(Math.max(0, e.r * e.r - w.off * w.off)), ox = e.x - e.uz * w.off, oz = e.z + e.ux * w.off;
          const x0 = px(ox - e.ux * half), y0 = px(oz - e.uz * half), x1 = px(ox + e.ux * half), y1 = px(oz + e.uz * half), ah = 7, an = Math.atan2(y1 - y0, x1 - x0);
          ctx.globalAlpha = tm < w.t0 - 4 ? 0.45 : 0.9; ctx.lineWidth = Math.max(3, w.hw * 2 / W.SIZE * S); ctx.strokeStyle = d.map;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          ctx.fillStyle = d.map; ctx.beginPath(); ctx.moveTo(x1 + Math.cos(an) * ah, y1 + Math.sin(an) * ah); ctx.lineTo(x1 + Math.cos(an + 2.5) * ah, y1 + Math.sin(an + 2.5) * ah); ctx.lineTo(x1 + Math.cos(an - 2.5) * ah, y1 + Math.sin(an - 2.5) * ah); ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      if (e.kind === 'fire') {
        const s = clamp(AR.frontAt(e, tm), -e.r, e.r), half = Math.sqrt(Math.max(0, e.r * e.r - s * s));
        ctx.lineWidth = 3; ctx.strokeStyle = '#ffd24a'; ctx.beginPath();
        ctx.moveTo(px(e.x + e.ux * s - e.uz * half), px(e.z + e.uz * s + e.ux * half)); ctx.lineTo(px(e.x + e.ux * s + e.uz * half), px(e.z + e.uz * s - e.ux * half)); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(0,0,0,.7)'; put(L(d.name), cx, cy + 4 * k, '#fff', true);
    }
    // landmarks, by name
    ctx.font = font(600, 12); ctx.textAlign = 'center'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; put(L('Stone Ring'), px(0), px(0) - 8, '#fff', true);
    for (const l of (W.landmarks || [])) {
      ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.arc(px(l.x), px(l.z), 3.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px(l.x), px(l.z), 2, 0, 7); ctx.fill();
      put(L(l.name), px(l.x), px(l.z) - 7, '#fff');      // (a name that would lie across another waits)
    }
    const s = me && me.alive ? me : M.byId(M.spec);
    if (s) {
      // you: an arrow pointing the way you face (yaw 0 faces south, +z, which is down the map)
      ctx.save(); ctx.translate(px(s.pos.x), px(s.pos.z)); ctx.rotate(-s.yaw); ctx.scale(Math.sqrt(k), Math.sqrt(k));
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(6.5, -7); ctx.lineTo(0, -3.5); ctx.lineTo(-6.5, -7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    // the wild side of the ring: its edge drawn thick, and named
    if (M.wild != null && z && z.nr > 14) {
      const a = Math.PI / 2 - M.wild, R = z.nr / W.SIZE * S, X = px(z.nx), Z = px(z.nz);
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,155,80,.9)'; ctx.beginPath(); ctx.arc(X, Z, R, a - 1.1, a + 1.1); ctx.stroke();
      ctx.font = font(700, 13); ctx.lineWidth = 3 * k; ctx.strokeStyle = 'rgba(0,0,0,.7)';
      const tx = clamp(X + Math.cos(a) * (R - 26), 34 * k, S - 34 * k), ty = clamp(Z + Math.sin(a) * (R - 14), 30, S - 8); ctx.strokeText(L('wild side'), tx, ty); ctx.fillStyle = '#ffb27a'; ctx.fillText(L('wild side'), tx, ty);
    }
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = font(700, 15); ctx.textAlign = 'center'; ctx.fillText('N', S / 2, 1 + 15 * k);
  }
  UI.toggleMap = function (on) {
    on = on == null ? !UI.mapOpen : on;
    if (on && (UI.screen || !HK.Match.me)) return;
    if (on && UI.packOpen) UI.togglePack(false);
    if (on && HK.isTouch) UI.toggleLog(false);
    UI.mapOpen = on; $('map').hidden = !on;
    if (on) drawMap();
  };

  // ------------------------------------------------------------------ screens
  const recLine = () => { const o = HK.record(); return o.m ? L(o.b ? 'Matches: {m} · Wins: {w} · Best place: {b}' : 'Matches: {m} · Wins: {w}', { m: o.m, w: o.w, b: o.b }) : ''; };      // (no best place yet: nothing was done in any of them)
  // your name with the title you wear (goals.js)
  const titled = name => { const t = HK.Goals.title(); return t ? L('{name}, {title}', { name, title: t }) : ''; };
  const recHtml = name => { const t = titled(name), r = recLine(); return (t ? '<b>' + esc(t) + '</b>' + (r ? '<br>' : '') : '') + esc(r); };
  function drawRec() {
    $('rec').innerHTML = recHtml(HK.settings.name || L('You')); $('rec').hidden = !$('rec').textContent;
    const l = HK.Goals.state(); $('goalSum').textContent = L('Goals: {n} of {of}', { n: l.filter(g => g.done).length, of: l.length });
    $('goals').innerHTML = l.map(g => '<li' + (g.done ? ' class="done"' : '') + '><span>' + esc(L(g.say)) + '</span>' + (g.done ? '<button class="btn" data-goal="' + g.id + '" aria-pressed="' + g.worn + '">' + esc(L(g.worn ? 'Worn' : 'Wear')) + '</button>' : '<em>' + g.n + ' / ' + g.of + '</em>') + '<small>' + esc(L('Title: {title}', { title: L(g.title) })) + '</small></li>').join('');
  }
  UI.show = function (name) {
    if (name === 'menu') drawRec();
    UI.screen = name || '';
    for (const id of ['menu', 'lobby', 'end', 'pause']) $(id).hidden = id !== name;
    if (name !== 'menu' && UI.lookOpen) $('lookBox').open = false;
    if (name === 'menu' || name === 'pause') $(name === 'menu' ? 'setMenu' : 'setPause').appendChild($('setBox'));      // (one set of settings, on whichever of the two is up)
    $('hud').hidden = !!name && name !== 'pause';      // (the end screen says it all itself)
    $('touch').hidden = !HK.isTouch || !!name; if (name) UI.dropTouch();
    if (name) { if (UI.packOpen) { UI.packOpen = false; $('pack').hidden = true; } UI.toggleLog(false); UI.toggleMap(false); }
    document.body.classList.toggle('paused', name === 'pause');      // (the words across the middle wait underneath: #big)
    fitTouch();
    if (name && document.pointerLockElement) document.exitPointerLock();
  };
  const tag = t => (t ? ' <small class="ttl">' + esc(t) + '</small>' : '');      // (someone's title, beside their name)
  UI.lobby = function (players, isHost, code, note) {
    UI.lobbyArgs = [players, isHost, code, note];
    $('code').textContent = code;
    $('plist').innerHTML = players.map(p => '<li><i style="background:#' + ('000000' + p.color.toString(16)).slice(-6) + '"></i>' + esc(p.you ? L('{name} (you)', { name: p.name }) : p.name) + tag(HK.Goals.titleOf(p.title)) + (p.host ? '<em>' + L('host') + '</em>' : '') + '</li>').join('');
    $('btnStart').hidden = !isHost; $('sBots').disabled = $('sDiff2').disabled = !isHost;
    $('lobbyNote').textContent = L(note || (isHost ? 'Share the code. Up to 12 can play. You start the match.' : 'Waiting for the host to start the match.'));
  };
  // something you need to know when you find yourself back in the lobby (net.js)
  UI.lobbyWarn = function (text) { UI.lobbyMsg = text; $('lobbyErr').textContent = text ? L(text) : ''; };
  UI.end = function (title, line, canWatch) {
    const pl = HK.Match.placed ? HK.Match.placed.p : 0, n = HK.Match.chars.length;
    $('end').className = $('end').className.replace(/ ?\bp[123]\b/g, '') + (pl >= 1 && pl <= 3 && n > 3 ? ' p' + pl : '');      // (the first three: gold, silver, bronze)
    $('endTitle').textContent = title; $('endLine').textContent = line;
    $('btnWatch').hidden = !canWatch; UI.endButtons();
    $('endSum').innerHTML = summary();
    UI.show('end');
  };
  // (no Play again for whoever runs a match the others are still in: net.js)
  UI.endButtons = () => { $('btnAgain').hidden = HK.Match.mode === 'online' && HK.Net.mustStay(); };
  // The end screen's account of the match: your own numbers, then everyone in the order they finished (the last one
  // standing first), each with how they went out, when, and how many they felled. Built from M.log (match.js), which
  // every browser fills from the same deaths, so online it reads the same for everyone.
  function summary() {
    const M = HK.Match, me = M.me, s = M.mine;
    if (!me || !s) return '';
    const over = M.phase === 'end', mine = M.log.find(e => e.id === me.id);
    const t = mine ? mine.t : over ? M.endAt : Math.max(0, M.time());
    const dist = s.dist < 1000 ? Math.round(s.dist) + ' m' : (s.dist / 1000).toFixed(1) + ' km';
    const cell = (v, k) => '<div><b>' + esc(v) + '</b><span>' + esc(L(k)) + '</span></div>';
    let h = '<div class="me">' + cell(mmss(t), 'Time') + cell(me.kills, 'Felled') + cell(s.hits, 'Hits') + cell(s.blocks, 'Blocks') + cell(s.parries, 'Parries') + cell(dist, 'Distance') + cell(s.ate, 'Meals') + '</div>';
    for (const id of HK.Goals.fresh) { const g = HK.Goals.LIST.find(q => q.id === id); h += '<p class="rec goal"><b>' + esc(L('Goal reached: {goal}', { goal: L(g.say) })) + '</b><br>' + esc(L('Your new title: {title}', { title: L(g.title) })) + '</p>'; }
    if (recLine()) h += '<p class="rec">' + (M.placed && M.placed.best ? '<b>' + esc(L('Your best place yet!')) + '</b> ' : '') + recHtml(HK.settings.name || L('You')) + '</p>';
    const row = (place, c, text, when, cls) => '<li' + (cls ? ' class="' + cls + '"' : '') + '><em>' + place + '</em><i style="background:#' + ('000000' + (c.color >>> 0).toString(16)).slice(-6) + '"></i><span>' + esc(text) + tag(c.isLocal ? HK.Goals.title() : HK.Goals.titleOf(c.title)) + '</span><time>' + when + '</time><small>' + (c.kills || 0) + '</small></li>';
    const rows = [], w = over && M.winner ? M.byId(M.winner) : null;
    if (w) rows.push(row(1, w, w === me ? L('You walked out') : L('{name} walked out', { name: w.name }), mmss(M.endAt), 'win' + (w === me ? ' you' : '')));
    if (!over) for (const c of standing(M)) rows.push(row('–', c, c === me ? L('You are still standing') : L('{name} is still standing', { name: c.name }), '', c === me ? 'you' : ''));
    for (const e of M.log.slice().sort((a, b) => a.place - b.place)) rows.push(row(e.place, M.byId(e.id) || e, e.say(), mmss(e.t), e.id === me.id ? 'you' : ''));
    for (const c of M.chars) if (!c.present && c !== w && !M.log.some(e => e.id === c.id)) rows.push(row('–', c, L('{name} left the match', { name: c.name }), '', ''));
    return h + '<div class="h"><span>' + esc(L('How it went')) + '</span><span>' + esc(L('kills')) + '</span></div><ol>' + rows.join('') + '</ol>';
  }

  // ------------------------------------------------------------------ every frame
  const COMPASS = [['S', 0, 1], ['SE', Math.PI / 4, 0], ['E', Math.PI / 2, 1], ['NE', Math.PI * 0.75, 0], ['N', Math.PI, 1], ['NW', -Math.PI * 0.75, 0], ['W', -Math.PI / 2, 1], ['SW', -Math.PI / 4, 0]];
  let cmp = null, cmpW = 0, cache = {};
  window.addEventListener('resize', () => { cmpW = 0; });      // (the compass's width: asked for again only when the window changes)
  function set(id, prop, v) { const k = id + prop; if (cache[k] === v) return; cache[k] = v; const e = $(id); if (prop === 'text') e.textContent = v; else if (prop === 'w') e.style.width = v; else if (prop === 'cls') e.className = v; else if (prop === 'op') e.style.opacity = v; else if (prop === 'html') e.innerHTML = v; }
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
  // ------------------------------------------------------------------ watching, once you are out: who is still standing
  let watchT = 0, watchSig = '', watchQuick = '';
  const standing = M => M.chars.filter(c => c.alive && c.present).sort((a, b) => b.kills - a.kills || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  UI.standing = standing;
  UI.watchPick = function (i) { const M = HK.Match, l = standing(M); if (l[i]) { M.spec = l[i].id; watchT = 0; } };
  function updateWatch(dt, me, M) {
    const on = !me.alive && M.phase === 'play' && !UI.screen;
    if (cache.watching !== on) { cache.watching = on; document.body.classList.toggle('watching', on); $('watch').hidden = !on; watchSig = ''; watchT = 0; if (!on) fitTouch(); }
    if (!on) return;
    const quick = M.spec + '|' + M.aliveCount();                    // someone fell, or you switched: at once
    if (quick !== watchQuick) { watchQuick = quick; watchT = 0; }
    if ((watchT -= dt) > 0) return;
    watchT = 0.25;
    const l = standing(M), sig = l.map(c => c.id + ':' + c.kills + ':' + Math.round(c.hp / 4)).join(',') + '|' + M.spec + '|' + L('Still standing');
    if (sig === watchSig) return;
    watchSig = sig;
    let h = '<div class="h"><span>' + esc(L('Still standing')) + '</span><span>' + esc(L('kills')) + '</span></div><ol>';
    l.forEach((c, i) => {
      h += '<li data-i="' + i + '"' + (c.id === M.spec ? ' class="on"' : '') + '><em>' + (!HK.isTouch && i < 9 ? i + 1 : '') + '</em><span>' + esc(c.name) + '</span><small>' + c.kills +
        '</small><i><u style="width:' + clamp(Math.round(c.hp), 0, 100) + '%"></u></i></li>';
    });
    $('watch').innerHTML = h + '</ol><p>' + esc(L(HK.isTouch ? 'Tap a name to follow them' : 'Click to switch, or press their number')) + '</p>';
  }
  // (the same words in the title that comes up as something is let loose and in the line at the top: HK.Arena.where)
  const WHERE = { in: 'you are in it', path: 'in its path', high: 'on high ground', clear: 'out of its path' };
  // (each part of the line stays whole when it takes two rows)
  const parts = s => s.split(' · ').map((q, i, l) => '<span>' + esc(q) + (i < l.length - 1 ? ' ·' : '') + '</span>').join(' ');
  let wayT = 0, way = null;
  UI.update = function (dt, me, camYaw, view) {
    const M = HK.Match;
    if (bigT > 0 && !(HK.Game.paused && M.mode !== 'online')) { bigT -= dt; if (bigT <= 0) { $('big').innerHTML = ''; document.body.classList.remove('banner'); } }
    if (!me) return;
    updateWatch(dt, me, M);
    if (UI.mapOpen) { mapT -= dt; if (mapT <= 0) { mapT = 0.25; drawMap(); } }
    if (M.phase === 'count') {
      const left = -M.time();
      const tips = HK.isTouch && !!$('msgs').firstChild;      // (a phone has no room for both: the first tips, then this line)
      document.body.classList.toggle('tips', tips);
      UI.big(left > 0 ? Math.ceil(left) + (tips ? '' : '<small>' + L('You start with nothing. Pick what you will run for.') + '</small>') : '', 0);
    }
    set('bHp', 'w', clamp(me.hp, 0, 100) + '%');
    set('bSt', 'w', clamp(me.stamina, 0, 100) + '%');
    set('bHu', 'w', clamp(me.hunger, 0, 100) + '%');
    set('bRe', 'w', clamp(me.rest, 0, 100) + '%');
    const bars = UI.bars || (UI.bars = document.querySelectorAll('#vitals .bar'));
    const low = [me.hp < 30, false, me.hunger < 15, me.rest < T.TIRED_AT];
    for (let i = 0; i < 4; i++) { const k = 'low' + i; if (cache[k] !== low[i]) { cache[k] = low[i]; bars[i].classList.toggle('low', low[i]); } }
    UI.belt(me);
    set('aliveN', 'text', String(M.aliveCount()));
    set('killN', 'text', String(me.kills));
    set('clock', 'text', M.phase === 'count' ? L('Get ready') : HK.Sky.clockText());
    // the fog wall
    const z = M.zone;
    if (M.phase !== 'count') document.body.classList.remove('tips');
    if (z && M.phase === 'play') {      // (over: nothing to run from)
      const out = me.alive && me.inFog;
      const txt = out ? L('You are in the fog. Get back inside the wall.') : z.shrinking ? L('The fog is closing in') : z.nextIn > 0 ? L('Fog closes in {t}', { t: mmss(z.nextIn) }) : L('The fog has closed');
      set('zoneLine', 'text', txt); set('zoneLine', 'cls', out ? 'bad' : '');
      set('fogv', 'op', out ? 0.4 : 0);
    } else { set('zoneLine', 'text', ''); set('fogv', 'op', 0); }
    // what the arena has let loose nearest to you
    const hp = me.alive ? me.pos : (view || me.pos), tn = M.time(), hz = M.phase === 'play' ? HK.Arena.nearest(hp.x, hp.z, tn) : null;
    let gf = null;
    if (hz) {
      const d = HK.Arena.DEF[hz.kind], dist = Math.hypot(hz.x - hp.x, hz.z - hp.z), secs = Math.ceil(hz.ts - tn);
      const w = HK.Arena.where(hz, hp.x, hp.z, tn);
      const far = L('{m} m {dir}', { m: Math.round(Math.max(0, dist - (hz.kind === 'pack' ? 0 : hz.r)) / 5) * 5, dir: L(HK.Arena.dirName(Math.atan2(hz.x - hp.x, hz.z - hp.z))) });
      // (in the way of a stampede: how long until it gets here; of a fire: how far off the flames are)
      const wait = w.k === 'path' && w.s != null ? (w.s > 0.5 ? ' · ' + Math.ceil(w.s) + ' s' : '') : w.k === 'path' && secs <= 0 ? ' · ' + L('flames {m} m off', { m: Math.max(5, Math.round(w.m / 5) * 5) }) : secs > 0 ? ' · ' + secs + ' s' : '';
      set('hazLine', 'html', parts(L(d.name) + ' · ' + (hz.kind === 'pack' && secs <= 0 ? L('on the hunt') : WHERE[w.k] ? L(WHERE[w.k]) : far) + wait));
      set('hazLine', 'cls', w.k === 'in' || w.k === 'path' ? 'bad' : '');
    } else if ((gf = M.phase === 'play' ? HK.Arena.gift(hp.x, hp.z, tn) : null)) {
      const secs = Math.ceil(gf.ts - tn), under = secs > 0 && HK.Arena.unsafe(hp.x, hp.z, tn, 0) === gf;
      const far = L('{m} m {dir}', { m: Math.round(Math.hypot(gf.x - hp.x, gf.z - hp.z) / 5) * 5, dir: L(HK.Arena.dirName(Math.atan2(gf.x - hp.x, gf.z - hp.z))) });
      set('hazLine', 'html', parts(L('Supply crate') + ' · ' + (under ? L('right above you') : far) + (secs > 0 ? ' · ' + secs + ' s' : ' · ' + L('landed'))));
      set('hazLine', 'cls', under ? 'bad' : 'good');
    } else set('hazLine', 'html', '');
    // compass
    if (!cmp) {
      cmp = [];
      const box = $('compass');
      for (const c of COMPASS) { const s = document.createElement('span'); s.dataset.en = c[0]; if (c[2]) s.className = 'cd'; box.appendChild(s); cmp.push({ el: s, a: c[1] }); }
      const mk = document.createElement('span'); mk.className = 'mk'; mk.dataset.en = '◆ ring'; box.appendChild(mk); cmp.ring = mk;
      const zn = document.createElement('span'); zn.className = 'mk zn'; zn.dataset.en = '● no fog'; box.appendChild(zn); cmp.zone = zn;
      const hm = document.createElement('span'); hm.className = 'mk hz'; hm.dataset.en = '▲ danger'; box.appendChild(hm); cmp.haz = hm;
      const gm = document.createElement('span'); gm.className = 'mk gf'; gm.dataset.en = '■ crate'; box.appendChild(gm); cmp.gift = gm;
      cmp.label = () => { for (const e of box.children) e.textContent = L(e.dataset.en); };
      cmp.label();
    }
    if (!cmpW) cmpW = $('compass').clientWidth || 0; const w = cmpW || 300, pxr = w / 2.6;
    const place = (el, a, show) => { const d = HK.wrap(a - camYaw); if (show === false || Math.abs(d) > 1.35) { el.style.display = 'none'; } else { el.style.display = ''; el.style.left = (w / 2 - d * pxr) + 'px'; } };
    for (const c of cmp) place(c.el, c.a);
    const p = view || me.pos;
    place(cmp.ring, Math.atan2(-p.x, -p.z), Math.hypot(p.x, p.z) > 40);
    // (where there will be no fog, and that is all it says: round anything on the way there, or not at all if there is no way round)
    if ((wayT -= dt) <= 0 && z) { wayT = 0.5; way = HK.Arena.wayRound(p.x, p.z, z.nx, z.nz, tn); }
    if (z) place(cmp.zone, way || 0, way != null && z.nr < 290 && Math.hypot(z.nx - p.x, z.nz - p.z) > z.nr * 0.6);
    place(cmp.haz, hz ? Math.atan2(hz.x - p.x, hz.z - p.z) : 0, !!hz && Math.hypot(hz.x - p.x, hz.z - p.z) > (hz.kind === 'pack' ? 6 : hz.r * 0.5));
    const gc = M.phase === 'play' ? HK.Arena.gift(p.x, p.z, tn) : null;
    place(cmp.gift, gc ? Math.atan2(gc.x - p.x, gc.z - p.z) : 0, !!gc && Math.hypot(gc.x - p.x, gc.z - p.z) > 8);
    // markers that point the same way: keep the more urgent one, and let it cover the letter underneath
    const mks = [cmp.haz, cmp.zone, cmp.gift, cmp.ring], shown = el => el.style.display !== 'none', at = el => parseFloat(el.style.left);
    for (let i = 1; i < mks.length; i++) for (let j = 0; j < i; j++) if (shown(mks[i]) && shown(mks[j]) && Math.abs(at(mks[i]) - at(mks[j])) < 70) mks[i].style.display = 'none';
    for (const c of cmp) if (shown(c.el)) for (const m of mks) if (shown(m) && Math.abs(at(c.el) - at(m)) < 40) { c.el.style.display = 'none'; break; }
    // status chips
    let st = '';
    const chip = (t, calm) => '<span' + (calm ? ' class="calm"' : '') + '>' + L(t) + '</span>';
    if (me.burnT > 0) st += chip('On fire');
    if (me.mobK >= 1) st += chip('Mobbed');
    if (me.poison) st += chip('Poisoned');
    if (me.sickT > 0) st += chip('Sick');
    if (me.hunger <= 0) st += chip('Starving'); else if (me.hunger < 15) st += chip('Hungry');
    if (me.rest <= 0) st += chip('Exhausted', true); else if (me.rest < T.TIRED_AT) st += chip('Tired', true);
    if (me.concealed) st += chip('Hidden', true);
    set('status', 'html', st);
    // after a parry: the moment to strike back, under the aiming dot, with the time left running out
    const op = me.alive && me.riposteT > 0; set('open', 'op', op ? 1 : 0); if (op) $('open').lastChild.firstChild.style.width = clamp(me.riposteT / 1.1, 0, 1) * 100 + '%';
    // bow draw
    set('drawbar', 'op', me.act.type === 'draw' ? 1 : 0);
    if (me.act.type === 'draw') $('drawbar').firstChild.style.width = (me.drawK * 100) + '%';
    // hurt vignette: stronger the lower your health
    const v = me.alive ? Math.max(UI.hurtK || 0, me.hp < 35 ? (35 - me.hp) / 60 : 0) : 0.22;
    UI.hurtK = Math.max(0, (UI.hurtK || 0) - dt * 1.4);
    $('vig').style.opacity = v.toFixed(2);
    if (me.sleeping) set('sleepT', 'text', me.rest >= 100 ? L(HK.isTouch ? 'Fully rested. Move to get up.' : 'Fully rested. Press any move key to get up.') : L('Rest {n}% · move to get up', { n: Math.round(me.rest) }));
  };
  // a red arc round the reticle on the side a hit came from (angle: 0 ahead, + to the left)
  UI.dmgDir = function (angle) {
    const e = $('dmgdir');
    e.style.transform = 'rotate(' + (-angle) + 'rad)';
    e.className = ''; void e.offsetWidth; e.className = 'on';
  };
  UI.prompt = function (text, key) {
    if (HK.Match.phase === 'end') text = '';
    const e = $('prompt'), k = text ? (HK.isTouch || !key ? '' : '<kbd>' + key + '</kbd>') + esc(text) : '';
    if (cache.prompt === k) return;
    cache.prompt = k; e.hidden = !text; e.innerHTML = k;
  };
  UI.tag = function (name, x, y) {
    const e = $('tag');
    if (!name) { if (cache.tag) { cache.tag = ''; e.style.display = 'none'; } return; }
    cache.tag = name; e.style.display = ''; e.textContent = name; e.style.left = x + 'px'; e.style.top = y + 'px';
  };

  // ------------------------------------------------------------------ touch controls
  const TC = UI.touch = { mx: 0, mz: 0, lx: 0, ly: 0, atk: false, blk: false, run: false, crouch: false, jump: false, use: false, atkEdge: false, eat: false, sleep: false, throwIt: false, drop: false };
  // Every button's word inside its circle, corners and all: a word too long for it at the usual size (Spanish, or a phone
  // that couldn't load the narrow font) is set smaller, never the button.
  function fitTouch() {
    if (!HK.isTouch || $('touch').hidden) return;
    const r = document.createRange();
    for (const b of document.querySelectorAll('#touch .tb')) {
      const room = b.offsetWidth / 2 - 2;
      if (room <= 0) continue;                                      // (not showing: watching)
      b.style.fontSize = ''; r.selectNodeContents(b);
      for (let px = parseFloat(getComputedStyle(b).fontSize); px > 7; px -= 0.5) {
        const t = r.getBoundingClientRect();
        if (Math.hypot(t.width, t.height) / 2 <= room) break;
        b.style.fontSize = px - 0.5 + 'px';
      }
    }
  }
  // Fingers or mouse, whichever was used last (core.js: HK.isTouch)
  let touchOn = false, touchAt = -1e9, sid = null, lid = null;
  // every finger off the glass: when the page goes away or a screen opens, a phone may never say that they lifted
  UI.dropTouch = function () {
    sid = lid = null; TC.mx = TC.mz = TC.lx = TC.ly = 0; for (const k in TC) if (typeof TC[k] === 'boolean') TC[k] = false;
    for (const e of document.querySelectorAll('#touch .tb.on')) e.classList.remove('on'); const n = $('stick').firstElementChild; if (n) n.style.transform = '';
  };
  UI.setTouch = function (on) {
    HK.isTouch = on; document.body.classList.toggle('touch', on);
    if (on && !touchOn) { touchOn = true; initTouch(); }
    if (!on) UI.dropTouch();
    $('touch').hidden = !on || !!UI.screen;
    $('sAssist').checked = HK.settings.assist || on; $('sAssist').disabled = on;
    drawKeys(); fitTouch(); if (HK.Game.howtoDraw) HK.Game.howtoDraw();
    if (on && document.pointerLockElement) document.exitPointerLock();
  };
  function watchPointer() {
    if (HK.canTouch) window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { touchAt = performance.now(); if (!HK.isTouch) UI.setTouch(true); } }, true);
    if (HK.canTouch && HK.hasMouse) for (const t of ['pointermove', 'pointerdown']) window.addEventListener(t, e => {
      if (HK.isTouch && e.pointerType === 'mouse' && performance.now() - touchAt > 800 && (t === 'pointerdown' || Math.abs(e.movementX) + Math.abs(e.movementY) > 2)) UI.setTouch(false);
    }, true);
  }
  function drawKeys() {
    const keys = HK.isTouch
      ? [['Left stick', 'move'], ['Drag the right side', 'look and aim'], ['Hit', 'swing (hold for a heavy cut, or to draw the bow)'], ['Block', 'raise your guard (with a bow: aim)'], ['Use', 'pick up, climb a tree'], ['Belt', 'tap a slot to hold what is in it'], ['Log', 'the logbook: what is safe to eat'], ['Map', 'the forest and the fog wall'], ['Pack', 'your backpack (drop things from here)']]
      : [['W A S D', 'move'], ['W W', 'tap W twice and keep it held to sprint'], ['Mouse', 'look and aim'], ['Click', 'swing. Hold it through the windup for a heavy cut. With a bow: hold to draw, let go to shoot'], ['F', 'heavy cut'], ['Shift', 'hold to raise your guard (or hold the right button). With a bow: aim'], ['C', 'crouch'], ['Space', 'jump'], ['E', 'pick up, climb a tree'], ['1 2 3 4', 'hold what is in that belt slot (or scroll)'], ['Q / G', 'drop / throw what you hold'], ['R', 'eat'], ['L', 'logbook: what is safe to eat'], ['← → ↑ ↓', 'in the logbook: turn the page, read on'], ['M', 'map'], ['Tab', 'backpack'], ['Z', 'sleep'], ['Esc', 'pause']];
    $('keysList').innerHTML = keys.map(k => '<b>' + k[0] + '</b><span>' + k[1] + '</span>').join('');
  }
  function initTouch() {
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fitTouch);
    const stick = $('stick'), nub = stick.firstElementChild;
    const sMove = e => {
      const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
      const l = Math.hypot(dx, dy);
      if (l > 1) { dx /= l; dy /= l; }
      TC.mx = Math.abs(dx) < 0.15 ? 0 : dx; TC.mz = Math.abs(dy) < 0.15 ? 0 : -dy;
      nub.style.transform = 'translate(' + dx * 38 + 'px,' + dy * 38 + 'px)';
    };
    stick.addEventListener('pointerdown', e => { sid = e.pointerId; stick.setPointerCapture(sid); sMove(e); e.preventDefault(); });
    stick.addEventListener('pointermove', e => { if (e.pointerId === sid) sMove(e); });
    const sEnd = e => { if (e.pointerId !== sid) return; sid = null; TC.mx = TC.mz = 0; nub.style.transform = ''; };
    stick.addEventListener('pointerup', sEnd); stick.addEventListener('pointercancel', sEnd);
    const look = $('look');
    let px = 0, py = 0;
    let lt = 0, lx0 = 0, ly0 = 0;
    look.addEventListener('pointerdown', e => { if (lid !== null) return; lid = e.pointerId; px = lx0 = e.clientX; py = ly0 = e.clientY; lt = performance.now(); look.setPointerCapture(lid); });
    look.addEventListener('pointermove', e => { if (e.pointerId !== lid) return; TC.lx += e.clientX - px; TC.ly += e.clientY - py; px = e.clientX; py = e.clientY; });
    const lEnd = e => {
      if (e.pointerId !== lid) return;
      lid = null;
      const M = HK.Match;
      if (e.type === 'pointerup' && performance.now() - lt < 300 && Math.hypot(e.clientX - lx0, e.clientY - ly0) < 12 && M.me && !M.me.alive && M.phase === 'play') HK.Game.cycleSpec();
    };
    look.addEventListener('pointerup', lEnd); look.addEventListener('pointercancel', lEnd);
    const hold = (id, down, up) => {
      const b = $(id);
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); down(); HK.Sfx.unlock(); });
      const end = () => { b.classList.remove('on'); if (up) up(); };
      b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
    };
    hold('tAtk', () => { TC.atk = true; TC.atkEdge = true; }, () => { TC.atk = false; });
    hold('tBlk', () => { TC.blk = true; }, () => { TC.blk = false; });
    hold('tJmp', () => { TC.jump = true; });
    hold('tUse', () => { TC.use = true; });
    hold('tEat', () => { TC.eat = true; });
    hold('tSleep', () => { TC.sleep = true; });
    hold('tThrow', () => { TC.throwIt = true; });
    hold('tPack', () => UI.togglePack());
    // (the tap that opens the menu ends with a click on whatever lies under the finger by then: Resume, on a short phone with the
    // settings open, which shut it again at once)
    let shutUp = 0;
    window.addEventListener('click', e => { if (performance.now() - shutUp < 400) { shutUp = 0; e.preventDefault(); e.stopPropagation(); } }, true);
    window.addEventListener('pointerdown', () => { shutUp = 0; }, true);
    hold('tMenu', () => {}, () => { shutUp = performance.now(); HK.Game.pause(true); });           // (as the finger lifts, so it isn't still down on the screen that opens)
    hold('tLog', () => UI.toggleLog());
    hold('tMap', () => UI.toggleMap());
    // a tap anywhere on the map, or on its cross, shuts it: on an upright phone it lies over the Map button. (Only a tap that
    // began on it: the one that opened it ends with a click on whatever is under the finger by then, and that is the map.)
    let onMap = false;
    $('map').addEventListener('pointerdown', () => { onMap = true; });
    $('map').addEventListener('click', () => { if (onMap) UI.toggleMap(false); onMap = false; });
    const tog = (id, key) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); TC[key] = !TC[key]; b.classList.toggle('on', TC[key]); }); };
    tog('tRun', 'run'); tog('tCr', 'crouch');
  }

  // ------------------------------------------------------------------ your look (the menu's Your look)
  // Hair, beard and clothes by name, the colours as swatches. While it is open the rest of the menu steps aside and the
  // camera comes in on you, standing on a start stone (main.js). What you pick is saved with the settings
  // (settings.look, core.js) and sent to the room when you join (net.js), so everyone sees you as you chose.
  const LOOK_NAMES = { y: ['Masculine', 'Feminine'], f: ['Oval', 'Square', 'Round', 'Narrow', 'Heart', 'Rugged'], h: ['Tousled', 'Long', 'Top knot', 'Cropped', 'Curls', 'Bob', 'Tied back', 'Crest', 'Swept back', 'Bald'], b: ['No beard', 'Stubble', 'Full beard', 'Goatee'], m: ['None', 'Freckles', 'Scar', 'Face paint'], o: ['Tunic', 'Jerkin', 'Vest'], w: ['Nothing', 'Headband', 'Bandana', 'Wool cap'], n: ['Nothing', 'Scarf', 'Hood'] };
  const LOOK_ROWS = [['y', 'Build'], ['f', 'Head'], ['h', 'Hair'], ['c', 'Hair colour'], ['w', 'Headwear'], ['k', 'Skin'], ['e', 'Eyes'], ['b', 'Beard'], ['m', 'Face marks'], ['o', 'Clothes'], ['n', 'Scarf or hood']];
  const hexOf = v => '#' + v.toString(16).padStart(6, '0'), lum = v => 0.3 * (v >> 16 & 255) + 0.59 * (v >> 8 & 255) + 0.11 * (v & 255);
  // the colours in a sensible order: hair dark to fair, skin fair to dark
  const swOrder = k => { const a = [...Array(HK.Body.CHOICES[k]).keys()].sort((i, j) => lum(HK.Body.swatch(k, i)) - lum(HK.Body.swatch(k, j))); return k === 'k' ? a.reverse() : a; };
  const lookIdx = () => { const l = HK.settings.look; return HK.Body.look(0xffffff, l.s, l).idx; };
  function renderLook() {
    const idx = lookIdx();
    $('lookRows').innerHTML = LOOK_ROWS.map(([k, name]) => {
      const v = idx[k], lab = '<span' + (LOOK_NAMES[k] ? '' : ' class="lc"') + '>' + esc(L(name)) + '</span>';
      if (!LOOK_NAMES[k]) return lab + '<div class="sws" role="radiogroup" aria-label="' + esc(L(name)) + '">' + swOrder(k).map((i, n) => '<button class="sw' + (i === v ? ' on' : '') + '" data-k="' + k + '" data-v="' + i + '" role="radio" aria-checked="' + (i === v) + '" aria-label="' + esc(L(name)) + ' ' + (n + 1) + '" style="background:' + hexOf(HK.Body.swatch(k, i)) + '"></button>').join('') + '</div>';
      return lab + '<div class="pick"><button class="ar" data-k="' + k + '" data-d="-1" aria-label="' + esc(L('Previous')) + '">‹</button><b>' + esc(L(LOOK_NAMES[k][v])) + '</b><button class="ar" data-k="' + k + '" data-d="1" aria-label="' + esc(L('Next')) + '">›</button></div>';
    }).join('');
  }
  UI.lookOpen = false;
  function lookDress(on) {
    UI.lookOpen = on; UI.lookFace = false; $('menu').classList.toggle('dress', on);
    if (on) { renderLook(); UI.spin = 0; UI.spinTo = null; }
  }
  function lookPick(e) {
    const b = e.target.closest('button[data-k]');
    if (!b) return;
    const l = HK.settings.look, k = b.dataset.k, n = HK.Body.CHOICES[k], foc = document.activeElement === b;
    l[k] = b.dataset.v != null ? +b.dataset.v : (lookIdx()[k] + +b.dataset.d + n) % n;
    if (k !== 'k') UI.lookFace = k !== 'o' && k !== 'y' && k !== 'n';         // (the camera comes in on your head for a head, hair or beard, back out for the build, clothes or what's round the neck)
    if (k === 'n') UI.spinTo = l.n === 2 ? 2.4 : 0;            // (and turns you round to show a hood lying on your back, back to the front for a scarf)
    HK.Sfx.unlock(); HK.Sfx.play('ui'); HK.saveSettings(); renderLook();
    if (foc) { const q = $('lookRows').querySelector(b.dataset.v != null ? '[data-k="' + k + '"][data-v="' + l[k] + '"]' : '[data-k="' + k + '"][data-d="' + b.dataset.d + '"]'); if (q) q.focus(); }
  }
  // drag the picture (anywhere off the panel) to turn round
  function lookSpin() {
    let px = null;
    const m = $('menu');
    m.addEventListener('pointerdown', e => { if (UI.lookOpen && e.target === m) { px = e.clientX; UI.spinTo = null; try { m.setPointerCapture(e.pointerId); } catch (er) {} } });
    m.addEventListener('pointermove', e => { if (px == null) return; UI.spin = (UI.spin || 0) + (e.clientX - px) * 0.011; px = e.clientX; });
    const up = () => { px = null; };
    m.addEventListener('pointerup', up); m.addEventListener('pointercancel', up);
  }

  // the line under Graphics when Auto has moved a slow computer to Fast (main.js: G.watchFrames)
  UI.qualNote = () => { $('sQualNote').hidden = !(HK.settings.quality === 'auto' && HK.settings.autoFast && !HK.phone); };

  // ------------------------------------------------------------------ set-up
  UI.init = function () {
    const G = HK.Game, s = HK.settings;
    $('name').value = s.name || '';
    $('name').addEventListener('change', e => { s.name = e.target.value.trim().slice(0, 14); HK.saveSettings(); });
    $('sSens').value = s.sens; $('sVol').value = s.volume; $('sInv').checked = s.invertY; $('sQual').value = s.quality;
    $('sSens').addEventListener('input', e => { s.sens = +e.target.value; HK.saveSettings(); });
    $('sVol').addEventListener('input', e => { s.volume = +e.target.value; HK.Sfx.setVolume(s.volume); HK.saveSettings(); });
    $('sMus').value = s.music; $('sMus').addEventListener('input', e => { s.music = +e.target.value; HK.Sfx.setMusic(); HK.saveSettings(); });
    $('sShake').value = s.shake; $('sFlash').checked = s.flash; $('sAssist').checked = s.assist || HK.isTouch; $('sAssist').disabled = HK.isTouch;
    $('sShake').addEventListener('input', e => { s.shake = +e.target.value; HK.saveSettings(); });
    $('sFlash').addEventListener('change', e => { s.flash = e.target.checked; HK.saveSettings(); });
    $('sAssist').addEventListener('change', e => { s.assist = e.target.checked; HK.saveSettings(); });
    $('sInv').addEventListener('change', e => { s.invertY = e.target.checked; HK.saveSettings(); });
    $('sQual').addEventListener('change', e => { s.quality = e.target.value; if (s.quality === 'auto') s.autoFast = false; HK.saveSettings(); G.applyQuality(); UI.qualNote(); });
    UI.qualNote();
    // how good the bots are: one setting, chosen on the menu (solo) or in the lobby (the host's bots)
    for (const id of ['sDiff', 'sDiff2']) {
      $(id).value = HK.BOT_SKILL[s.bots] ? s.bots : 'normal';
      $(id).addEventListener('change', e => { s.bots = e.target.value; $('sDiff').value = $('sDiff2').value = s.bots; HK.saveSettings(); });
    }
    const click = (id, fn) => $(id).addEventListener('click', () => { HK.Sfx.unlock(); HK.Sfx.play('ui'); fn(); });
    const myName = () => { s.name = $('name').value.trim().slice(0, 14); HK.saveSettings(); return s.name || 'Contender'; };
    click('btnSolo', () => G.startSolo(myName()));
    // your look
    $('lookBox').addEventListener('toggle', () => lookDress($('lookBox').open));
    $('lookRows').addEventListener('click', lookPick);
    click('btnFace', () => { const l = s.look; Object.assign(l, lookIdx()); l.s = HK.newLookSeed(); UI.lookFace = true; HK.saveSettings(); renderLook(); });       // (what the rows show stays)
    click('btnLookAll', () => { s.look = Object.assign({ s: HK.newLookSeed() }, HK.LOOK_ANY); UI.lookFace = false; HK.saveSettings(); renderLook(); });
    $('goals').addEventListener('click', e => { const id = e.target.dataset.goal; if (!id) return; HK.Goals.wear(id); drawRec(); const b = $('goals').querySelector('[data-goal=' + id + ']'); if (b) b.focus(); });
    $('name').addEventListener('change', () => setTimeout(drawRec));
    click('btnLookDone', () => { $('lookBox').open = false; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && UI.lookOpen && UI.screen === 'menu') $('lookBox').open = false; });
    lookSpin();
    click('btnJoin', () => { $('menuErr').textContent = ''; G.joinRoom(myName(), $('room').value); });
    $('room').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnJoin').click(); e.stopPropagation(); });
    $('name').addEventListener('keydown', e => e.stopPropagation());
    click('btnStart', () => G.startOnline($('sBots').checked));
    click('btnLeave', () => G.toMenu());
    click('btnAgain', () => G.again());
    click('btnMenu', () => G.toMenu());
    click('btnWatch', () => { UI.show(''); G.relock(); });
    click('btnResume', () => G.pause(false));
    click('btnQuit', () => G.toMenu());
    click('packUse', packUse); click('packDrop', packDrop); click('packClose', () => UI.togglePack(false));
    $('pack').addEventListener('pointerdown', () => { onPack = true; });
    $('packBelt').addEventListener('click', packClick); $('packBag').addEventListener('click', packClick);
    $('logbook').addEventListener('click', e => { if (e.target.id === 'logPrev') UI.logFlip(-1); else if (e.target.id === 'logNext') UI.logFlip(1); else if (e.target.id === 'logShut') UI.toggleLog(false); });
    $('belt').addEventListener('pointerdown', e => { const el = e.target.closest('.slot'); const me = HK.Match.me; if (el && me && me.alive) { me.select(+el.dataset.i); e.preventDefault(); } });
    watchPointer(); UI.setTouch(HK.isTouch);
    // what the game tells us
    $('watch').addEventListener('pointerdown', e => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); HK.Sfx.play('ui'); UI.watchPick(+li.dataset.i); } });
    HK.on('msg', UI.msg);
    HK.on('feed', UI.feed);
    HK.on('inv', () => { beltSig = ''; });
    HK.on('hurt', (dmg, quiet) => { if (!quiet) { UI.hurtK = Math.min(1, 0.35 + dmg / 40); HK.Sfx.play('hurt'); } });
    HK.on('hitmark', (out, part) => { const e = $('hitmark'); e.className = ''; void e.offsetWidth; e.className = 'on' + (part === 'head' ? ' head' : ''); });
    HK.on('combat', what => {
      if (what === 'parry') UI.ctext(L('PARRY'), 'good'); else if (what === 'block') UI.ctext(L('BLOCK'), '');
      else if (what === 'clash') UI.ctext(L('CLASH'), ''); else if (what === 'blocked') UI.ctext(L('BLOCKED'), 'bad'); else if (what === 'parried') UI.ctext(L('PARRIED'), 'bad');
    });
    HK.on('nostam', () => { const b = document.querySelector('#vitals .bar.st'); b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash'); });
    HK.on('kill', name => UI.big('<small>' + esc(L('You felled {name}', { name })) + '</small>', 2.5));
    HK.on('sleep', on => { $('sleep').classList.toggle('on', on); document.body.classList.toggle('asleep', on); });
    HK.on('go', () => { UI.big(L('GO') + (HK.Match.wild != null ? '<small>' + esc(L('Wild side: {dir}. Dangers and crates.', { dir: L(HK.Arena.dirName(HK.Match.wild)) })) + '</small>' : ''), HK.Match.wild != null ? 4 : 1.2); });
    HK.on('met', (k, c) => UI.msg(L('{name} is a {kind}. The logbook says more.', { name: c.name, kind: L(KIND[k][0]) }), '', 5));
    HK.on('hurry', () => { const M = HK.Match; UI.big('<small>' + esc(L('Only {n} left. The fog is hurrying!', { n: M.aliveCount() })) + '</small>', 3); });
    // something has been let loose (arena.js): what, and where it is from you
    HK.on('arena', e => {
      const M = HK.Match, me = M.me, d = HK.Arena.DEF[e.kind];
      if (!me || M.phase !== 'play') return;
      const s = me.alive ? me : (M.byId(M.spec) || me), dist = Math.hypot(e.x - s.pos.x, e.z - s.pos.z), pack = e.kind === 'pack';
      const w = HK.Arena.where(e, s.pos.x, s.pos.z, M.time()), where = WHERE[w.k] ? L(WHERE[w.k]) : L('{m} m to the {dir}', { m: Math.round(Math.max(0, dist - (pack || d.gift ? 0 : e.r)) / 5) * 5, dir: L(HK.Arena.dirName(Math.atan2(e.x - s.pos.x, e.z - s.pos.z))) });
      UI.big('<span class="az' + (d.gift ? ' gift' : '') + '">' + L(d.name) + '</span><small>' + where + '</small>', 3.6);
      if (me.alive && dist < e.r + (pack ? 70 : d.gift ? 160 : 45)) UI.msg(L(d.tip), d.gift ? 'good' : 'bad');
    });
    HK.on('matchStart', () => { beltSig = ''; cache = {}; $('hazLine').textContent = ''; UI.toggleMap(false); $('feed').innerHTML = ''; $('msgs').innerHTML = ''; $('sleep').classList.remove('on'); document.body.classList.remove('asleep'); UI.logPage = 0; });
    // the preview page (a hosted copy outside the site) can't reach the game database: solo only there
    if (window.HK_PREVIEW) { $('onlineBox').hidden = true; $('btnSite').hidden = true; $('draftNote').hidden = false; $('draftNote').textContent = L('Playable preview: you against 11 bots. Online rooms run from the real site, not from this preview page.'); }
    // English / Spanish switched (lang.js): redo what this file put together itself (fixed page text switches by itself)
    document.addEventListener('backroom:lang', () => {
      cache = {}; beltSig = ''; delete cache.prompt;
      fitTouch();
      if (cmp) cmp.label();
      if (UI.logOpen) renderLog();
      if (UI.packOpen) renderPack();
      if (UI.mapOpen) drawMap();
      if (UI.lookOpen) renderLook();
      drawRec();
      if (UI.screen === 'lobby' && UI.lobbyArgs) { UI.lobby.apply(UI, UI.lobbyArgs); UI.lobbyWarn(UI.lobbyMsg); }
      if (UI.screen === 'end' && HK.Game.endInfo) UI.end(HK.Game.endInfo[0](), HK.Game.endInfo[1](), !$('btnWatch').hidden);
    });
    // online play switched off (HK_ONLINE in index.html): nothing about rooms on the menu, and an old invite link says so once
    if (!window.HK_ONLINE) {
      $('onlineBox').hidden = true; $('lookNote').textContent = 'Drag to turn round.'; $('btnSolo').textContent = 'Play against bots';
      if (/^#hk-/.test(location.hash)) { $('menuErr').textContent = L('Playing with friends isn\'t open yet. Bots are.'); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
    }
    if (HK.params.get('room')) $('room').value = HK.params.get('room');
    else if (/^#hk-/.test(location.hash)) $('room').value = location.hash.slice(4);
    else $('room').value = ['ASH', 'ELM', 'OAK', 'FIR', 'YEW'][Math.floor(Math.random() * 5)] + Math.floor(10 + Math.random() * 90);
  };
})();
