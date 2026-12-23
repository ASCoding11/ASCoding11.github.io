/*
 * The time of day (RP.Clock): a day of 48 minutes, two for each hour. RP.Sky.update (sky.js) turns it into light.
 *
 *   RP.Clock.h        the hour, 0 to 24 (15.5 is half past three) · RP.Clock.day  1, 2, 3 …
 *   RP.Clock.set(h)   jump to an hour · RP.Clock.rate  game hours for each second (0: the clock stands still; a mission may hold it)
 *   RP.night          0 by day to 1 when only the lamps light the street · event 'hour' with the hour when it strikes
 */
(function () {
  'use strict';
  var K = RP.Clock = { h: 15.5, day: 1, rate: 1 / 120 };
  K.set = function (h) { K.h = ((h % 24) + 24) % 24; RP.Sky.jump(); };
  RP.sys.add('light', {
    order: 5,
    // (the lettering of the shops and the rooms behind the windows are a quarter of it all: they come after the title)
    load: function () { RP.sys.later('signs', RP.Facade.load, 1); RP.sys.later('rooms', RP.Scans.loadRooms, 2); return Promise.all([RP.Scans.load(), RP.Sky.load(), RP.Ground.load(), RP.Shopfront.data()]); },
    init: function () { RP.Facade.init(); RP.Ground.init(); RP.Night.init(); RP.Sky.update(0); },
    step: function (dt) { var was = Math.floor(K.h); K.h += dt * K.rate; if (K.h >= 24) { K.h -= 24; K.day++; } if (Math.floor(K.h) !== was) RP.emit('hour', Math.floor(K.h)); },
    frame: function (dt) { RP.windU.value += dt; RP.wetU.value = RP.Weather.wet; RP.Ground.time.value = RP.windU.value; RP.Ground.gutters(RP.CityLight.now); RP.CityLight.first(); RP.CityLight.shine(dt); RP.Sky.update(dt); }
  });
})();
