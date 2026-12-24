/*
 * The East Side's fifth list: the small public houses between 14th and 42nd Street that were still ordinary: two music halls, chapels, a synagogue, schools, an institute, two garages, and the last odd shops
 * and flats. A line each, read as eastsidetowers.js is (how: top of eastside.js); outlines in eastsidedata5.js. What is known of each and what was judged: credits/eastside.md.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, O = RP.East, P0 = { plain: true }, PU = { plain: true, under: true };
  O.towers({
    ep41e22: 'l #8a745c W | Iron 5 | beaux', ep39e25: 'k #8f8573 WS | Grey 4.6 | noshops', ep37e307: 'k buff DSD | Rust 4.2 | crown=.8 belt=1 f=6', epLexington281: 'k lime DSD | Rust 4.6 | crown=.8 belt=1 noshops',
    epX381: 'l brown V | Show 5.4 | beaux', epFirst613: 'k conc S | Grey 4 | blank noshops', ep35e159: 'k white S | Lime 3.4 | crown=.4 noshops', ep35e248: 'k buff S | Rust 4 | crown=.5 noshops',
    ep34e51: 'k white S | Rust 4 | crown=.8 belt=1', epSecond621: 'k rust D | Rust 4 | crown=.6', epFirst593: 'k stonebrown DSD | Rust 3.7 | crown=.8 f=4', ep33e325: 'k buff P | Lime 4 | blank noshops',
    ep33e162: 'k red DSD | Rust 4 | crown=.8 belt=1', ep30e208: 'k red DSD | Lime 4 | crown=.8 belt=1 noshops f=4', ep30e10: 'o conc | Grey 4 | f=8', epThird423: 'k rust DSD | Lime 4.2 | crown=.8 belt=1',
    ep29e133: 'k tan P | Lime 4 | blank noshops', ep29e201: 'k tan S | Lime 3 | crown=.4 noshops', ep29e430: 'g #8fa3ab #b8c4c8 #cfe4ee | Glass 5 | office f=4', ep27e234: 'k tan P | Lime 4 | blank noshops',
    ep27e138: 'k buff SDS | Rust 4.6 | crown=.8 belt=1', ep26e215: 'k red S | Lime 4 | crown=.8 belt=1 f=5', ep26e223: 'k lime S | Lime 4.6 | crown=.6 noshops f=2', epFirst421: 'k brown S | Lime 4 | crown=.4 noshops f=2',
    epSecond411: 'k white WS | Gran 4.2 |', ep23e127: 'k #b9ae98 P | Glass 4 | blank noshops', ep23e158: 'k red SDS | Lime 4 | crown=.8 belt=1 f=4', epFirst375: 'k stonebrown DSD | Lime 4 | crown=.8 belt=1',
    epSecond373: 'k rust DSD | Rust 4.6 | crown=.8 belt=1 noshops', ep21e217: 'k ash WS | Black 4 | noshops', ep19e241: 'o conc | Grey 3.4 | f=4', epThird167: 'l buff W | Show 5.4 | round',
    ep16e130: 'k red DSD | Lime 4 | crown=.8 belt=1 noshops', ep15e115: 'k #8a745c D | Lime 4.4 | belt=1 noshops', epIrving17: 'k red DS | Rust 5 | crown=.8 belt=1 noshops', epSecond236: 'k lime DSD | Rust 4.6 | crown=.8 belt=1 noshops',
    ep14e321: 'k grey S | Lime 4 | crown=.8 belt=1'
  });
  S('epSteel', { kind: 0, tex: 'stucco', wall: '#23262a', rough: 0.35, metal: 0.4, grit: 0.15 }); S('epCream', { kind: 0, tex: 'stucco', wall: '#d2c9b4', rough: 0.6 }); S('epRed', { kind: 0, tex: 'stucco', wall: '#7a2f2b', rough: 0.45 });
  // a marquee over the door: how wide, how high it hangs, how far it reaches, what is on it, what is on tonight
  function marquee(k, w, y, d, name, bill) {
    V.slab(k, -w / 2, w / 2, y, y + 1.5, d, 'epSteel', PU); V.slab(k, -w / 2 - 0.1, w / 2 + 0.1, y + 1.42, y + 1.56, d + 0.1, 'epRed', PU); V.slab(k, -w / 2 - 0.1, w / 2 + 0.1, y - 0.08, y + 0.06, d + 0.1, 'epRed', PU);
    V.slab(k, -w / 2 + 0.25, w / 2 - 0.25, y + 0.12, y + 0.6, d + 0.03, 'epCream', P0); V.text(k, name, 0, y + 0.76, 0.56, d + 0.05, 'glowwhite', { w: 1 }); V.text(k, bill, 0, y + 0.23, 0.27, d + 0.06, 'epSteel', { w: 1 });
  }
  function cross(k, x, y, h, st) { V.slab(k, x - h * 0.05, x + h * 0.05, y, y + h, 0.16, st, P0); V.slab(k, x - h * 0.3, x + h * 0.3, y + h * 0.62, y + h * 0.72, 0.17, st, P0); }
  // the ballroom of 1927 on Irving Place, called after the hall that stood here in the 1860s
  O.more.epIrving17 = { door: true, detail: function (k) { E.front(k, 'e', 1039.9, 2350.1); E.doors(k, 0, 6, 2.6, 'glassDoor', 0.16); marquee(k, 9, 3.5, 2.6, 'IRVING HALL', 'TONIGHT  THE SLOW ELEVATORS'); k.at(); } };
  // the picture house of 1937, streamlined: a plain front with long lines round it, a blade sign, a marquee
  O.more.ep23e127 = { door: true, detail: function (k) {
    E.front(k, 's', 1017, 1737.4); E.doors(k, 0, 7, 2.6, 'glassDoor', 0.16); marquee(k, 11.5, 3.5, 2.7, 'GRAMERCY PARK THEATRE', 'DOORS AT 7  BRING EARPLUGS');
    [6.4, 6.9, 7.4, 11.6, 12.1, 12.6].forEach(function (y) { V.slab(k, -7.8, 7.8, y, y + 0.2, 0.13, 'epRed', PU); }); V.slab(k, -1.6, 1.6, 7.9, 11.3, 0.2, 'epCream', PU); [-1, 0, 1].forEach(function (x) { V.slab(k, x - 0.36, x + 0.36, 8.1, 11.1, 0.23, 'esPane', P0); }); k.at();
  } };
  // the synagogue of 1863, remodelled in 1945 and 1994: of its older front the star was kept
  O.more.ep29e133 = { door: true, detail: function (k) {
    E.front(k, 's', 1097.2, 1265.7); E.doors(k, 0, 1.9, 2.5, 'door', 0.16); V.ring(k, 0, 8.1, 2.5, 0.16, 0.12, 'epCream', { n: 16, inner: false, full: true });
    [1, -1].forEach(function (q) { for (var i = 0; i < 3; i++) { var a = q * Math.PI / 2 + i * Math.PI * 2 / 3, b = a + Math.PI * 2 / 3; k.tube([[Math.cos(a), 9 + Math.sin(a), 0.2], [Math.cos(b), 9 + Math.sin(b), 0.2]], 0.07, 4, 'vGold'); } });
    [-1.9, 1.9].forEach(function (x) { V.slab(k, x - 0.42, x + 0.42, 4.9, 7.6, 0.06, 'esStain', P0); }); V.text(k, 'ADERETH EL', 0, 3.2, 0.4, 0.2, 'epSteel', { w: 1 }); k.at();
  } };
  // the chapel of 2009 on 33rd Street
  O.more.ep33e325 = { door: true, detail: function (k) { E.front(k, 's', 1536, 951.7); E.doors(k, 0, 2.6, 2.8, 'door', 0.16); cross(k, 0, 4.7, 2.9, 'esCopper'); [-3.4, -2.2, 2.2, 3.4].forEach(function (x) { V.slab(k, x - 0.35, x + 0.35, 4.5, 7.4, 0.06, 'esStain', P0); }); V.text(k, 'SACRED HEARTS', 0, 3.4, 0.36, 0.2, 'epSteel', { w: 1 }); k.at(); } };
  O.more.ep27e234 = { door: true, detail: function (k) { E.front(k, 'n', 1363.6, 1445.6); E.doors(k, 0, 2.2, 2.6, 'door', 0.16); cross(k, 0, 4.4, 2, 'vGold'); V.text(k, 'IGLESIA CRISTIANA', 0, 3.3, 0.36, 0.2, 'epSteel', { w: 1 }); k.at(); } };
  O.more.ep30e208 = { door: true, detail: function (k) { E.front(k, 'n', 1262.9, 1208.2); E.doors(k, -1.6, 1.15, 2.4, 'door', 0.16); V.text(k, 'POLISH INSTITUTE', 0, 3.45, 0.27, 0.2, 'epSteel', { w: 1 }); k.at(); } };
})();
