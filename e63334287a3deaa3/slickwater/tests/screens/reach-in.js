// Every button that can be seen has to be what a finger meets in its middle. Put into the page (addScriptTag); then window.REACH() is a list of the ones that aren't, and what lies over them.
// (tests press buttons with click(), which goes through anything: the radio's button was dead on every phone and no test knew)
window.REACH = function () {
  const out = [], name = e => e ? (e.id || e.tagName.toLowerCase() + '.' + String(e.className && e.className.baseVal == null ? e.className : '').slice(0, 24)) : 'nothing';
  const seen = e => { let o = 1; for (let q = e; q && q.nodeType === 1; q = q.parentElement) { const s = getComputedStyle(q); if (s.display === 'none' || s.visibility === 'hidden') return false; o *= +s.opacity; } return o > 0.25; };
  document.querySelectorAll('button, select, a[href], input, summary, [data-act], [role=button]').forEach(e => {
    if (e.disabled || !seen(e)) return; const r = e.tagName === "A" && e.getClientRects()[0] || e.getBoundingClientRect(); let b = [Math.max(0, r.left), Math.max(0, r.top), Math.min(innerWidth, r.right), Math.min(innerHeight, r.bottom)];
    for (let q = e.parentElement; q; q = q.parentElement) { const s = getComputedStyle(q); if (/auto|scroll|hidden|clip/.test(s.overflowY + s.overflowX)) { const k = q.getBoundingClientRect(); b = [Math.max(b[0], k.left), Math.max(b[1], k.top), Math.min(b[2], k.right), Math.min(b[3], k.bottom)]; } }
    if (b[2] - b[0] < Math.min(24, r.width * 0.6) || b[3] - b[1] < Math.min(24, r.height * 0.6)) return;   // (scrolled away)
    const x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2, t = document.elementFromPoint(x, y); if (t && (e.contains(t) || t.contains(e) && t.tagName === 'LABEL')) return;
    if (e.id === 'radioBtn' && t && t.id === 'touch') return;   // (js/input.js, overRadio)
    const over = t && t.closest('.screen, #map, #tel, #wheel'); if (over && !over.contains(e)) return;   // (a menu over the game)
    if (e.closest('#map.finding') && !e.closest('#mapSide')) return;   // (what was found lies over the map)
    out.push(name(e) + ' "' + (e.textContent || '').trim().slice(0, 24) + '" under ' + name(t));
  });
  return out;
};
// ... and big enough: how far a finger may miss its middle and still have it (what lies round a button counts, if a tap there goes to the button). window.SMALL(least) is a list of the ones that are less
// than `least` high or wide, 36 if you don't say
window.SMALL = function (least) {
  const out = []; least = least || 36; document.querySelectorAll('button, select, a[href], input, summary, [data-act], [role=button]').forEach(e => {
    if (e.disabled) return; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (!r.width || x < 0 || y < 0 || x > innerWidth || y > innerHeight) return;
    const box = e.closest('label') || e, on = (a, b) => { const t = document.elementFromPoint(a, b); return !!t && (box.contains(t) || t === box); }; if (!on(x, y)) return;
    const far = (dx, dy) => { let n = 0; while (n < 60 && on(x + dx * (n + 1), y + dy * (n + 1))) n++; return n; }, w = far(1, 0) + far(-1, 0) + 1, h = far(0, 1) + far(0, -1) + 1;
    if (Math.min(w, h) < least) out.push((e.id || e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 24)) + ' "' + (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24) + '" ' + w + ' x ' + h);
  });
  return out;
};
