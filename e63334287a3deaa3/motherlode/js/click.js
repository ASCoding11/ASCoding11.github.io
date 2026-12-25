/*
 * Idle Mine Tycoon: with a mouse you click. The game's texts are written for a finger ("Tap the miner"); on a computer whose main
 * pointer is a mouse they come out of the dictionary saying "Click", in English and in Spanish. Touch screens keep every word.
 * Loaded before any script that keeps a text. MLClick.words(text) is the change by itself (test.js).
 */
(function (root) {
  'use strict';
  var EN = [[/\bTAP\b/g, 'CLICK'], [/\bTapping\b/g, 'Clicking'], [/\btapping\b/g, 'clicking'], [/\bTaps\b/g, 'Clicks'], [/\btaps\b/g, 'clicks'], [/\bTap\b/g, 'Click'], [/\btap\b/g, 'click']];
  // (Spanish says "hacer clic en" where it says "tocar", so what follows the verb decides)
  function both(from, to) { return [[new RegExp('(^|[^\\wáéíóúñ])t' + from, 'g'), '$1h' + to], [new RegExp('(^|[^\\wáéíóúñ])T' + from, 'g'), '$1H' + to]]; }
  var ES = [[/¡TOCA!/g, '¡CLIC!']].concat(both('oca (?=para |[\\d.,]+ (?:mil )?veces)', 'az clic '), both('oca al ', 'az clic en el '), both('oca a (?=\\S)', 'az clic en '), both('oca (?=\\S)', 'az clic en '), both('[óo]ca(?:lo|la|los|las)(?![\\wáéíóúñ])', 'az clic'),
    [[/\bl[oa]s? tocas(?![\wáéíóúñ])/g, 'haces clic'], [/\btoques(?=[.!]?$)/g, 'hagas clic'], [/\btocar(?![\wáéíóúñ])/g, 'hacer clic'], [/\btoque(?![\wáéíóúñ])/g, 'clic'], [/\btoques(?![\wáéíóúñ])/g, 'clics']]);
  function words(s, lang) { (lang === 'es' ? ES : EN).forEach(function (r) { s = s.replace(r[0], r[1]); }); return s; }
  root.MLClick = { words: words };
  if (typeof module !== 'undefined' && module.exports) { module.exports = root.MLClick; return; }
  var B = root.BackRoomLang, mouse = root.matchMedia && root.matchMedia('(hover:hover) and (pointer:fine)');
  if (!B || !B.t || !mouse || !mouse.matches) return;
  var t = B.t; B.t = function (s, v) { var r = t.call(B, s, v); return typeof r === 'string' && /tap|to[cq]|tóc/i.test(r) ? words(r, B.get()) : r; };
})(typeof window !== 'undefined' ? window : globalThis);
