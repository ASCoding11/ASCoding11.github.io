// Makes assets/screens/guns.webp and guns.json: the outline of every weapon, for the HUD and the wheel, drawn by the game from the real models.
// Run it again whenever a weapon's model changes or a new one is added (with a web server on the repo's root, port 8971; half a minute):
//   node tests/play.js tools/screens/guns.js
// A weapon that isn't in the sheet, or has parts fitted, is still drawn in the game; it only appears a moment later.
const fs = process.getBuiltinModule('fs'), out = await ev(async () => {
  const ids = Object.keys(RP.Weapons ? RP.Weapons.DEFS : RP.WP.DEFS).filter(k => k !== 'fists'), W = 256, H = 96, cols = 4, c = document.createElement('canvas'), x = c.getContext('2d'), at = {}; c.width = W * cols; c.height = H * Math.ceil(ids.length / cols);
  // two whose outline says nothing: a coin on its edge, a brick from the side
  const own = {
    coin: (x, X, Y) => { x.translate(X + W / 2, Y + H / 2); x.beginPath(); x.arc(0, 0, 32, 0, 6.2832); x.moveTo(25.5, 0); x.arc(0, 0, 25.5, 0, 6.2832, true); x.fill(); x.beginPath(); x.arc(0, 0, 21, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; x.font = '700 33px Jost, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('25', 0, 2.5); },
    brick: (x, X, Y) => { x.translate(X + W / 2, Y + H / 2); x.beginPath(); x.moveTo(-74, -8); x.lineTo(-46, -30); x.lineTo(76, -30); x.lineTo(48, -8); x.closePath(); for (const h of [-28, 1, 30]) { x.moveTo(h + 11, -19); x.ellipse(h, -19, 11, 5.5, 0, 0, 7, true); } x.fill(); x.fillRect(-74, -4, 122, 34); x.beginPath(); x.moveTo(52, -6); x.lineTo(78, -26); x.lineTo(78, 8); x.lineTo(52, 30); x.closePath(); x.fill(); }
  };
  for (let i = 0; i < ids.length; i++) { if (own[ids[i]]) { x.save(); x.fillStyle = '#eef0ec'; own[ids[i]](x, i % cols * W, Math.floor(i / cols) * H); x.restore(); at[ids[i]] = [i % cols, Math.floor(i / cols)]; continue; } const u = RP.HUD.gunIcon(ids[i], null, false, true); if (!u) continue; const m = new Image(); m.src = u; await m.decode(); const X = i % cols, Y = Math.floor(i / cols); x.drawImage(m, X * W, Y * H); at[ids[i]] = [X, Y]; }
  return { png: c.toDataURL('image/webp', 0.9), at };
});
const dir = 'assets/screens/'; fs.writeFileSync(dir + 'guns.webp', Buffer.from(out.png.split(',')[1], 'base64')); fs.writeFileSync(dir + 'guns.json', JSON.stringify({ w: 256, h: 96, at: out.at }));
ok('every weapon drawn (' + Object.keys(out.at).length + '), ' + Math.round(fs.statSync(dir + 'guns.webp').size / 1024) + ' KB', await ev(at => Object.keys((RP.Weapons || RP.WP).DEFS).every(k => k === 'fists' || at[k]), out.at));
