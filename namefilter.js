/*
 * Name filter: keeps rude words (English and Spanish) and phone numbers out of the names players pick (game name boxes, team names, party and Online names).
 *
 *   <script src="/namefilter.js"></script>      (plain, not defer, high in <head>, so later scripts can use it)
 *
 * window.NameFilter.clean(name) returns the name to use:
 *   - a rude word at the start of a word is masked after its first letter, the same way social.js and leaderboard.js
 *     mask chat and names ("Fuckface" -> "F***face", "big_sh1t" -> "big_s***"), with the same look-alike digits and
 *     symbols counted as letters (0 o, 1 i, 3 e, 4 a, 5 s, 7 t, @ a, $ s, ! i, | l). Accented letters count as the plain
 *     letter (except ñ), and a word also starts after a digit, at a capital in the middle of a name, and after x's;
 *   - a phone number (seven or more digits, with spaces, dots, dashes or brackets between them) has its digits starred;
 *     a name that is nothing else becomes "Player". Scores, years and runs like 1234567 are left alone;
 *   - a name that hides one of the worst words some other way (spaced or dotted out, "f.u.c.k", "f u c k", stretched,
 *     "fuuuck", or inside another word), or spells out any rude word a letter at a time, becomes "Player";
 *   - anything else comes back exactly as it was, so clean names are never changed.
 * NameFilter.isBad(name) says whether clean() would change it.
 *
 * On its own it also cleans the name boxes on the page: inputs with the ids the games use (#name, #inName, #joinName,
 * #hostName, #newName for Quarry's world names, #ptyName for the Party panel) or a data-name-filter attribute. It cleans them when the page has
 * loaded (and again shortly after, for names a game fills in from saved settings), when a box loses focus or changes,
 * and on any click, Enter or form submit anywhere on the page *before* the game's own handlers run (capture phase),
 * so Play / Join / Host buttons always read a cleaned name. It doesn't clean while someone is typing.
 *
 * The words are stored in ROT13 (like social.js), so the file doesn't read as a list of swear words. To add one, add
 * its ROT13 form (each letter moved 13 places: a<->n, b<->o, ...). WORDS match the start of a word; WHOLE only match a
 * whole word, for ones real names start with. WORST words are also looked for hidden inside names; ordinary words that
 * contain one of them go in SAFE (plain text), so they still pass. Then run
 * `node e63334287a3deaa3/shop/tools/server-data.js`, which copies the lists to the server's copy (functions/_wallet.js,
 * for gift notes), and try real names, Spanish ones too, before and after.
 */
