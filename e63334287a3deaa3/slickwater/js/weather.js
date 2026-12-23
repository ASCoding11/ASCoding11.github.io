(function () { 'use strict';
  var W = RP.Weather = { name: 'clear', wet: 0, rain: 0 };
  W.set = function (name) { if (W.name !== name) { W.name = name; RP.emit('weather', name); } };
})();
