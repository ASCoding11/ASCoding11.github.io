/*
 * What photographs on Wikimedia Commons show of a front, where the City's records and the Register's words had it wrong: the wall's colour, the heads of the windows, the cornice and the fire stairs.
 * It fills E.FIX (lowereast.js, which see for the letters). The files that were looked at are listed in credits/lowereast.md; nothing of theirs is in the game.
 *   [address, wall, heads, cornice, extras, trim, { tin: cornice's colour, es: the fire stairs', ... }]     '' or null: leave what the list says
 */
(function () {
  'use strict';
  // the City's list has two houses as 23 Canal Street: the red one is 29 (its sign says so), and 51 Division Street as a second 64 East Broadway; a curtain of mirror glass hangs before 59 East Broadway (lowereastnew.js)
  RP.LowerEast.ROWS.forEach(function (G) { G.forEach(function (r) { if (r[0] === '23 Canal' && r[1] < 1960) r[0] = '29 Canal'; if (r[0] === '64 East Broadway' && r[1] < 1660) r[0] = '51 Division'; }); }); RP.LowerEast.OUT['59 East Broadway'] = 1;
  var E = RP.LowerEast, F = E.FIX;
  [
    // Bayard Street, north side from the Bowery, and south
    ['45 Bayard', 'white', 'flat', 'simp', 'e', 'stone'], ['47 Bayard', 'deep', 'flat', 'brac', 'e', 'brown', { tin: 'brown' }], ['49 Bayard', 'phil', 'band', 'trip', 'pbe', 'cream', { tin: 'green' }], ['51 Bayard', 'grey', 'flat', '', null, 'stone'],
    ['53 Bayard', 'lime', 'jack', 'deep', 'te', 'lime', { tin: 'green' }], ['55 Bayard', 'orange', 'round', 'brac', 'pe', 'teal', { tin: 'teal' }], ['57 Bayard', 'buff', 'round', 'brac', 'pe', 'red', { tin: 'red', es: 'red' }], ['59 Bayard', 'phil', 'flat', 'trip', 'e', 'cream'],
    ['62 Bayard', 'lime'], ['60 Bayard', 'barn', 'round', 'arch', null, 'red', { tin: 'red' }], ['66 Bayard', 'phil', 'cap', '', null, 'white'], ['69 Bayard', 'tan', 'flat', 'gone', 'te', 'cream'], ['72 Bayard', 'tan', 'round', 'brac', null, 'red', { tin: 'red' }],
    // Mott Street below Canal
    ['14 Mott', 'buff'], ['16 Mott', 'barn', '', '', null, 'cream'], ['18 Mott', 'phil', 'round', 'ped', 'pte', 'red', { tin: 'red', es: 'cream' }], ['33 Mott', 'red', 'flat', 'step', 'be', 'cream', { es: 'green' }], ['39 Mott', 'red', 'flat', 'brac', 'e', 'cream', { tin: 'cream', es: 'green' }],
    ['58 Mott', 'red', 'flat', 'gone', 'e', 'brown', { es: 'green' }], ['66 Mott', 'tan', 'flat', 'gone', 'e', 'stone', { es: 'black' }], ['68 Mott', 'dark', '', '', null, 'stone'], ['70 Mott', 'red', 'ped', 'simp', 'e', 'stone'],
    ['72 Mott', 'white', 'ped', 'brac', 'e', 'green', { tin: 'green', es: 'green' }], ['74 Mott', 'white', 'ped', 'brac', 'e', 'green', { tin: 'green', es: 'green' }], ['76 Mott', 'red', 'none', 'gone', '', 'brown'], ['73 Mott', 'red', '', '', null, 'stone', { es: 'red' }],
    ['77 Mott', 'pink', 'flat', 'gone', 'e', 'cream'], ['79 Mott', 'phil', 'flat', 'brac', 'te', 'brown', { es: 'green' }],
    // Mulberry Street
    ['102 Mulberry', 'cream', 'flat', 'gone', 'e', 'cream'], ['106 Mulberry', 'cream', 'flat', 'gone', 'bpe', 'lime', { es: 'red' }], ['110 Mulberry', 'white', 'flat', 'gone', 'e', 'stone'], ['119 Mulberry', 'mint', 'cap', 'ped', 'e', 'stone'],
    ['121 Mulberry', 'pink', 'flat', 'arch', 'e', 'cream', { tin: 'cream' }], ['123 Mulberry', 'red', 'flat', 'gone', 'e', 'cream'], ['131 Mulberry', 'deep', 'flat', 'brac', 'e', 'brown', { tin: 'brown' }], ['133 Mulberry', '', '', '', null, '', { es: 'red' }],
    ['132 Mulberry', 'yellow', 'jack', 'deep', 'e', 'cream', { tin: 'cream' }], ['140 Mulberry', 'orange', '', 'ped', null, '', { es: 'cream' }], ['142 Mulberry', 'red', '', 'step'], ['167 Mulberry', 'red', 'jack', '', 'qe', 'cream'],
    // Canal Street beside the old cinema
    ['33 Canal', 'phil', 'cap', 'ped', 'e', 'brown', { tin: 'green', es: 'green' }], ['35 Canal', 'red', 'flat', 'gone', '', 'brown'], ['37 Canal', 'brown', 'flat', 'gone', 'e', 'brown', { es: 'red' }], ['29 Canal', 'phil', 'cap', 'ped', 'e', 'brown', { tin: 'black', es: 'black', st: 5 }], ['23 Canal', 'tan', 'cap', 'gone', '', 'brown'],
    // East Broadway: the south side by Straus Square, the south side before the bridge, the north side from Catherine Street
    ['165 East Broadway', 'buff', 'flat', 'peak', '', 'stone'], ['167 East Broadway', 'phil', 'flat', 'ped', 'e', 'red', { tin: 'red', es: 'black' }], ['169 East Broadway', 'barn', 'cap', 'brac', 'e', 'brown', { tin: 'black', es: 'black' }], ['171 East Broadway', 'cream', 'seg', 'gone', '', 'stone'],
    ['57 East Broadway', 'barn', 'flat', 'simp', '', 'red', { tin: 'red', n: 3, t: 'pre' }], ['53 East Broadway', 'greybrick', 'flat', 'arch', 'e', 'stone', { es: 'green', n: 3, t: 'pre' }], ['51 East Broadway', 'barn', 'flat', 'brac', 'e', 'green', { tin: 'green' }], ['49 East Broadway', 'white', 'flat', 'ped', '', 'stone', { tin: 'white' }],
    ['47 East Broadway', 'brown', 'cap', 'brac', '', 'green', { tin: 'green', n: 3, t: 'pre' }], ['45 East Broadway', 'grey', 'flat', 'brac', '', 'stone', { tin: 'grey', side: 'le_philP' }], ['43 East Broadway', 'grey', 'cap', 'brac', 'e', 'green', { tin: 'green' }],
    ['22 East Broadway', 'barn', 'cap', 'simp', 'e', 'brown', { tin: 'brown', es: 'red', n: 3, t: 'pre' }], ['24 East Broadway', 'red', 'cap', 'brac', 'e', 'green', { tin: 'green', es: 'green' }], ['26 East Broadway', 'greybrick', 'seg', 'brac', 'b', 'stone', { tin: 'grey' }], ['30 East Broadway', 'white', 'flat', 'ped', 'e', 'stone', { tin: 'white', es: 'cream', n: 3 }],
    ['32 East Broadway', 'phil', 'round', 'brac', 'be', 'cream', { tin: 'red', es: 'red' }], ['34 East Broadway', 'deep', 'cap', 'simp', 'e', 'brown', { tin: 'black', es: 'black' }], ['36 East Broadway', 'barn', 'flat', 'gone', 'e', 'stone', { es: 'red' }], ['38 East Broadway', 'deep', 'cap', 'brac', 'e', 'green', { tin: 'green', es: 'green' }],
    // Orchard Street, and the corners of Rivington
    ['96 Orchard', 'red', 'cap', 'ped', 'e', 'green', { tin: 'green', es: 'green' }], ['98 Orchard', 'red', 'cap', 'ped', 'e', 'green', { tin: 'green', es: 'green' }], ['256 Broome', 'cream', 'round', 'brac', 'pe', 'brown', { tin: 'brown', es: 'brown' }], ['254 Broome', 'cream', 'round', 'brac', 'pe', 'brown', { tin: 'brown' }],
    ['86 Rivington', 'phil', 'round', 'brac', 'qe', 'brown', { tin: 'black', es: 'black' }], ['78 Rivington', 'buff', 'hood', 'dent', 'e', 'cream', { tin: 'cream', es: 'black' }], ['52 Rivington', 'phil', 'seg', 'gone', '', 'red'], ['46 Rivington', 'pink', 'flat', 'gone', 'e', 'none', { es: 'black' }],
    ['56 Ludlow', 'orange', 'ped', 'brac', 'be', 'cream', { tin: 'red', es: 'black' }], ['106 Ridge', 'red', 'jack', 'gone', 'qe', 'cream', { es: 'black' }],
    ['148 Orchard', 'orange', 'cap', 'brac', 'e', 'black', { tin: 'black', es: 'black' }], ['150 Orchard', 'orange', 'cap', 'arch', 'e', 'black', { tin: 'black', es: 'black' }],
    // Division Street, south side, from the bridge and from its east end; Rutgers and Madison Street; Delancey Street east of Clinton
    ['57 Division', 'brown', 'none', 'gone', '', 'brown'], ['53 Division', 'red', 'none', 'gone', '', 'red'], ['51 Division', 'barn', 'cap', 'simp', '', 'red', { tin: 'red' }], ['49 Division', 'white', 'round', 'dent', '', 'stone', { tin: 'white' }], ['47 Division', 'white', 'flat', 'simp', '', 'stone', { tin: 'white' }],
    ['45 Division', 'dark', 'flat', 'simp', 'e', 'brown', { tin: 'black', es: 'black' }], ['41 Division', 'grey', 'flat', 'brac', 'e', 'stone', { tin: 'grey', es: 'black' }], ['39 Division', 'pink', 'flat', 'simp', 'e', 'brown', { tin: 'cream', es: 'sky' }], ['31 Division', 'phil', 'round', 'gone', '', 'cream', { side: 'le_tanP' }], ['25 Division', 'tan', 'flat', 'ped', '', 'cream', { tin: 'red' }],
    ['20 East Broadway', 'barn', 'none', 'gone', '', 'red'], ['29 Rutgers', 'phil', 'hood', 'brac', 'qe', 'cream', { tin: 'grey', es: 'black' }], ['27 Rutgers', 'orange', 'flat', 'ped', 'e', 'brown', { tin: 'green', es: 'black' }], ['27 Madison', 'white', 'flat', 'brac', 'e', 'stone', { tin: 'grey', es: 'cream' }],
    ['166 Delancey', 'dark', 'flat', 'gone', '', 'stone'], ['170 Delancey', 'orange', 'cap', 'ped', 'e', 'cream', { tin: 'red', es: 'black' }], ['172 Delancey', 'phil', 'cap', 'ped', 'e', 'cream', { tin: 'red', es: 'black' }],
    // Tenth Avenue at 18th Street
    ['136 10 Av', 'phil', 'flat', 'simp', 'e', 'stone', { tin: 'black', es: 'black' }],
    // Grand Street
    ['186 Grand', 'red', 'band', 'corb', 'be', 'lime'], ['218 Grand', 'slate', 'round', 'gone', 'be', 'red', { es: 'red' }], ['339 Grand', 'phil', 'flat', 'simp', 'd', 'brown', { tin: 'white', H: 11.6, st: 3, n: 3, sides: [0], side: 'le_slateP', bare: 1 }], ['343 Grand', 'slate'], ['345 Grand', 'iron', 'round', 'ped', '', '', { tin: 'blue', t: 'loft', n: 6 }],
    // Essex, Ludlow
    ['13 Essex', 'rust', 'round', 'deep', 'bpe', 'cream', { tin: 'black', es: 'brown' }], ['17 Essex', 'red', 'jack', 'brac', 'qe', 'white', { tin: 'black', es: 'black' }], ['19 Essex', 'brown', 'flat', 'brac', 'e', 'stone', { tin: 'white', es: 'black' }], ['21 Essex', 'red', 'jack', 'step', 'e', 'brown', { es: 'black' }],
    ['39 Essex', 'orange', 'band', 'deep', 'be', 'sky', { tin: 'sky', es: 'sky' }], ['41 Essex', 'red', 'hood', 'brac', 'e', 'brown', { tin: 'green', es: 'black' }], ['43 Essex', 'barn', 'flat', 'gone', 'e', 'brown', { es: 'black' }], ['45 Essex', 'pink', 'flat', 'brac', 'e', 'cream', { tin: 'cream', es: 'sky' }],
    ['47 Essex', 'deep', 'jack', 'deep', 'qe', 'green', { tin: 'black', es: 'black' }], ['49 Essex', 'barn', 'flat', 'deep', 'pe', 'brown', { tin: 'brown', es: 'black' }], ['56 Ludlow', 'red', 'band', 'sun', 'pbe', 'cream', { tin: 'red' }], ['121 Ludlow', 'tan'],
    // East Broadway by the Manhattan Bridge
    ['67 East Broadway', 'greybrick', 'flat', 'brac', 'e', 'cream', { tin: 'gold', es: 'yellow' }], ['65 East Broadway', 'grey', 'flat', 'brac', 'e', 'stone', { tin: 'grey', es: 'green' }], ['63 East Broadway', 'yellow', 'round', 'corb', '', 'cream'], ['61 East Broadway', 'deep', 'flat', 'brac', 'e', 'brown', { tin: 'brown' }],
    ['68 East Broadway', 'white', 'flat', 'simp', 'e', 'stone', { tin: 'white' }], ['66 East Broadway', 'yellow', 'cap', 'gone', 'e', 'cream', { es: 'red' }], ['92 East Broadway', 'orange', 'cap', 'brac', 'e', 'brown', { tin: 'green' }],
    ['121 East Broadway', 'phil', 'flat', 'gone', 'e', 'stone', { es: 'green' }], ['127 East Broadway', 'phil', 'flat', 'arch', 'e', 'brown', { tin: 'green', es: 'black' }], ['129 East Broadway', 'red', 'band', 'trip', 'pbe', 'cream', { tin: 'green' }],
    // the Bowery and Canal Street
    ['101 Bowery', 'slate', 'seg', 'simp', 'q', 'cream', { tin: 'cream', t: 'pre' }], ['103 Bowery', 'barn', 'cap', 'brac', 'e', 'red', { tin: 'black', es: 'black' }], ['85 Bowery', 'barn', 'round', 'ped', 'be', 'red', { tin: 'brown', es: 'black' }], ['83 Bowery', 'barn', 'flat', 'brac', 'e', 'red', { tin: 'brown', es: 'black' }], ['81 Bowery', 'barn', 'band', 'step', 'e', 'cream', { tin: 'cream', es: 'black' }],
    ['167 Orchard', 'phil', 'none', 'gone', '', 'brown', { n: 7, sides: [1, 0, 2] }], ['121 Ludlow', 'yellow', 'round', 'step', '', 'stone', { t: 'loft', n: 1 }],
    ['48 Eldridge', 'buff', 'round', 'brac', 'be', 'brown', { n: 4, t: 'old', tin: 'red', es: 'green' }], ['46 Eldridge', 'buff', 'round', 'brac', 'be', 'brown', { n: 4, t: 'old', tin: 'red', es: 'green' }], ['44 Eldridge', 'buff', 'round', 'brac', 'be', 'brown', { n: 4, t: 'old', tin: 'red', es: 'green' }],
    ['42 Eldridge', 'buff', 'round', 'brac', 'be', 'brown', { n: 4, t: 'old', tin: 'red', es: 'green' }], ['38 Eldridge', 'rust', 'cap', 'deep', 'e', 'red', { n: 4, t: 'old', tin: 'black', es: 'green' }], ['20 Eldridge', 'white', 'none', 'gone', '', 'lime', {}], ['22 Eldridge', 'phil', 'cap', 'gone', '', 'brown', { n: 4, t: 'pre', tin: 'black' }],
    ['288 Grand', 'cream', 'cap', 'brac', 'e', 'cream', { tin: 'cream', es: 'black' }],
    ['22 Mott', 'red', 'seg', 'step', 'ce', 'white', { es: 'green' }], ['24 Mott', 'brown', 'flat', 'brac', 'qe', 'cream', { tin: 'black', es: 'green' }], ['26 Mott', 'yellow', 'none', 'gone', 'e', 'stone', { es: 'cream' }], ['28 Mott', 'red', 'flat', 'ped', 'e', 'brown', { tin: 'green', es: 'green' }],
    ['30 Mott', 'white', 'cap', 'dent', 'e', 'red', { es: 'red' }], ['32 Mott', 'tan', 'cap', 'brac', 'te', 'brown', { tin: 'black', es: 'green', side: 'le_yellowP' }], ['121 Mott', 'phil', 'jack', 'gone', 'te', 'lime', { es: 'green' }], ['123 Mott', 'red', 'cap', 'brac', 'e', 'gold', { tin: 'green', es: 'green' }],
    ['109 Mott', 'red', 'flat', 'gone', 'e', 'brown', { es: 'cream' }], ['46 Mulberry', '', '', '', null, '', { es: 'cream' }], ['54 Mulberry', 'buff', 'cap', 'gone', 'te', 'cream', { es: 'green' }], ['214 Centre', 'yellow', 'seg', 'gone', '', 'red'],
    ['173 Hester', 'tan', 'round', 'deep', 'be', 'cream', { tin: 'black', es: 'green' }], ['34 Eldridge', 'brown', 'band', 'step', 'b', 'cream', { t: 'loft', n: 4 }], ['203 Canal', 'barn', 'flat', 'brac', 'e', 'red', { tin: 'black' }], ['207 Canal', 'white', 'flat', 'brac', 'e', 'stone', { tin: 'black' }], ['209 Canal', 'white', 'flat', 'brac', '', 'stone', { tin: 'cream' }], ['219 Canal', 'red', 'flat', 'simp', '', 'brown', { tin: 'black' }], ['102 Canal', 'barn'],
    ['9 Delancey', 'barn', 'flat', 'brac', 'ne', 'cream', { tin: 'green', es: 'green' }], ['47 Delancey', 'deep', 'cap', 'deep', 'qe', 'white', { tin: 'cream' }], ['55 Delancey', 'phil', 'cap', 'deep', 'te', 'cream', { tin: 'brown' }], ['61 Delancey', 'red', 'cap', 'brac', 'qe', 'brown', { tin: 'black' }],
    ['59 Orchard', 'rust', 'flat', 'gone', 'e', 'stone', { es: 'black' }], ['106 Ridge', 'orange', 'jack', 'simp', 'bqe', 'cream', { t: 'pre', tin: 'black', es: 'black' }],
    ['80 Delancey', 'yellow', 'cap', 'deep', 'e', 'cream', { tin: 'cream', es: 'cream' }],
  ].forEach(function (q) {
    var o = F[q[0]] || (F[q[0]] = {}), k, X = q[6]; if (q[1]) o.c = q[1]; if (q[2]) o.hd = q[2]; if (q[3]) o.cn = q[3]; if (q[4] != null) o.fx = q[4]; if (q[5]) o.tr = q[5]; for (k in X) o[k] = X[k];
  });

  // On the shopping streets every house has a shop below, but the city's register of businesses left some sixty of them out (an empty month, a landlord's name): they get one of ours, by street and number.
  var CH = ['LUCKY EIGHT MARKET', 'GINSENG & HERBS', 'JADE CORNER', 'DUMPLING WINDOW', 'TEA & SESAME', 'ROAST DUCK HOUSE', 'GOLD & WATCHES', 'FISH ON ICE', 'BUNS BUNS BUNS', 'HAPPY FOOT REFLEXOLOGY', 'NOODLES PULLED HERE', 'PHONE REPAIR', 'BUBBLE TEA STOP', 'RICE COOKERS & WOKS'],
    IT = ['CANNOLI CORNER', 'NONNA ROSETTA', 'CHEESE & SALAMI', 'ESPRESSO UPRIGHT', 'RED SAUCE KITCHEN', 'TRATTORIA PEPE'], LE = ['VINTAGE BY WEIGHT', 'THE LOUD ROOM', 'TACO CELLAR', 'EYEGLASSES', 'RECORDS & TAPES', 'NAIL BAR', 'SNEAKER LAUNDRY', 'LAST CALL TAVERN', 'SOUP DEPARTMENT', 'TATTOO UPSTAIRS', 'LUGGAGE', 'ONE SLICE PIZZA'],
    CO = ['red', 'yellow', 'green', 'white', 'blue', 'cream', 'black', 'teal', 'navy'], AW = ['Red', 'Green', null, 'Yellow', 'Navy', null, 'Wine', null];
  E.fill = function (r) {
    var m = /^(\d+)[^A-Z]* (.+)$/.exec(r[0]), n = m && +m[1], s = m && m[2]; if (!m || r[4] < 6) return;
    var P = s === 'Canal' || s === 'Bayard' || s === 'Pell' || s === 'Mott' && n < 140 || s === 'Mulberry' && n < 100 || s === 'East Broadway' && n < 165 || s === 'Grand' && n > 215 && n < 300 || s === 'Eldridge' && n < 60 || s === 'Division' ? CH : s === 'Mulberry' && n < 200 || s === 'Grand' && n < 216 ? IT :
      s === 'Orchard' || s === 'Essex' && n < 160 || s === 'Delancey' || s === 'Ludlow' && n > 84 || s === 'Grand' && n < 400 || /^(Mott|Mulberry|Elizabeth)$/.test(s) && n > 200 || /^(Stanton|Rivington|Clinton)$/.test(s) ? LE : null; if (!P) return;
    var e = RP.Villages.side(r[3], r[12][0]), l = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), q = Math.max(1, Math.round(l / 7)), o = [], h = n * 7 + Math.round(r[2]), i; for (i = 0; i < q; i++) o.push({ name: P[(h + i * 5) % P.length], c: CO[(h + i * 4) % CO.length], aw: AW[(h + i * 3) % AW.length] }); return o;
  };
})();
