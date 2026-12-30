/*
 * Lofts of the made list chelsealofts.js that look otherwise on the photograph of their address (tools/photos/byaddress.py, credits/eastside.md): [wall, kind]. Must load after chelsealofts.js and chelsearest.js and before chelsea-lofts.js.
 */
(function () {
  'use strict';
  var P = {
    '889-891 Broadway': ['red'], '119-121 Fifth Avenue': ['marble'], '129-131 Fifth Avenue': ['buff'], '915-919 Broadway': ['tan'], '11 East 20th': ['red'], '890-892 Broadway': ['brown'], '103 Fifth Avenue': ['lime'], '105-107 Fifth Avenue': ['lime'], '7-11 East 15th': ['deep'], '11 East 17th': ['deep', 'round'], '16 East 18th': ['tan'],
    '18 East 16th': ['marble', 'round'], '872 Broadway': ['marble', 'round'], '860 Broadway': ['tan', 'beaux'], '223-225 East 17th': ['marble', 'beaux'], '867-869 Broadway': ['red', 'beaux'], '4-8 East 28th': ['grey'], '21 East 26th': ['red']
  }, seen = {};
  RP.Villages.CHLOFTS.forEach(function (G) { G.forEach(function (r) { var p = P[r[0]]; if (!p) return; seen[r[0]] = 1; r[5] = p[0]; if (p[1]) r[6] = p[1]; }); });
  Object.keys(P).forEach(function (n) { if (!seen[n]) console.warn('eastsidepatch: no loft ' + n); });
})();
