/*
 * Hunger Trials' Locker: the small edits the game's own files need so that locker.js is used ([file, find, put]; each
 * `find` is in its file exactly once). tests/locker-check.js serves the game with them already made, wherever they
 * aren't in the files yet. To make them for good:   node e63334287a3deaa3/hemlock/tests/locker-hookup.js
 * (safe to run twice). Once they are in, this file only says so and may be deleted.
 */
'use strict';
const EDITS = [
  // ---- the page: the scripts
  ['index.html', '<script src="js/es.js"></script> <!-- Hunger Trials\'s Spanish words -->\n',
    '<script src="js/es.js"></script> <!-- Hunger Trials\'s Spanish words -->\n<script src="/e63334287a3deaa3/captains.js"></script> <!-- who may see the Locker (locker.js) -->\n'],
  ['index.html', '<script src="js/main.js"></script>\n',
    '<script src="js/main.js"></script>\n<script src="/e63334287a3deaa3/shop/catalog/hemlock.js"></script>\n<script src="/e63334287a3deaa3/lockerkit.js"></script>\n<script src="locker.js"></script>\n'],
  // ---- body.js: the measurements locker.js fits its gear to
  ['js/body.js', '  B.Builder = Builder; B.material = material;\n',
    '  B.Builder = Builder; B.material = material;\n  B.fit = { headPt, thAt, HEAD_UP };          // (for locker.js: hats)\n'],
  // ---- rig.js: the body, the pack on the back, the bow and the winner's celebration
  ['js/rig.js', 'b = c.body = HK.Body.make(_scene, c.look);', 'b = c.body = HK.Locker ? HK.Locker.body(_scene, c) : HK.Body.make(_scene, c.look);'],
  ['js/rig.js', '    if (c.hasPack) {\n      _c0.copy(J.chest)', '    if (c.hasPack && !(near && b.pkOwn)) {          // (pkOwn: a pack from the Locker, drawn with its straps)\n      _c0.copy(J.chest)'],
  ['js/rig.js', '0.15, 0.2, 0.1, cLeather);', '0.15, 0.2, 0.1, b.pkA || cLeather);'],
  ['js/rig.js', '0.142, 0.075, 0.095, cLid);', '0.142, 0.075, 0.095, b.pkB || cLid);'],
  ['js/rig.js', '      I.drawAt(c.item, _mm);\n', '      if (!(HK.Locker && HK.Locker.bow(c, c.item, _mm))) I.drawAt(c.item, _mm);\n'],
  ['js/rig.js', 'j < sh.length; j++) HK.Items.drawAt(sh[j], _mm);', 'j < sh.length; j++) if (!(HK.Locker && HK.Locker.bow(c, sh[j], _mm))) HK.Items.drawAt(sh[j], _mm);'],
  ['js/rig.js', '  function winPose(c, cls, rest) {\n', '  function winPose(c, cls, rest) {\n    if (HK.Locker && HK.Locker.win(c, cls, rest, winP)) return winP;\n'],
  ['js/rig.js', ' + WIN.head * c.winUp + ', ' + (c.winHd == null ? WIN.head : c.winHd) * c.winUp + '],
  ['js/rig.js', 'if (c.winUp > 0.3 && !fall) { if (!inR) tR = H.fist; if (!inL) tL = H.fist; }', 'if (c.winUp > 0.3 && !fall) { const h = c.winOpen ? H.open : H.fist; if (!inR) tR = h; if (!inL) tL = h; }'],
  // ---- match.js: what each contender wears
  ['js/match.js', 'local: p.local, look: p.look });\n', 'local: p.local, look: p.look });\n      if (HK.Locker) HK.Locker.dress(c, p);          // (locker.js: only how they look)\n'],
  // ---- net.js: what is worn, in its own field (lw) of the player's node; should the database turn it down, join without it
  ['js/net.js', "lk: HK.lookStr(HK.settings.look) };\n    try { await A.join(room, node, onNode); }\n    catch (e) { if (!/refused/.test(e.message)) throw e; delete node.lk; await A.join(room, node, onNode); }\n",
    "lk: HK.lookStr(HK.settings.look) };\n    // (lw: what you wear from the Locker, a short string, only when you wear something; turned down, it goes first)\n    Net.lw = HK.Locker ? HK.Locker.wire() : '';\n    if (Net.lw) node.lw = Net.lw;\n    for (;;) {\n      try { await A.join(room, node, onNode); break; }\n      catch (e) { if (!/refused/.test(e.message)) throw e; if (node.lw) { delete node.lw; Net.lw = ''; } else if (node.lk) delete node.lk; else throw e; }\n    }\n"],
  ['js/net.js', 'o.lk = HK.lookOf(v.lk);', "o.lk = HK.lookOf(v.lk); o.lw = typeof v.lw === 'string' ? v.lw.slice(0, 40) : '';"],
  ['js/net.js', 'look: o && o.lk };', 'look: o && o.lk, lw: uid === Net.uid ? Net.lw : o && o.lw };']
];
// the text of one file with its edits made (those already in it are left alone); throws when a place isn't there
function patch(file, text) {
  for (const [f, a, b] of EDITS) {
    if (f !== file || text.includes(b)) continue;
    const n = text.split(a).length - 1;
    if (n !== 1) throw new Error('locker-hookup: ' + f + ': found ' + n + ' times, wanted once: ' + a.slice(0, 90));
    text = text.replace(a, () => b);
  }
  return text;
}
const FILES = [...new Set(EDITS.map(e => e[0]))];
module.exports = { EDITS, FILES, patch };
if (require.main === module) {
  const fs = require('fs'), path = require('path');
  const all = FILES.map(f => { const p = path.join(__dirname, '..', f), t = fs.readFileSync(p, 'utf8'); return [p, t, patch(f, t)]; });
  for (const [p, t, u] of all) { if (t !== u) fs.writeFileSync(p, u); console.log((t === u ? 'already done  ' : 'changed       ') + p); }
}
