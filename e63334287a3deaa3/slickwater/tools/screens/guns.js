// Makes assets/screens/guns.webp and guns.json: the outline of every weapon, for the HUD and the wheel, drawn by the game from the real models.
// Run it again whenever a weapon's model changes or a new one is added (with a web server on the repo's root, port 8971; half a minute):
//   node tests/play.js tools/screens/guns.js
// A weapon that isn't in the sheet, or has parts fitted, is still drawn in the game; it only appears a moment later.
const fs = process.getBuiltinModule('fs'), out = await ev(async () => {
  const ids = Object.keys(RP.Weapons ? RP.Weapons.DEFS : RP.WP.DEFS).filter(k => k !== 'fists'), W = 256, H = 96, cols = 4, c = document.createElement('canvas'), x = c.getContext('2d'), at = {}; c.width = W * cols; c.height = H * Math.ceil(ids.length / cols);
  for (let i = 0; i < ids.length; i++) { const u = RP.HUD.gunIcon(ids[i], null, false, true); if (!u) continue; const m = new Image(); m.src = u; await m.decode(); const X = i % cols, Y = Math.floor(i / cols); x.drawImage(m, X * W, Y * H); at[ids[i]] = [X, Y]; }
  return { png: c.toDataURL('image/webp', 0.9), at };
});
const dir = 'assets/screens/'; fs.writeFileSync(dir + 'guns.webp', Buffer.from(out.png.split(',')[1], 'base64')); fs.writeFileSync(dir + 'guns.json', JSON.stringify({ w: 256, h: 96, at: out.at }));
ok('every weapon drawn (' + Object.keys(out.at).length + '), ' + Math.round(fs.statSync(dir + 'guns.webp').size / 1024) + ' KB', await ev(at => Object.keys((RP.Weapons || RP.WP).DEFS).every(k => k === 'fists' || at[k]), out.at));