(function () {
  'use strict';
  if (window.NameFilter) return;

  function rot(w) { return w.replace(/[a-z]/g, function (c) { return String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97); }); }
  // The same words as social.js and leaderboard.js, plus more for names. A name's word only has to start with one of these.
  var WORDS = ['shpx', 'fuvg', 'ovgpu', 'phag', 'fyhg', 'juber', 'avtt', 'snttbg', 'ergneq', 'nffubyr', 'onfgneq', 'gjng', 'jnax',
    'zbgureshpx', 'cravf', 'intvan', 'cbea', 'encr', 'encvfg', 'uvgyre', 'xxx', 'qvyqb', 'fcrez', 'betnfz', 'pyvg',
    'qvpxurnq', 'pbpxfhpx', 'wvmm', 'unaqwbo', 'oybjwbo', 'uragnv',
    // Spanish
    'chgn', 'chgb', 'chgvg', 'chgrnq', 'chgrne', 'chgreb', 'chgvm', 'chgba', 'zvreq', 'ynzvreq', 'dhrzvreq',
    'pbzrzvreq', 'craqrw', 'pnoeba', 'rypnoeba', 'tvyvcbyy', 'pb\u00f1b', 'pbwba', 'pbwhq', 'phyreb', 'phyvnq',
    'phyvnb', 'ynzrphyb', 'pnenphyb', 'puvatnq', 'puvatne', 'puvatng', 'puvatba', 'puvathr', 'wbqvq', 'wbqrgr',
    'znevpba', 'znycnevq', 'tbabeern', 'uvwbchg', 'uvwnchg', 'uvwhrchg', 'whrchg', 'uvwbqrchg', 'uvwnqrchg',
    'fbcyncbyy', 'puhcncbyy', 'pbzrcbyy', 'puhcniret', 'pbzriret', 'znzniret', 'znznthri', 'znznuhri', 'znzncvat',
    'sbyyne', 'sbyynq', 'sbyynzr', 'sbyynaqb', 'uhriba', 'thriba', 'artengn', 'ivbynqbe', 'ivbynpvba', 'pbapunghz',
    'pbapurghz', 'pbapurfhz', 'pbapunfhz', 'pbapunqrgh', 'zrpntb', 'rychgb', 'rychgn', 'ynchgn', 'ghchgn',
    'shx'].map(rot);
  // These only count as a whole word (or with an s), because real names start the same way (Vergara, Penelope).
  var WHOLE = ['iretn', 'irethvgn', 'irethqb', 'iretbgn', 'puvatn', 'phyb', 'phyba', 'phyban', 'crar', 'grgnf', 'znznqn',
    'pntnqn', 'grgban', 'wbqre'].map(rot);
  var WORST = ['shpx', 'fuvg', 'avtt', 'snttbg', 'juber', 'ovgpu', 'zbgureshpx', 'cbea', 'encr', 'encvfg', 'uvgyre', 'pbpxfhpx', 'oybjwbo',
    'craqrw', 'tvyvcbyy', 'chgnznqer', 'uvwbqrchg', 'uvwhrchg', 'uvwbchg', 'puvatngh'].map(rot);
  var LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i', '|': 'l' };
  // Ordinary words that contain a WORST word; they're taken out before looking for hidden words (grapes, therapist).
  var SAFE = ['grape', 'drape', 'trapez', 'scrape', 'therap', 'parapet'];

  // Lower case, look-alikes and accented letters as the plain letter, one character for each of the name's own, so a place in
  // one is the same place in the other. ñ stays itself: it is its own letter in Spanish, and swapping it for n changes words.
  function norm(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i).toLowerCase().charAt(0);
      if (c > '~' && c !== '\u00f1') c = c.normalize('NFKD').charAt(0);
      out += LEET[c] || c;
    }
    return out;
  }
  // Letters only, letters repeated three or more times squashed: "F.u.u.u.c k" -> "fuck". Doubles stay, so "Shiitake" is fine.
  function squash(n) { return n.replace(/[^a-z]/g, '').replace(/(.)\1{2,}/g, '$1'); }
  function unsafe(sq) { for (var i = 0; i < SAFE.length; i++) sq = sq.split(SAFE[i]).join('_'); return sq; }
  // Each letter once, or held down (three or more).
  function stretch(w) { return w.replace(/./g, function (c) { return c + '(?:' + c + c + '+)?'; }); }

  // Where a word can start or end: beside anything that isn't a letter in the name as typed (a digit too, though it may
  // stand for one), and where a capital follows a small letter ("bigDog").
  function outside(s, n, i) { var c = s.charAt(i); return !/[a-z\u00f1]/.test(n.charAt(i)) || c.toLowerCase() === c.toUpperCase(); }
  function hump(s, i) { var a = s.charAt(i - 1), b = s.charAt(i); return a !== a.toUpperCase() && b !== b.toLowerCase(); }
  // How many characters the rude word starting at i takes up, with the rest of its word; 0 if there isn't one.
  function wordAt(s, n, i) {
    if (!outside(s, n, i - 1) && !hump(s, i)) return 0;
    var t = n.slice(i), m = WORD_RE.exec(t);
    if (m) return m[0].length;
    m = WHOLE_RE.exec(t);
    var end = m ? i + m[0].length : 0;
    return m && (outside(s, n, end) || hump(s, end)) ? m[0].length : 0;
  }
  function mask(s, n) {
    var out = '', i = 0;
    while (i < s.length) {
      var len = wordAt(s, n, i) || 1;
      out += s.charAt(i) + new Array(len).join('*');
      i += len;
    }
    return out;
  }
  // A word spelled out a letter at a time ("a.b.c", "a b c").
  function spelled(n) {
    var re = /(?:^|[^a-z\u00f1])((?:([a-z\u00f1])\2*[^a-z\u00f1]{1,3}){2,}([a-z\u00f1])\3*)(?![a-z\u00f1])/g, m;
    while ((m = re.exec(n))) {
      var w = m[1].replace(/([a-z\u00f1])\1+/g, '$1').replace(/[^a-z\u00f1]/g, '');
      if (wordAt(w, w, 0)) return true;
    }
    return false;
  }
  // Phone numbers: seven or more digits with at most three spaces, dots, dashes or brackets between them. Counting up or
  // down, a couple of digits repeated (1000000), thousands with commas and two years (2026-2027) aren't one.
  function hidePhone(s) {
    var shape = '', i, c, k, d, BASE = [0x30, 0x660, 0x6f0, 0xff10];
    for (i = 0; i < s.length; i++) {
      c = s.charAt(i); k = c.charCodeAt(0); d = -1;
      for (var b = 0; b < 4; b++) if (k >= BASE[b] && k < BASE[b] + 10) d = k - BASE[b];
      shape += d >= 0 ? d : c.toLowerCase() !== c.toUpperCase() || (k > 0x58f && k < 0x2000) || (k > 0x303f && k < 0xd800) ? 'a' : c === ',' ? ',' : ' ';
    }
    var starred = shape.replace(/\d(?:[^\da]{0,3}\d){6,}/g, function (p) {
      var ds = p.replace(/\D/g, ''), kinds = 0;
      for (var j = 0; j < 10; j++) if (ds.indexOf(j) !== -1) kinds++;
      if (kinds < 3 || '01234567890'.indexOf(ds) !== -1 || '09876543210'.indexOf(ds) !== -1 ||
        /^\d{1,3}(,\d{3})+$/.test(p) || /^(19|20)\d\d\D+(19|20)\d\d$/.test(p)) return p;
      return p.replace(/\d/g, '*');
    });
    var out = '';
    for (i = 0; i < s.length; i++) out += starred.charAt(i) === '*' ? '*' : s.charAt(i);
    return out !== s && starred.indexOf('a') === -1 ? 'Player' : out;      // nothing but a number
  }

  // An x or two in front is decoration ("xXNameXx").
  var WORD_RE = new RegExp('^x*?(?:' + WORDS.map(stretch).join('|') + ')[a-z\\u00f1]*');
  var WHOLE_RE = new RegExp('^x*?(?:' + WHOLE.map(stretch).join('|') + ')s*x*');
  var WORST_SQ = WORST.map(squash);

  function clean(name) {
    if (name == null) return name;
    // An accent typed as its own character is joined to its letter first; a clean name still comes back exactly as it was.
    var typed = String(name), whole = typed.normalize('NFC'), s = hidePhone(whole), n = norm(s);
    if (spelled(n)) return 'Player';
    var out = mask(s, n), sq = unsafe(squash(n)), left = unsafe(squash(norm(out)));
    // Masking can't cover a word spread across the name, so the whole name goes.
    for (var i = 0; i < WORST_SQ.length; i++) if (sq.indexOf(WORST_SQ[i]) !== -1 && (out === s || left.indexOf(WORST_SQ[i]) !== -1)) return 'Player';
    return out === whole ? typed : out;
  }
  function isBad(name) { return name != null && clean(name) !== String(name); }

  window.NameFilter = { clean: clean, isBad: isBad };

  // ---- Name boxes on the page ----
  var SEL = '#name, #inName, #joinName, #hostName, #newName, #ptyName, input[data-name-filter]';
  function fix(inp) {
    if (!inp || inp.tagName !== 'INPUT' || !inp.value) return;
    var c = clean(inp.value);
    if (c === inp.value) return;
    inp.value = c.slice(0, inp.maxLength > 0 ? inp.maxLength : c.length);
    // Let the game see the new value (games that save the name on input/change save the clean one).
    try { inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
  }
  function fixAll() { var l = document.querySelectorAll(SEL); for (var i = 0; i < l.length; i++) fix(l[i]); }
  function onKey(e) { if (e.key === 'Enter') fixAll(); }
  document.addEventListener('click', fixAll, true);
  document.addEventListener('pointerdown', fixAll, true);
  document.addEventListener('submit', fixAll, true);
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('focusout', function (e) { if (e.target && e.target.matches && e.target.matches(SEL)) fix(e.target); }, true);
  document.addEventListener('change', function (e) { if (e.target && e.target.matches && e.target.matches(SEL)) fix(e.target); }, true);
  function boot() { fixAll(); setTimeout(fixAll, 300); setTimeout(fixAll, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
