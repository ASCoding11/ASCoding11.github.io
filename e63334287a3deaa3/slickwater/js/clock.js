/*
 * The time of day and the weather (RP.Clock, RP.Weather), as everyone else reads them. A placeholder until the Light part has built
 * the running day: one fine afternoon.
 *
 *   RP.Clock.h        the hour, 0 to 24 (15.5 is half past three) · RP.Clock.day  1, 2, 3 …
 *   RP.Clock.set(h)   jump to an hour · RP.Clock.rate  game hours for each second (0: the clock stands still)
 *   RP.night          0 by day to 1 at night · RP.Weather.name, .wet (0 dry to 1 soaked), .rain (0 to 1), .set(name, seconds)
 */
(function () {
  'use strict';
  var K = RP.Clock = { h: 15.5, day: 1, rate: 0 }, W = RP.Weather = { name: 'clear', wet: 0, rain: 0 };
  K.set = function (h) { K.h = ((h % 24) + 24) % 24; };
  W.set = function (name) { if (W.name !== name) { W.name = name; RP.emit('weather', name); } };
  RP.sys.add('light', {
    order: 5,
    load: function () { return Promise.all([RP.Scans.load(), RP.Facade.load(), RP.Sky.load()]); },
    init: function () { RP.Facade.init(); RP.Ground.init(); RP.R.setAtmos('afternoon'); },
    step: function (dt) { var was = Math.floor(K.h); K.h += dt * K.rate; if (K.h >= 24) { K.h -= 24; K.day++; } if (Math.floor(K.h) !== was) RP.emit('hour', Math.floor(K.h)); },
    frame: function (dt) { RP.windU.value += dt; RP.wetU.value = W.wet; RP.Ground.time.value = RP.windU.value; }
  });
})();
