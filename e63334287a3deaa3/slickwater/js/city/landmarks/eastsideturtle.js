/*
 * The East Side's fourth list: Turtle Bay, 42nd to 49th Street between Lexington Avenue and the river: the bigger buildings Midtown East's towers left ordinary. A line each, read as
 * eastsidetowers.js is (how: top of eastside.js); outlines in eastsidedata4.js. Colours are the map's own (measured from the air), storeys the City's; what was judged stands in credits/eastside.md.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, E = L.E, V = RP.Villages, O = RP.East, P0 = { plain: true };
  Object.assign(RP.EastTanks, { et49e145: '1118.6,-358.3,39.5,2.2 1114.2,-349.7,35.3,1.8', et48e230: '1328.5,-221.6,43.6,2.7', et47e230: '1311.3,-150,38.3,2.6', etFirst809: '1620,-53,52.6,1.4', et45e227: '1314.5,-33,71.9,2.3', et44e144: '1125.7,82,27.3,1.6' });
  O.towers({
    etMitchell2: 'k buff SDDS | Lime 5.6 | crown=1 belt=2,-2', etMitchell10: 'k red S | Lime 5.6 | crown=.8 belt=2,-2', et49e235: 'k deep DS | Lime 5.6 | crown=.8 belt=2,-2', et49e145: 'k salmon S | Rust 4.6 | crown=.8 belt=1',
    etSecond926: 'k tan NWN | Gran 4.8 |', et49e333: 'k red WSW | Black 4.6 |', et49e155: 'k red DS | Lime 5.6 | crown=1 belt=2,-2', etSecond924: 'k buff DSD | Lime 5 | crown=.8 belt=1',
    et49e310: 'k white WSW | Gran 4.6 |', et49e150: 'k deep S | Lime 5 | crown=.8 belt=1', et49e146: 'k #8a745c S | Rust 4.6 | crown=.8 belt=1', et49e326: 'k white WSW | Grey 4.6 |',
    et49e142: 'k tan S | Lime 5 | crown=.8 belt=1', et48e153: 'k ash S | Lime 5 | crown=.8 belt=1', et48e317: 'k white WSW | Gran 4.6 |', et48e318: 'g #9aa3a5 #6f797c #d3dfe2 | Glass 5 | office',
    et48e144: 'k red DS | Lime 5.6 | crown=1 belt=2,-2', et48e212: 'k buff DS | Lime 5.6 | crown=.8 belt=2,-2', et48e326: 'k white WNW | Gran 4.8 |', et48e230: 'k rust DSD | Lime 5 | crown=.8 belt=1',
    et47e147: 'd #6f7577 #3d4245 | Glass 5 | flats', et47e305: 'k buff SDDS | Lime 5.6 | crown=.8 belt=2,-2', et47e204: 'k red WSW | Gran 4.6 |', et47e216: 'k #b5afa4 WNW | Gran 4.8 | bal=n:.5',
    et47e230: 'k salmon SDDS | Lime 5.6 | crown=1 belt=2,-2 noshops', et46e333: 'k white WS | Gran 4.6 |', et46e335: 'k #b5afa4 WSW | Gran 4.6 | noshops', et46e315: 'g #86a09b #5c7a74 #c4ded7 | Glass 5 | office',
    et46e305: 'l lime V | Iron 5.4 | beaux', et46e225: 'k #8a745c WSW | Grey 4.6 |', et46e330: 'k #8a745c WS | Gran 4.6 |', et46e240: 'k tan WS | Black 4.6 |', et46e234: 'k tan NWN | Gran 4.8 |',
    etSecond847: 'k #8a745c S | Lime 5 | crown=.8 belt=1', etFirst809: 'k white WS | Gran 4.6 |', et45e335: 'p pale W | Glass 5 | office fresh', et45e205: 'k tan NW | Glass 5 | fresh f=31',
    et1283zn31: 'k grey S | Gran 5 | fresh flats f=21', et45e227: 'l buff N | Lime 5.4 | gothic', etThird730: 'k #a3a8aa WS | Gran 4.6 | f=19', etSecond845: 'k lime N | Glass 5 | fresh',
    et45e321: 'k red WS | Black 4.6 |', et45e336: 'p conc W | Gran 4.8 | office', et45e216: 'l ash N | Lime 5.4 | gothic', et45e150: 'b #a8a294 #4b5053 | Black 4.6 |', et45e132: 'k deep SDDS | Lime 5.6 | crown=1 belt=2,-2',
    et45e228: 'l cream W | Lime 5.4 | beaux', et44e227: 'd #8b8a86 #3d4245 | Glass 5 | flats', et44e307: 'g #aeb8bb #c6d0d2 #d8e4e8 | Glass 6 | flats f=35', et44e137: 'k tan S | Lime 5 | crown=.8 belt=1',
    et44e319: 'p lime W | Gran 4.8 | office', etFirst777: 'd #b9b4a8 #5d666a | Glass 5 | office noshops', et44e230: 'k tan WS | Gran 4.6 |', et44e144: 'b #6d5f4e #40392f | Black 4.6 |',
    et43e211: 'l ash V | Iron 5.4 | beaux', et43e225: 'k brown WS | Black 4.6 | noshops', et43e235: 'k red NWN | Gran 4.8 |', et43e231: 'd #55595b #34383a | Glass 5 | flats', et43e315: 'k rust DS | Lime 5.6 | crown=1 belt=2,-2',
    etFirst763: 'k buff S | Rust 4.6 | crown=.8 belt=1', et42e219: 'b #8f9a97 #56625f | Glass 5 | office f=9'
  });
  [['Blue', '#2f3f5e'], ['Ruby', '#5f3133'], ['Amber', '#87683c'], ['Sea', '#3f5f5e'], ['Clear', '#7f8782']].forEach(function (c) { S('et' + c[0], { kind: 0, tex: 'stucco', wall: c[1], rough: 0.2, grit: 0.05 }); });
  // the church centre of 1963 across from the United Nations: a chapel on the street floor with a high wall of coloured glass toward 44th Street (the pattern is ours)
  O.more.etFirst777 = { detail: function (k) {
    E.front(k, 'n', 1628.6, 81.5); var i, j, G = ['etBlue', 'etRuby', 'etAmber', 'etSea', 'etClear']; V.slab(k, -5.1, 5.1, 0.5, 7.1, 0.14, 'esBronze', { under: true });
    for (i = 0; i < 14; i++) for (j = 0; j < 6; j++) V.slab(k, -4.95 + i * 0.71, -4.95 + i * 0.71 + 0.64, 0.68 + j * 1.05, 1.66 + j * 1.05, 0.17, G[(i * i * 3 + j * j * 5 + i * j * 7 + i + j * 2) % 5], { under: true });
    k.at(); E.front(k, 'e', 1634.6, 89.1); V.text(k, 'CHURCH CENTER', 0, 5.3, 0.5, 0.2, 'vGold', { w: 1 }); k.at();
  } };
  O.more.et47e230 = { detail: function (k) { E.front(k, 'n', 1326.4, -157); V.text(k, 'VANDERBILT BRANCH', 0, 4.75, 0.7, 0.42, 'esBronze', { w: 1 }); k.at(); } };
})();
