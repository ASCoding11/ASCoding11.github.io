/*
 * Three towers in the list of westtowers.py are made by hand in timessquare-avenues.js (1407 Broadway, the hotels at 790 Seventh and 230 W 55th): out of the list before midwest10.js makes them (js/list.js: between the two).
 */
(function () {
  'use strict';
  (RP.Villages.WTOWERS || []).forEach(function (c, i, l) { if (['1407 Broadway', '1652 Broadway', '230 West 55'].indexOf(c[0]) >= 0) delete l[i]; });   // (a hole, not a shorter list: the others keep their numbers)
})();
