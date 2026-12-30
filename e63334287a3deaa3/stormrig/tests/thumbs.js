// On a phone, is there a button for everything a tip asks for? Loaded into the page by whole.js, for as many chapters as it plays:
//   PHONE=1 HOOK=tests/thumbs.js node tests/whole.js 1 5 low
// NO BUTTON: a tip has named a button for a second and a half that is not on the screen. (The bot's own hands need none, so whole.js alone goes on without a word.)
(() => {
  const tip = document.getElementById('tip'), told = {}, gone = {}, tick = SR.Main.tick; let last = 0;
  SR.Main.tick = dt => {
    const r = tick.call(SR.Main, dt), G = SR.G, P = G.player; if (G.time - last < .25 && G.time >= last) return r; const d = Math.min(.5, Math.max(0, G.time - last)); last = G.time;
    if (!P || P.dead || G.cine || SR.Build.cur || !tip.classList.contains('on')) return r;
    const up = [...document.querySelectorAll('#touch .tb:not(.hide)')].map(b => b.textContent.trim() || b.dataset.act);
    for (const k of tip.querySelectorAll('kbd')) { const w = k.textContent.trim(), at = tip.textContent + '|' + w; if (/stick|drag|thumb|flag/i.test(w) || up.includes(w)) { gone[at] = 0; continue; } if ((gone[at] = (gone[at] || 0) + d) > 1.5 && !told[at]) { told[at] = 1; console.warn('NO BUTTON "' + w + '" for "' + tip.textContent + '" (chapter ' + SR.Menu.id + ', ' + SR.Hud.goalText + '); there: ' + up.join(', ')); } }
    return r;
  };
})();
