/*
 * The bigger ordinary buildings of the Garment District, 34th to 42nd Street between Fifth and Eighth Avenue, a line each, read as eastsidetowers.js is (how: top of eastside.js). Made by tools/landmarks/chelsea-plain.py tall: don't edit,
 * the lines by hand stand in tools/landmarks/garment-tall-lines.json, all the others follow from year, class, floors and wall (credits/chelsea.md).
 */
(function () {
  'use strict';
  // water tanks where the scan of 2017 has them: x, z, how high the top is, radius
  Object.assign(RP.EastTanks, {
    gd39w16: '482.8,491.3,50,1.8', gd38w29: '422.8,529.1,73.9,2.4', gd38w39: '399.6,523.3,49.7,1.8 394.9,523.4,53.2,2 399.2,532.9,56.1,2.5', gdBn1385: '100.8,588,98,1.6', gdBn1372: '199.9,583.2,84,2.6', gd38w28: '442.1,580,59.8,2.5',
    gd38w8: '518.9,584.6,57.9,2.4', gd37w5: '493.5,608.5,58.3,2.2', gdBn1372c: '233.5,655.1,70.7,2.5 222.6,661.7,71.9,2', gd37w12: '488.4,653.6,56.4,2.4', gdAv8n520: '-207.2,693.1,54.6,2.2', gd36w35: '414.2,686.7,54.8,2.2',
    gd36w149: '82,679.8,56.5,2.5', gd36w53: '363.3,682.6,57.8,2.3', gd36w70: '353.5,737.4,70.7,2.5 347.3,737.2,69.6,2.4', gd36w152: '59.5,735.9,44.9,2', gd36w28: '443.6,748.7,57.5,2.2', gd36w20: '466.8,743.1,55.9,2.1',
    gdAv5n372: '554.1,765.9,58.2,2', gd35w35: '410.3,759.6,57.2,2.4', gd35w43: '400.2,762.6,57.7,2.1', gd35w131: '131.7,767.7,65.6,2.4', gd35w29: '442.5,764,58,2.5', gdAv5n358: '550.1,835.3,56,2.4'
  });
  RP.East.towers({
    gdBn1460: 'k tan WSW | Black 4.6 |', gdBn1450: 'l buff V | Show 5.4 | beaux', gdAv6n1071: 'l ash N | Iron 5.4 | gothic',
    gd41w120: 'g #8c9ba4 #a9bac4 #bfd3de | Glass 5 | flats', gd40w115: 'l cream V | Lime 5.4 | beaux', gdBn5: 'b #a3a8aa #4a5054 | Glass 6 | office',
    gdBn1440: 'l ash S | Lime 5.4 | beaux', gdBn1431: 'l cream S | Lime 5.4 | beaux', gd40w143: 'o conc | Grey 4 | f=9',
    gd40w8: 'l ash V | Show 5.4 | beaux', gd40w54: 'l tan V | Iron 5.4 | beaux', gd40w60: 'l lime W | Iron 5.4 | beaux',
    gd40w70: 'l ash W | Iron 5.4 | beaux', gd40w24: 'l lime N | Iron 5.4 | gothic flats', gdAv6n1050: 'k tan NW | Glass 5 | fresh',
    gd40w50: 'l red V | Iron 5.4 | beaux f=9', gd39w117: 'g #aeb8bb #c6d0d2 #d8e4e8 | Glass 5 | flats', gdAv6n1040: 'l buff N | Show 5.4 | gothic',
    gd39w1: 'l tan W | Iron 5.4 | beaux', gd39w15: 'l cream N | Iron 5.4 | gothic', gd39w51: 'l #8a745c N | Iron 5.4 | gothic',
    gdBn1412: 'l tan W | Lime 5.4 | beaux', gd39w32: 'l buff N | Iron 5.4 | gothic flats', gd39w54: 'l cream N | Iron 5.4 | gothic',
    gd39w42: 'l tan N | Iron 5.4 | gothic', gd39w30: 'g #868d91 #5d666a #c4cfd3 | Glass 5 | flats', gd39w108: 'l cream N | Show 5.4 | gothic',
    gd39w16: 'l tan V | Iron 5.4 | round', gd339z506: 'g #868d91 #5d666a #c4cfd3 | Glass 5 | flats f=43', gd39w214: 'l buff S | Lime 5.4 | beaux flats',
    gdAv6n1031: 'k tan N | Glass 5 | fresh', gd38w63: 'k #8a745c S | Lime 5.6 | crown=.8 belt=2,-2', gd38w109: 'l buff S | Show 5.4 | beaux',
    gd38w21: 'l ash V | Iron 5.4 | beaux', gd38w45: 'k tan N | Glass 5 | fresh', gd38w27: 'g #aeb8bb #c6d0d2 #d8e4e8 | Glass 5 | flats',
    gd38w29: 'l ash V | Iron 5.4 | beaux', gd38w39: 'l lime W | Iron 5.4 | beaux', gd38w57: 'k buff S | Lime 5.6 | crown=1 belt=2,-2',
    gd38w49: 'l tan W | Iron 5.4 | round', gdBn1384: 'l tan S | Show 5.4 | beaux', gd38w22: 'l red V | Iron 5.4 | round',
    gd38w48: 'l lime W | Iron 5.4 | beaux', gdBn1385: 'l buff S | Show 5.4 | beaux', gd38w60: 'l buff S | Iron 5.4 | beaux f=6',
    gdBn1372: 'l tan S | Show 5.4 | round', gd38w28: 'l #8a745c V | Iron 5.4 | round flats', gd38w34: 'k tan NW | Glass 5 | fresh',
    gd38w42: 'l cream W | Iron 5.4 | beaux', gd38w8: 'l ash S | Lime 5.4 | beaux', gd38w66: 'k tan WNW | Gran 4.8 |',
    gd37w35: 'l lime V | Iron 5.4 | beaux', gd37w11: 'd #6f7577 #3d4245 | Glass 5 | flats', gdBn1372b: 'l buff S | Show 5.4 | beaux',
    gd37w29: 'g #9aa3a5 #6f797c #d3dfe2 | Glass 5 | flats', gd37w1: 'l terra S | Show 5.4 | beaux', gdAv6n1001: 'l cream N | Show 5.4 | gothic',
    gd37w33: 'g #8c9ba4 #a9bac4 #bfd3de | Glass 5 | flats', gd37w21: 'g #8c9ba4 #a9bac4 #bfd3de | Glass 5 | flats', gd37w49: 'l #8a745c V | Iron 5.4 | beaux',
    gd37w13: 'l cream W | Iron 5.4 | beaux', gd37w39: 'l ash N | Iron 5.4 | gothic', gd37w5: 'l buff S | Show 5.4 | beaux',
    gd37w36: 'l red V | Iron 5.4 | round f=15', gd37w48: 'l cream V | Iron 5.4 | beaux', gd37w40: 'l lime V | Iron 5.4 | beaux',
    gd37w134: 'l buff V | Show 5.4 | beaux', gd37w4: 'g #aeb8bb #c6d0d2 #d8e4e8 | Glass 5 | flats', gd37w148: 'l ash N | Show 5.4 | gothic',
    gd37w20: 'l terra S | Iron 5.4 | beaux', gd37w8: 'l ash S | Show 5.4 | beaux', gdBn1372c: 'l brown N | Show 5.4 | gothic',
    gd37w60: 'g #868d91 #5d666a #c4cfd3 | Glass 5 | flats', gd37w12: 'l lime W | Iron 5.4 | beaux', gd37w44: 'g #aeb8bb #c6d0d2 #d8e4e8 | Glass 5 | office',
    gdAv6n980: 'k tan NWN | Gran 4.8 |', gdBn1359: 'l lime N | Show 5.4 | gothic', gdAv8n520: 'l cream N | Show 5.4 | gothic f=11',
    gd36w19: 'l brown N | Iron 5.4 | gothic f=11', gd36w3: 'd #6f7577 #3d4245 | Glass 5 | flats', gd36w29: 'l tan W | Iron 5.4 | beaux',
    gd36w141: 'l buff V | Show 5.4 | beaux', gd36w35: 'l tan S | Iron 5.4 | round flats', gd36w63: 'l lime N | Iron 5.4 | gothic',
    gd36w43: 'l buff N | Iron 5.4 | gothic f=13', gd36w7: 'l buff V | Iron 5.4 | beaux', gd36w25: 'l #8a745c W | Iron 5.4 | beaux',
    gd36w149: 'l buff V | Show 5.4 | beaux', gd36w15: 'l ash V | Iron 5.4 | beaux', gd36w53: 'l buff V | Iron 5.4 | beaux',
    gd36w142: 'l lime V | Show 5.4 | beaux', gd36w16: 'l cream N | Iron 5.4 | gothic', gd36w60: 'k tan N | Glass 5 | fresh',
    gd36w70: 'k lime SDS | Lime 5.6 | crown=.8 belt=2,-2', gd36w48: 'g #868d91 #5d666a #c4cfd3 | Glass 5 | flats', gd36w38: 'g #9aa3a5 #6f797c #d3dfe2 | Glass 5 | flats',
    gdBn1350: 'l ash N | Show 5.4 | gothic', gd36w52: 'k tan NW | Glass 5 | fresh', gd36w206: 'l red V | Lime 5.4 | round f=13',
    gd36w152: 'l ash V | Show 5.4 | beaux f=9', gd36w28: 'l brown W | Iron 5.4 | beaux', gdAv5n384: 'l terra S | Show 5.4 | beaux',
    gd36w20: 'l cream W | Iron 5.4 | beaux', gd36w132: 'l #8a745c N | Show 5.4 | gothic', gdBn1333: 'l lime V | Show 5.4 | beaux flats',
    gd35w9: 'o conc | Grey 4 | f=5', gdAv5n372: 'k buff SDS | Lime 5.6 | crown=.8 belt=2,-2', gd35w57: 'k tan NW | Glass 5 | fresh',
    gd35w63: 'g #aeb8bb #c6d0d2 #d8e4e8 | Glass 5 | flats', gd35w35: 'l lime W | Iron 5.4 | beaux', gd35w43: 'l tan W | Iron 5.4 | round',
    gd35w131: 'l cream S | Show 5.4 | beaux f=12', gd35w3: 'l cream W | Show 5.4 | beaux', gd35w29: 'l lime V | Iron 5.4 | beaux',
    gd35w147: 'l buff N | Show 5.4 | gothic', gdAv6n960: 'b white #596064 | Grey 4.6 |', gd35w36: 'k buff SDS | Lime 5 | crown=.8 belt=1',
    gdAv5n366: 'l ash W | Show 5.4 | beaux', gd35w40: 'l tan W | Iron 5.4 | beaux', gd34w31: 'l tan V | Iron 5.4 | round',
    gd34w31b: 'l cream V | Iron 5.4 | beaux', gd34w7: 'l cream S | Iron 5.4 | beaux', gd34w17: 'l tan S | Iron 5.4 | round',
    gdBn1328: 'l cream S | Show 5.4 | beaux flats', gd34w15: 'k lime SDS | Lime 5 | crown=.8 belt=1', gd34w43: 'l ash V | Iron 5.4 | beaux',
    gd34w31c: 'l lime V | Iron 5.4 | beaux f=5', gd34w1: 'l cream S | Iron 5.4 | beaux', gdAv5n358: 'l cream V | Lime 5.4 | beaux'
  });
})();
