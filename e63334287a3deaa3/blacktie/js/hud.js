/*
 * HUD (RP.HUD): crosshair (spread, hit markers, red over a target), health and armour bars, the minimap (turns with
 * the camera; guards that are alerted show red, the search circle when the alert level is up, objective marker),
 * alert level pips, weapon and ammo, prompts, mission text, subtitles, damage direction arcs and the weapon wheel.
 * Everything but the minimap and mission text fades when out of combat for a few seconds.
 */
(function () {
  'use strict';
  var M = RP.M, WP = RP.Weapons;
  var H = RP.HUD = { fade: 1, lastAction: 0, subs: [], toastT: 0 };
  var $ = function (id) { return document.getElementById(id); };

  H.init = function () {
    window.addEventListener('resize', function () { H._omR = null; });
    H.el = { hud: $('hud'), cross: $('cross'), hit: $('hitmark'), hp: $('hpFill'), ar: $('arFill'), alert: $('alert'), wname: $('wName'), ammo: $('wAmmo'), thr: $('wThrow'),
      obj: $('objective'), prompt: $('prompt'), sub: $('subs'), toast: $('toast'), dmg: $('dmgDir'), wheel: $('wheel'), mm: $('minimap'), stam: $('stamina'), stealth: $('stealthTag'), aware: $('aware'), awS1: $('awS1'), awS2: $('awS2') };
    H.mmCtx = H.el.mm.getContext('2d');
    // the hit marker pops (scales in, then fades): white for a hit, gold for a head shot, red for the last one
    RP.on('hitmark', function (k) { var hm = H.el.hit; hm.className = ''; void hm.offsetWidth; hm.className = 'on ' + k; clearTimeout(H._hm); H._hm = setTimeout(function () { hm.className = ''; }, k === 'kill' ? 340 : 240); RP.Audio.ui(k === 'kill' || k === 'head' ? k : 'hit'); RP.haptic(k === 'kill' || k === 'head' ? k : 'hit'); H.lastAction = RP.G.time; });
    RP.on('sub', function (text, dur) {
      // two guards saying the same line at once show it once
      for (var i = 0; i < H.subs.length; i++) if (H.subs[i].text === text) { H.subs[i].t = Math.max(H.subs[i].t, dur || 2.5); return; }
      H.subs.push({ text: text, t: dur || 2.5 }); if (H.subs.length > 3) H.subs.shift(); renderSubs();
    });
    RP.on('toast', function (text) { H.el.toast.textContent = text; H.el.toast.classList.add('on'); H.toastT = 2.2; });
    RP.on('hurt', function (p, info) {
      H.lastAction = RP.G.time; H.hurtK = Math.min(0.75, (H.hurtK || 0) + 0.4);
      if (info && info.from && info.from.pos) { var a = Math.atan2(info.from.pos.x - p.pos.x, info.from.pos.z - p.pos.z) - RP.Cam.yaw; H.dmgArc(a); }
    });
    RP.on('shot', function () { H.lastAction = RP.G.time; });
    RP.on('alert', function (l) { renderAlert(l); });
    H.buildWheel();
  };
  function renderSubs() { H.el.sub.innerHTML = H.subs.map(function (s) { return '<div>' + esc(s.text) + '</div>'; }).join(''); }
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function renderAlert(l) {
    var h = '';
    for (var i = 1; i <= 5; i++) h += '<i class="' + (i <= l ? 'on' : '') + '"></i>';
    H.el.alert.innerHTML = '<span>ALERT</span>' + h;
    H.el.alert.classList.toggle('hot', l > 0);
  }
  H.dmgArc = function (a) {
    var d = document.createElement('div'); d.className = 'arc'; d.style.transform = 'rotate(' + (-a * 180 / Math.PI) + 'deg)';
    H.el.dmg.appendChild(d); setTimeout(function () { d.remove(); }, 900);
  };
  // a centred card over the view: the mission's opening (what it is and what you are there to do) and each new
  // objective, with its hint (the corner box hides hints on phones); fades out after `secs`
  H.banner = function (kicker, text, sub, secs) {
    var b = H.el.banner || (H.el.banner = $('banner')); if (!b) return;
    b.children[0].textContent = kicker || ''; b.children[1].textContent = text || ''; b.children[2].textContent = sub || '';
    b.classList.add('on'); H.bannerT = secs || 3.5;
  };
  H.objective = function (text, sub) { H.el.obj.innerHTML = text ? '<b>' + esc(text) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') : ''; H.el.obj.classList.toggle('on', !!text); };

  // ------------------------------------------------------------------ weapon wheel
  H.buildWheel = function () {
    var w = H.el.wheel, html = '<div class="wcenter" id="wCenter"></div>';
    WP.CATS.forEach(function (c, i) {
      var a = (i / 8) * 360 - 90;
      html += '<button class="wslot" data-cat="' + c + '" data-no-ad-refresh style="--a:' + a + 'deg"><span class="wcat">' + WP.CAT_NAMES[c] + '</span><span class="witem"></span><span class="wammo"></span></button>';
    });
    html += '<button class="wdrop" id="wDrop" data-no-ad-refresh title="Drop this weapon (B)">Drop</button>';
    w.innerHTML = html;
    w.querySelector('#wDrop').addEventListener('click', function (e) {
      e.stopPropagation(); var p = RP.G.player, id = H.wheelPick[H.wheelSel];
      if (p && id && H.wheelSel !== 'melee' || p && id && id !== 'fists') { H.closeWheel(false); RP.Items.playerDrop(p, id); }
    });
    w.querySelectorAll('.wslot').forEach(function (b) {
      b.addEventListener('click', function () { H.wheelSel = b.getAttribute('data-cat'); H.closeWheel(true); });
      b.addEventListener('mouseenter', function () { if (!RP.In.locked) H.wheelSel = b.getAttribute('data-cat'); });
    });
    H.wheelPick = {};   // remembered weapon per category
  };
  H.openWheel = function (p) {
    if (H.wheelOn) return;
    H.wheelOn = true; p.wheelOpen = true; H.wheelVec = { x: 0, y: 0 };
    var cat = WP.DEFS[p.cur].cat; H.wheelSel = cat; H.wheelPick[cat] = p.cur;
    H.el.wheel.classList.add('on'); RP.G.scale = 0.25; RP.Audio.ui('tick');
    H.renderWheel(p);
  };
  H.closeWheel = function (apply) {
    if (!H.wheelOn) return;
    var p = RP.G.player;
    H.wheelOn = false; p.wheelOpen = false; H.el.wheel.classList.remove('on'); RP.G.scale = 1;
    if (apply && H.wheelSel) {
      var id = H.wheelPick[H.wheelSel] || owned(p, H.wheelSel)[0];
      if (id) { if (H.wheelSel === 'throw') { p.throwId = id; RP.emit('toast', WP.DEFS[id].name + ' ready (G)'); } else RP.Player.equip(p, id); }
    }
  };
  function owned(p, cat) { return WP.byCat(cat).filter(function (id) { return p.inv[id] && (cat !== 'throw' || p.inv[id].reserve > 0 || true); }); }
  H.stepWheel = function (p) {
    var I = RP.In;
    if (I.pressed('wheel')) { if (RP.touch && H.wheelOn) H.closeWheel(false); else H.openWheel(p); }
    if (!H.wheelOn) return;
    if (!RP.touch && I.released('wheel')) { H.closeWheel(true); return; }
    // pick by pointer/stick direction
    var v = H.wheelVec;
    v.x += I.look.x * 18; v.y += I.look.y * 18;
    if (Math.abs(I.move.x) + Math.abs(I.move.y) > 0.5 && I.pad) { v.x = I.move.x; v.y = -I.move.y; }
    var L = Math.hypot(v.x, v.y);
    if (L > 1) { v.x /= L; v.y /= L; }
    if (L > 0.5) {
      var a = Math.atan2(v.y, v.x) * 180 / Math.PI + 90; a = (a + 360 + 22.5) % 360;
      var sel = WP.CATS[Math.floor(a / 45) % 8];
      if (sel !== H.wheelSel) { H.wheelSel = sel; RP.Audio.ui('tick'); }
    }
    // scroll cycles inside the category
    if (I.wheel) {
      var list = owned(p, H.wheelSel); if (list.length) { var i = list.indexOf(H.wheelPick[H.wheelSel]); H.wheelPick[H.wheelSel] = list[(i + (I.wheel > 0 ? 1 : -1) + list.length) % list.length]; RP.Audio.ui('tick'); }
    }
    H.renderWheel(p);
  };
  H.renderWheel = function (p) {
    H.el.wheel.querySelectorAll('.wslot').forEach(function (b) {
      var cat = b.getAttribute('data-cat'), list = owned(p, cat);
      if (!H.wheelPick[cat] || list.indexOf(H.wheelPick[cat]) < 0) H.wheelPick[cat] = cat === 'throw' ? p.throwId : list[0];
      var id = H.wheelPick[cat], d = id && WP.DEFS[id];
      b.classList.toggle('sel', cat === H.wheelSel); b.classList.toggle('empty', !list.length);
      b.querySelector('.witem').textContent = d ? d.name + (list.length > 1 ? '  (' + (list.indexOf(id) + 1) + '/' + list.length + ')' : '') : '—';
      var inv = id && p.inv[id];
      b.querySelector('.wammo').textContent = !d ? '' : d.melee ? '' : d.cat === 'throw' ? 'x' + (inv ? inv.reserve : 0) : (inv ? inv.mag + ' / ' + inv.reserve : '');
    });
    var sel = H.wheelPick[H.wheelSel], d = sel && WP.DEFS[sel], c = $('wCenter');
    if (!d) { c.innerHTML = ''; return; }
    var bars = d.melee ? [['Damage', d.dmg / 50], ['Reach', d.reach / 1.8], ['Speed', d.speed / 1.3]] : d.cat === 'throw' ? [['Damage', d.dmg / 160], ['Radius', d.radius / 7]] :
      [['Damage', Math.min(1, d.dmg * (d.pellets || 1) / 120)], ['Fire rate', Math.min(1, d.rpm / 850)], ['Accuracy', 1 - Math.min(1, d.spread[1] / 5)], ['Range', Math.min(1, (d.range[1] || 120) / 250)]];
    c.innerHTML = '<b>' + esc(d.name) + '</b>' + bars.map(function (b) { return '<div class="bar"><span>' + b[0] + '</span><i style="width:' + Math.round(M.clamp(b[1], 0.05, 1) * 100) + '%"></i></div>'; }).join('');
  };

  // ------------------------------------------------------------------ per frame
  H.update = function (dt, p) {
    var e = H.el, d = RP.Player.def(p), inv = p.inv[p.cur];
    // fade out of combat
    var active = RP.G.time - H.lastAction < 6 || p.aiming || RP.Alert.level > 0 || p.hp < 60 || H.wheelOn;
    H.fade = M.approach(H.fade, active ? 1 : 0.18, active ? 4 : 0.6, dt);
    e.hud.style.setProperty('--fade', H.fade.toFixed(2));
    // the red edge: what is left of the last hit's pulse, or the standing warning under 40 health, whichever is more
    H.hurtK = Math.max(0, (H.hurtK || 0) - dt * 1.6);
    var low = p.alive ? M.clamp((40 - p.hp) / 40, 0, 1) * (0.62 + 0.14 * Math.sin(RP.G.time * 4.2)) : 0.8;
    // with the HDR frame path the edge is drawn in its final pass (darker, redder and drained of colour near death,
    // after Midnight Ops); on Low it is this page's red ring
    if (RP.R.post) { RP.R.hurt = H.hurtK; RP.R.low = low; }
    else (H.el.hurtEl || (H.el.hurtEl = document.getElementById('hurt'))).style.opacity = Math.max(H.hurtK, low).toFixed(2);
    // crosshair: shown when aiming or firing; gap from the current spread
    var showX = (p.aiming || p.hipT > 0.6 || (p.cover && p.cover.blind)) && !d.melee && !RP.Cam.scoped && p.alive;
    var spread = d.spread ? RP.Player.spreadOf(p, d) : 1;
    // the gap is the real cone of fire: where a shot at the edge of the spread would land on screen
    var gap = Math.max(3, (Math.tan(spread * Math.PI / 180) / Math.tan(RP.R.camera.fov * Math.PI / 360) * window.innerHeight * 0.5 + 3) / (RP.uiScale || 1));   // CSS px inside the scaled HUD
    e.cross.style.setProperty('--gap', gap.toFixed(1) + 'px');
    e.cross.className = (showX ? 'on' : '') + (d.melee || !showX ? ' dot' : '') + (H.overEnemy ? ' enemy' : '') + (RP.Cam.lock ? ' lock' : '') + (H.blocked && showX ? ' blocked' : '');
    document.body.classList.toggle('scoped', !!RP.Cam.scoped);
    // bars
    e.hp.style.width = (p.hp / RP.TUNING.maxHealth * 100).toFixed(1) + '%';
    e.hp.parentNode.classList.toggle('low', p.hp < 35);
    e.ar.style.width = (p.armour / RP.TUNING.maxArmour * 100).toFixed(1) + '%';
    e.stam.style.width = (p.stamina * 100).toFixed(0) + '%'; e.stam.parentNode.classList.toggle('on', p.stamina < 0.98);
    // weapon
    e.wname.textContent = d.name;
    e.ammo.innerHTML = d.melee ? '' : '<b>' + inv.mag + '</b> / ' + inv.reserve + (p.reload ? ' <em>reloading</em>' : '');
    var t = WP.DEFS[p.throwId], ti = p.inv[p.throwId];
    e.thr.textContent = t && ti ? t.name + ' x' + ti.reserve : '';
    e.stealth.classList.toggle('on', p.stealth);
    // prompts
    var pr = '';
    if (p.tdTarget) pr = keyName('fire') + ' Takedown';
    else if (H.interact) pr = keyName('interact') + ' ' + H.interact;
    else if (p.state === 'cover') pr = keyName('cover') + ' Leave cover' + (p.cover && p.cover.low ? ' · ' + keyName('jump') + ' Vault' : '');
    e.prompt.textContent = pr; e.prompt.classList.toggle('on', !!pr);
    // where the objective is (hidden when there is none, once you are there, and scoped; faint while aiming)
    var ob = RP.G.objPos, om = e.om || (e.om = $('objMark')), omOn = false;
    if (ob && om && p.alive && !RP.G.over && !RP.Cam.scoped) {
      var cam = RP.R.camera, ui = RP.uiScale || 1, sw = window.innerWidth, sh = window.innerHeight, mg = 46;
      var dist = Math.hypot(ob.x - p.pos.x, ob.y - p.pos.y, ob.z - p.pos.z);
      if (dist > 3) {
        omOn = true;
        _om.set(ob.x, ob.y + 1.6, ob.z).applyMatrix4(cam.matrixWorldInverse);
        var behind = _om.z > -0.2, ox, oy;
        if (behind) { ox = _om.x * 1e4; oy = (Math.abs(_om.z) + 0.5) * 1e4; }   // behind you: on the bottom edge, to the side it lies
        else { _om.applyMatrix4(cam.projectionMatrix); ox = _om.x * 0.5 * sw; oy = -_om.y * 0.5 * sh; }
        var hx = sw / 2 - mg, hy = sh / 2 - mg, edge = behind || Math.abs(ox) > hx || Math.abs(oy) > hy;
        if (edge) { var kk = Math.min(hx / Math.max(1e-3, Math.abs(ox)), hy / Math.max(1e-3, Math.abs(oy))); ox *= kk; oy *= kk; }
        // step round the minimap and the weapon box (measured once per window size)
        if (!H._omR) H._omR = ['bl', 'br'].map(function (id) { var r = $(id).getBoundingClientRect(); return [r.left - 14, r.top - 24, r.right + 14, r.bottom + 30]; });
        for (var ri = 0; ri < H._omR.length; ri++) {
          var rr = H._omR[ri], qx = sw / 2 + ox, qy = sh / 2 + oy;
          if (qx > rr[0] && qx < rr[2] && qy > rr[1] && qy < rr[3]) oy = (rr[1] + rr[3] > sh ? rr[1] : rr[3]) - sh / 2;
        }
        om.style.transform = 'translate(' + ((sw / 2 + ox) / ui).toFixed(1) + 'px,' + ((sh / 2 + oy) / ui).toFixed(1) + 'px)';
        om.style.setProperty('--r', Math.atan2(oy, ox).toFixed(3) + 'rad');
        om.classList.toggle('edge', edge); om.classList.toggle('dim', !!p.aiming);
        var dt2 = Math.round(dist) + ' m'; if (om._d !== dt2) { om._d = dt2; om.lastChild.textContent = dt2; }
      }
    }
    if (om && om._on !== omOn) { om._on = omOn; om.classList.toggle('on', omOn); }
    // nearest suspicious guard: an awareness pointer
    var aw = 0, ag = null; RP.G.guards.forEach(function (g) { if (g.alive && g.state !== 'combat' && g.aware > aw) { aw = g.aware; ag = g; } });
    var awOn = aw > 0.05 && RP.Alert.level === 0 && ag;
    e.aware.style.opacity = awOn ? Math.min(1, 0.35 + aw * 1.2) : 0;
    if (awOn) {
      var k = Math.min(1, aw).toFixed(3), aa = Math.atan2(ag.pos.x - p.pos.x, ag.pos.z - p.pos.z) - RP.Cam.yaw;
      e.aware.style.setProperty('--a', (-aa * 180 / Math.PI).toFixed(1) + 'deg');
      e.awS1.setAttribute('offset', k); e.awS2.setAttribute('offset', k);
      e.aware.classList.toggle('hot', aw > 0.75);
    }
    // subtitles
    var ch = false;
    for (var i = H.subs.length - 1; i >= 0; i--) { H.subs[i].t -= dt; if (H.subs[i].t <= 0) { H.subs.splice(i, 1); ch = true; } }
    if (ch) renderSubs();
    if (H.toastT > 0) { H.toastT -= dt; if (H.toastT <= 0) e.toast.classList.remove('on'); }
    if (H.bannerT > 0) { H.bannerT -= dt; if (H.bannerT <= 0 && e.banner) e.banner.classList.remove('on'); }
    // what's under the crosshair (for the red reticle)
    H._xt = (H._xt || 0) + dt;
    if (showX && H._xt > 0.1) {
      H._xt = 0; var r = RP.Cam.aimRay(), hit = RP.Combat.hitEnts(r.o, r.dir, 150, p);
      H.overEnemy = !!(hit && hit.ent.team === 'guard' && hit.ent.alive && RP.W.los(r.o.x, r.o.y, r.o.z, hit.point.x, hit.point.y, hit.point.z));
      // the gun can't see what the camera sees (a wall edge or the step in front of the muzzle): grey it out with an x,
      // since the shot would hit that instead (bullets go from the muzzle to the point under the crosshair)
      H.blocked = false;
      if (p.model && p.model.userData.muzzle && !d.proj) {
        var ap = RP.Cam.aimPoint(r, 300), mz = p.model.userData.muzzle.getWorldPosition(_mz), L = ap.distanceTo(mz);
        if (L > 1.5) { var dv = _md.subVectors(ap, mz).divideScalar(L), wh = RP.W.ray(mz.x, mz.y, mz.z, dv.x, dv.y, dv.z, L - 0.6, { noWater: true }); H.blocked = !!(wh && wh.t < 40); }
      }
    }
    drawMinimap(p);
  };
  var _mz = new THREE.Vector3(), _md = new THREE.Vector3(), _om = new THREE.Vector3();
  function keyName(a) {
    if (RP.In.lastDevice === 'touch') return '';
    if (RP.In.lastDevice === 'pad') return { fire: '[RT]', interact: '[Y]', cover: '[RB]', jump: '[A]' }[a] || '';
    return { fire: '[Click]', interact: '[E]', cover: '[Q]', jump: '[Space]' }[a] || '';
  }

  // ------------------------------------------------------------------ minimap
  function drawMinimap(p) {
    var c = H.mmCtx, cv = H.el.mm, S = cv.width, mm = RP.map.minimap; if (!mm) return;
    var scale = S / 110;   // 110 m across
    c.save(); c.clearRect(0, 0, S, S);
    c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 1, 0, 6.283); c.clip();
    c.fillStyle = '#1f4a66'; c.fillRect(0, 0, S, S);
    c.translate(S / 2, S / 2);
    c.rotate(RP.Cam.yaw + Math.PI);   // camera forward = up
    var px = (p.pos.x - mm.x0) / mm.w * mm.canvas.width, pz = (p.pos.z - mm.z0) / mm.h * mm.canvas.height;
    var k = scale * mm.w / mm.canvas.width;
    c.scale(-k, k);
    c.drawImage(mm.canvas, -px, -pz);
    c.restore(); c.save();
    c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 1, 0, 6.283); c.clip();
    function toMM(x, z) {
      var dx = x - p.pos.x, dz = z - p.pos.z, cy = Math.cos(RP.Cam.yaw), sy = Math.sin(RP.Cam.yaw);
      // camera forward (sin yaw, cos yaw) maps to up (-y); camera right maps to +x
      var f = dx * sy + dz * cy, r = -(dx * cy) + dz * sy;
      return [S / 2 + r * scale, S / 2 - f * scale];
    }
    // search circle
    if (RP.Alert.level > 0 && RP.Alert.searchCentre) {
      var sc = toMM(RP.Alert.searchCentre.x, RP.Alert.searchCentre.z);
      c.fillStyle = 'rgba(214,58,50,0.18)'; c.strokeStyle = 'rgba(232,80,70,0.7)'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(sc[0], sc[1], RP.Alert.searchR * scale, 0, 6.283); c.fill(); c.stroke();
    }
    // objective
    var ob = RP.G.objPos;
    if (ob) {
      var o = toMM(ob.x, ob.z), dx = o[0] - S / 2, dy = o[1] - S / 2, L = Math.hypot(dx, dy), R = S / 2 - 8;
      if (L > R) { o[0] = S / 2 + dx / L * R; o[1] = S / 2 + dy / L * R; }
      c.fillStyle = '#f2c14e'; c.strokeStyle = '#1c1a14'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(o[0], o[1] - 7); c.lineTo(o[0] + 6, o[1]); c.lineTo(o[0], o[1] + 7); c.lineTo(o[0] - 6, o[1]); c.closePath(); c.stroke(); c.fill();
    }
    // hostiles: red when alerted, grey when calm (only when near or alerted), civilians faint
    RP.G.guards.forEach(function (g) {
      if (!g.alive) return; var q = toMM(g.pos.x, g.pos.z);
      var calm = g.state !== 'combat';
      if (calm && g.pos.distanceTo(p.pos) > 45) return;
      c.fillStyle = calm ? (g.state === 'suspicious' ? '#e8c547' : 'rgba(230,226,214,0.8)') : '#e04a3c';
      c.beginPath(); c.arc(q[0], q[1], 3.6, 0, 6.283); c.fill();
      if (calm) { c.strokeStyle = c.fillStyle; c.beginPath(); var vy = g.yaw - RP.Cam.yaw; c.moveTo(q[0], q[1]); c.lineTo(q[0] - Math.sin(vy) * 9, q[1] - Math.cos(vy) * 9); c.stroke(); }
    });
    // the player arrow
    c.translate(S / 2, S / 2); c.rotate(-(p.yaw - RP.Cam.yaw));
    c.fillStyle = '#ffffff'; c.strokeStyle = '#000'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(0, -7); c.lineTo(5, 6); c.lineTo(0, 3); c.lineTo(-5, 6); c.closePath(); c.stroke(); c.fill();
    c.restore();
    // north tick
    var nA = RP.Cam.yaw + Math.PI;
    c.fillStyle = '#e8e2d2'; c.font = '600 11px system-ui'; c.textAlign = 'center';
    c.fillText('N', S / 2 + Math.sin(nA) * (S / 2 - 9) * -1, S / 2 - Math.cos(nA) * (S / 2 - 9) + 4);
  }
})();
