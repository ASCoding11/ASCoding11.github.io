// the turn guide and the street's name share one place above the map (node tests/play.js tests/turn-box.js): the one that goes must not lie on the other, nor fold up as it fades
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); RP._noDraw = true; });
const box = await ev(() => {   // (all in one go, so that the game's own frames can't switch them meanwhile)
  const w = document.getElementById('way'), h = document.getElementById('here'), wide = e => Math.round(e.getBoundingClientRect().width), out = {};
  w.children[1].textContent = '0.3 mi'; w.children[2].textContent = 'Grand St'; h.children[0].textContent = 'Montgomery St'; h.children[1].textContent = 'Lower East Side';
  h.classList.remove('on'); w.classList.add('on'); out.on = wide(w); w.classList.remove('on'); out.going = wide(w);
  h.classList.add('on'); out.nameUp = +getComputedStyle(w).opacity; h.classList.remove('on'); w.classList.add('on'); out.guideUp = +getComputedStyle(h).opacity; w.classList.remove('on');
  return out; });
log(JSON.stringify(box));
ok('the turn guide keeps its width as it fades (' + box.on + ', ' + box.going + ')', box.on > 0 && Math.abs(box.on - box.going) < 2);
ok('the guide is gone at once when the street name comes', box.nameUp === 0); ok('the name is gone at once when the guide comes', box.guideUp === 0);
