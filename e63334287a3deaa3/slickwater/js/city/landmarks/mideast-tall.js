/*
 * The bigger ordinary buildings of Midtown East, 50th to 59th Street, a line each, read as eastsidetowers.js is (how: top of eastside.js). Made by tools/landmarks/mideastplain.py tall: don't edit,
 * the lines by hand stand in tools/landmarks/mideast-tall-lines.json, all the others follow from year, class, floors and wall (credits/mideast.md).
 */
(function () {
  'use strict';
  // water tanks where the scan of 2017 has them: x, z, how high the top is, radius
  Object.assign(RP.EastTanks, {
    mp59e332: '1553.9,-1114.6,42.1,2.5 1553.7,-1103.4,40.5,2.2', mpSn30: '1839.2,-1088.2,56.9,2', mp58e339: '1557.3,-1084.6,44.8,2.4 1568.5,-1072.6,39.5,1.9', mp57e447: '1801.7,-998.6,58,1.4', mp57e227: '1340.9,-985.7,56.4,1.6', mp57e433: '1760.1,-1003.9,62.4,2.4 1769.4,-1006.6,54.2,1.6 1767.6,-983.4,50.7,1.5',
    mp52e155: '1133.8,-596.2,44.9,2.3 1141.8,-591.3,38.1,1.8', mp51e425: '1721.1,-516.8,39.7,2.5', mp51e433: '1754.8,-510.9,42.5,2.1', mpBn30: '1755.8,-458.5,39.9,2.3', mp50e230: '1322,-385.6,42,2.7'
  });
  RP.East.towers({
    mpSn40: 'k red NWN | Gran 4.8 |', mp59e332: 'l lime S | Lime 5.4 | beaux', mp59e222: 'g #868d91 #5d666a #c4cfd3 | Glass 5 | office f=5',
    mp59e418: 'k tan NWN | Gran 4.8 |', mpSn35: 'k white WS | Grey 4.6 |', mpAv3n983: 'd #6f7577 #3d4245 | Glass 5 | office f=37',
    mpSn30: 'k tan DS | Lime 5.6 | crown=1 belt=2,-2', mp58e339: 'k red S | Lime 5 | crown=.8 belt=1', mpSn25: 'k red DS | Lime 5.6 | crown=.8 belt=2,-2',
    mpMn611: 'k red DSD | Rust 4.6 | crown=.8 belt=1', mpSn16: 'k red WSW | Gran 4.6 |', mp58e210: 'k white WSW | Gran 4.6 |',
    mp58e320: 'k white WSW | Gran 4.6 |', mp58e420: 'k tan WNW | Gran 4.8 |', mp58e410: 'k #8a745c WSW | Black 4.6 |',
    mp57e19: 'g #aeb8bb #c6d0d2 #d8e4e8 | Glass 5 | office', mp57e145: 'l lime W | Lime 5.4 | beaux f=12', mp57e5: 'l red S | Show 5.4 | round',
    mp57e447: 'k salmon SDS | Lime 5.6 | crown=.8 belt=2,-2', mpSn4: 'k buff S | Lime 5.6 | crown=.8 belt=2,-2', mp57e317: 'k red SDS | Lime 5.6 | crown=1 belt=2,-2',
    mp57e419: 'k brown SDDS | Lime 5.6 | crown=1 belt=2,-2', mp57e345: 'k tan S | Lime 5.6 | crown=.8 belt=2,-2', mp57e333: 'k red SDDS | Lime 5.6 | crown=.8 belt=2,-2',
    mp57e441: 'g #8c9ba4 #a9bac4 #bfd3de | Glass 5 | flats', mp57e227: 'k red DS | Lime 5.6 | crown=.8 belt=2,-2', mp57e207: 'g #a9b4b7 #c3cbcd #cfdde2 | Glass 5.5 | flats',
    mp57e433: 'k buff S | Lime 5.6 | crown=.8 belt=2,-2', mp57e153: 'k white WS | Gran 4.6 |', mp57e15: 'g #868d91 #5d666a #c4cfd3 | Glass 5 | office',
    mp57e235: 'k white WSW | Grey 4.6 |', mp57e110: 'k salmon WS | Grey 4.6 |', mp57e350: 'k tan S | Lime 5.6 | crown=1 belt=2,-2',
    mp57e340: 'k tan S | Lime 5.6 | crown=1 belt=2,-2', mp57e32: 'l ash N | Iron 5.4 | gothic', mp57e212: 'k lime N | Glass 5 | fresh',
    mp57e440: 'k white WS | Gran 4.6 |', mp57e220: 'k white WS | Gran 4.6 |', mp57e322: 'k lime SDDS | Lime 5.6 | crown=.8 belt=2,-2',
    mp57e330: 'k #8a745c WNW | Glass 5 | fresh', mp57e8: 'k tan WNW | Gran 4.8 |', mpSn2: 'k red S | Lime 5.6 | crown=.8 belt=2,-2',
    mp57e250: 'g #7f898d #969fa3 #bcc8cc | Glass 5.5 | office', mpSn1: 'k deep S | Lime 5.6 | crown=.8 belt=2,-2', mp56e9: 'k grey WNW | Gran 4.8 |',
    mp56e155: 'k tan WS | Gran 4.6 |', mp56e165: 'g #868d91 #5d666a #c4cfd3 | Glass 5 | office f=7', mp56e227: 'l ash W | Show 5.4 | beaux',
    mp56e209: 'k white WS | Black 4.6 |', mpSn14: 'k buff SDS | Lime 5.6 | crown=.8 belt=2,-2', mp56e141: 'k #8a745c DS | Lime 5.6 | crown=1 belt=2,-2',
    mp56e333: 'k #b5afa4 WNW | Gran 4.8 |', mp56e433: 'k red WSW | Black 4.6 |', mp56e405: 'k rust WSW | Gran 4.6 |',
    mp56e150: 'k red WS | Gran 4.6 |', mp56e440: 'k white WS | Black 4.6 |', mpSn20: 'k salmon WS | Grey 4.6 |',
    mpAv1n1005: 'l red V | Show 5.4 | round f=7', mp56e160: 'l buff N | Lime 5.4 | gothic', mp56e60: 'k tan WS | Grey 4.6 |',
    mpSn25b: 'k pink WSW | Grey 4.6 |', mp55e121: 'k #b5afa4 WS | Gran 4.6 |', mp55e155: 'k deep WS | Black 4.6 |',
    mp56e36: 'k red WSW | Gran 4.6 |', mp55e115: 'd #6f7577 #3d4245 | Glass 5 | flats', mp55e333: 'k tan WSW | Black 4.6 |',
    mp55e231: 'g #9aa6aa #b9c2c4 #cddade | Glass 5 | flats', mpLn661: 'l tan S | Show 5.4 | beaux', mp55e141: 'k tan WS | Black 4.6 |',
    mp55e127: 'k tan WNW | Gran 4.8 |', mp55e412: 'k #8a745c WSW | Gran 4.6 |', mp55e238: 'k tan WSW | Gran 4.6 |',
    mp55e160: 'k salmon WS | Gran 4.6 |', mp55e310: 'k rust SDDS | Lime 5.6 | crown=1 belt=2,-2', mp55e152: 'k tan NWN | Gran 4.8 |',
    mpAv1n984: 'k conc S | Lime 5.6 | crown=.8 belt=2,-2', mp54e425: 'k white WSW | Grey 4.6 |', mp55e66: 'k tan WNW | Gran 4.8 |',
    mp55e110: 'k tan NWN | Gran 4.8 |', mpSn50: 'k tan WS | Grey 4.6 |', mpSn45: 'k white WS | Black 4.6 |',
    mp54e3: 'k pink WS | Gran 4.6 | f=9', mp54e321: 'k red S | Lime 5 | crown=.8 belt=1', mp54e3b: 'k ash WSW | Grey 4.6 |',
    mp54e125: 'k brown WNW | Gran 4.8 |', mp54e425b: 'k white WS | Black 4.6 |', mpMn532: 'k tan WSW | Grey 4.6 |',
    mp54e320: 'k #8a745c WS | Grey 4.6 |', mp54e232: 'd #55595b #33383b | Glass 5 | flats', mpTn885: 'k deep NWN | Gran 4.8 | f=8',
    mp54e220: 'k red WS | Black 4.6 |', mpSn60: 'k gold WSW | Grey 4.6 |', mpMn521: 'l buff W | Iron 5.4 | beaux',
    mp53e1: 'l cream N | Iron 5.4 | gothic', mp53e347: 'k buff WSW | Black 4.6 |', mp53e211: 'k grey WS | Grey 4.6 | f=14',
    mp53e333: 'k red SDS | Lime 5.6 | crown=1 belt=2,-2', mp53e326: 'k salmon SDS | Lime 5.6 | crown=.8 belt=2,-2', mp53e154: 'o conc | Grey 4 | f=10 noshops',
    mp52e155: 'k tan S | Lime 5 | crown=.8 belt=1', mp52e223: 'k buff NWN | Gran 4.8 |', mp52e49: 'k buff WS | Black 4.6 |',
    mp52e301: 'k brown NWN | Gran 4.8 | f=6', mp52e415: 'k buff WSW | Black 4.6 | f=12', mp52e345: 'k red WS | Black 4.6 |',
    mp52e415b: 'k buff WSW | Black 4.6 | f=12', mp52e11: 'k #85898b WNW | Gran 4.8 |', mp52e414: 'k red DS | Lime 5.6 | crown=.8 belt=2,-2',
    mp52e340: 'k brown DSD | Lime 5 | crown=.8 belt=1', mp52e16: 'l buff N | Iron 5.4 | gothic', mp52e424: 'k tan SDDS | Lime 5.6 | crown=.8 belt=2,-2',
    mp52e226: 'k #b5afa4 WNW | Gran 4.8 |', mp52e434: 'k buff SDDS | Lime 5.6 | crown=1 belt=2,-2', mp52e320: 'k buff WS | Gran 4.6 |',
    mp52e444: 'k red S | Lime 5 | crown=.8 belt=1', mp52e206: 'k grey NW | Glass 5 | fresh', mp52e450: 'k rust S | Lime 5.6 | crown=1 belt=2,-2',
    mp52e12: 'l lime W | Iron 5.4 | beaux', mp52e10: 'l cream W | Iron 5.4 | beaux', mp51e425: 'k tan DSD | Rust 4.6 | crown=.8 belt=1',
    mp51e439: 'k #8a745c S | Lime 5.6 | crown=.8 belt=2,-2', mp51e39: 'l lime S | Iron 5.4 | beaux f=8', mp51e455: 'k salmon S | Lime 5 | crown=.8 belt=1 f=5',
    mp51e433: 'k buff S | Lime 5.6 | crown=1 belt=2,-2', mp51e211: 'k white WS | Gran 4.6 |', mp51e335: 'k rust WS | Grey 4.6 |',
    mp51e340: 'k pink WS | Grey 4.6 |', mp51e420: 'k red WS | Black 4.6 |', mp51e400: 'k tan NWN | Gran 4.8 |',
    mpBn30: 'k deep SDDS | Lime 5.6 | crown=1 belt=2,-2', mp51e34: 'g #9aa3a5 #6f797c #d3dfe2 | Glass 5 | office', mp50e249: 'd #6f7577 #3d4245 | Glass 5 | flats',
    mp50e317: 'k tan DS | Lime 5.6 | crown=.8 belt=2,-2', mp50e145: 'k conc NWN | Gran 4.8 |', mpBn20: 'k tan WS | Black 4.6 |',
    mp50e221: 'k white WS | Gran 4.6 |', mp50e245: 'k red NWN | Gran 4.8 |', mp50e307: 'k red WSW | Black 4.6 |',
    mp50e151: 'k tan SDS | Rust 4.6 | crown=.8 belt=1', mpBn12: 'k white WS | Grey 4.6 |', mp50e230: 'k salmon S | Rust 4.6 | crown=.8 belt=1',
    mp49e333: 'k white WSW | Black 4.6 |'
  });
})();
