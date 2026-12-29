/* Crosswind touch controls: the stick, rudder, throttle, trim, brakes, gear, flaps and view, in #touch. They only write
   CW.input.touch or say an action; js/input.js flies. Map and pause are js/hud.js's. Layout: css/touch.css. */
(function () {
  'use strict';
  const T = CW.touch = {};
  const { clamp } = CW;
  let root = null, el = {}, built = false, shown = false, was = '', brakeAt = 0;

  const make = (tag, cls, to) => { const e = document.createElement(tag); e.className = cls; (to || root).appendChild(e); return e; };
  // a control that follows one finger: move(x, y, start) with the finger's place, end() when it lifts
  function drag(e, move, end) {
    let id = null, sx = 0, sy = 0;
    e.addEventListener('pointerdown', ev => { if (id !== null) return; ev.preventDefault(); id = ev.pointerId; sx = ev.clientX; sy = ev.clientY; try { e.setPointerCapture(id); } catch (x) {} e.classList.add('on'); move(ev.clientX, ev.clientY, ev.clientX, ev.clientY); });
    e.addEventListener('pointermove', ev => { if (ev.pointerId === id) move(ev.clientX, ev.clientY, sx, sy); });
    const up = ev => { if (ev.pointerId !== id) return; id = null; e.classList.remove('on'); if (end) end(); };
    e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); e.addEventListener('lostpointercapture', up);
    e.addEventListener('contextmenu', ev => ev.preventDefault());
    return () => { id = null; e.classList.remove('on'); if (end) end(); };
  }
  const lets = [];
  function button(cls, to) { const b = make('button', 'tc-btn ' + cls, to); b.type = 'button'; b.tabIndex = -1; return b; }
  const tap = (b, id) => lets.push(drag(b, (x, y, sx, sy) => { if (!b.dataset.d) { b.dataset.d = '1'; CW.emit('action', { id }); } }, () => { delete b.dataset.d; }));

  // the words, again whenever the language changes
  function words() {
    if (!built) return;
    const set = (b, text, mark, say) => { b.firstChild.textContent = text; b.lastChild.textContent = mark; b.setAttribute('aria-label', say); };
    set(el.gear, CW.t('Gear'), '', CW.t('Landing gear'));
    set(el.fup, CW.t('Flaps'), '\u25B2', CW.t('Flaps up'));
    set(el.fdown, CW.t('Flaps'), '\u25BC', CW.t('Flaps down'));
    set(el.view, CW.t('View'), '', CW.t('Next view'));
    set(el.tdown, CW.t('Trim'), '\u25BC', CW.t('Trim nose down'));
    set(el.tup, CW.t('Trim'), '\u25B2', CW.t('Trim nose up'));
    set(el.brake, CW.t('Brake'), '', CW.t('Brakes'));
    el.zone.setAttribute('aria-label', CW.t('Stick')); el.rudder.setAttribute('aria-label', CW.t('Rudder')); el.thr.setAttribute('aria-label', CW.t('Power'));
    el.rudderTx.textContent = CW.t('Rudder');
    was = '';
  }

  T.init = function () {
    root = CW.$('touch'); if (!root || built) return; built = true;
    const t = CW.input.touch = CW.input.touch || {};
    // the stick: the thumb may land anywhere in the wider circle; how far it moves from there is the push
    el.zone = make('div', 'tc-zone'); el.stick = make('div', 'tc-stick', el.zone); el.knob = make('div', 'tc-knob', el.stick);
    lets.push(drag(el.zone, (x, y, sx, sy) => {
      let dx = (x - sx) / 56, dy = (y - sy) / 56; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
      t.x = dx; t.y = dy; el.knob.style.transform = 'translate(' + (dx * 40).toFixed(1) + 'px,' + (dy * 40).toFixed(1) + 'px)';
    }, () => { t.x = t.y = 0; el.knob.style.transform = ''; }));
    el.rudder = make('div', 'tc-rudder'); el.rudderTx = make('span', 'tc-rtx', el.rudder); el.rknob = make('div', 'tc-rknob', el.rudder);
    lets.push(drag(el.rudder, x => {
      const r = el.rudder.getBoundingClientRect(), v = clamp((x - r.left - r.width / 2) / (r.width / 2 - 26), -1, 1);
      t.rudder = v; el.rknob.style.transform = 'translateX(' + (v * (r.width / 2 - 26)).toFixed(1) + 'px)';
    }, () => { t.rudder = 0; el.rknob.style.transform = ''; }));
    el.thr = make('div', 'tc-thr'); el.fill = make('div', 'tc-fill', el.thr); el.grip = make('div', 'tc-grip', el.thr); el.pct = make('span', 'tc-pct', el.thr);
    lets.push(drag(el.thr, (x, y) => { const r = el.thr.getBoundingClientRect(), v = clamp((r.bottom - 12 - y) / (r.height - 46), 0, 1); t.throttle = v; level(v); }));
    const two = b => { make('span', 'tc-tx', b); make('span', 'tc-mk', b); return b; };
    const col = make('div', 'tc-col');
    el.gear = two(button('', col)); el.fup = two(button('', col)); el.fdown = two(button('', col)); el.view = two(button('', col));
    tap(el.gear, 'gear'); tap(el.fup, 'flapsUp'); tap(el.fdown, 'flapsDown'); tap(el.view, 'view');
    el.tdown = two(button('tc-trim tc-tdown')); el.tup = two(button('tc-trim tc-tup'));
    lets.push(drag(el.tdown, () => { t.trim = -1; }, () => { t.trim = 0; }));
    lets.push(drag(el.tup, () => { t.trim = 1; }, () => { t.trim = 0; }));
    // held it brakes; tapped twice it sets the parking brake
    el.brake = two(button('tc-brake'));
    let down = false;
    lets.push(drag(el.brake, () => {
      if (down) return; down = true; t.brake = true; const now = performance.now();
      if (now - brakeAt < 350) { CW.emit('action', { id: 'parkBrake' }); brakeAt = 0; t.brake = false; } else brakeAt = now;      // (still braking would let the parking brake straight off again)
    }, () => { down = false; t.brake = false; }));
    words();
    document.addEventListener('backroom:lang', words);
  };

  function level(v) {
    el.fill.style.height = (v * 100).toFixed(0) + '%'; el.grip.style.bottom = 'calc(' + (v * 100).toFixed(1) + '% - ' + (v * 34).toFixed(1) + 'px)';
    const s = Math.round(v * 100) + '%'; if (el.pct.textContent !== s) el.pct.textContent = s;
  }

  T.show = function (on) {
    if (!root) return; on = !!on; if (!on) for (const f of lets) f(); if (on === shown) return; shown = on; root.hidden = !on; was = '';
  };

  T.frame = function (dt, sim) {
    if (!shown || !sim.craft) return; const c = sim.craft, k = c.controls, pct = Math.round(k.throttle * 100);
    // only when something shown has changed
    const now = c.id + ' ' + c.assist + ' ' + pct + ' ' + k.gear + ' ' + (k.parkBrake ? 1 : 0); if (now === was) return; was = now;
    level(k.throttle);
    el.gear.hidden = !c.spec.retract; el.gear.lastChild.textContent = k.gear ? '\u25BC' : '\u25B2';
    el.rudder.hidden = c.assist === 'easy';
    el.brake.firstChild.textContent = k.parkBrake ? CW.t('Parked') : CW.t('Brake'); el.brake.classList.toggle('set', !!k.parkBrake);
  };
})();
