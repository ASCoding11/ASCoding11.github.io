/*
 * The Streets part put together (one system, 'streets'): loads the pictures, grows every model a little at a time behind the
 * loading screen, and keeps what is drawn up to date. See pool.js (drawing), trees.js, props.js, subway.js, fronts.js, park.js.
 */
(function () {
  'use strict';
  var P = RP.Pool, tick = function () { return new Promise(function (ok) { setTimeout(ok, 0); }); };
  RP.sys.add('streets', {
    order: 12,
    load: function () {
      return Promise.all([P.load(), RP.Subway.load(), RP.Records.load(), RP.Paint.load(), RP.Props.load(), RP.BusStops.load(), RP.Posts.load(), RP.Dining.load(), RP.Fronts.load()]).then(function (q) {
        var grown = q[0];
        var jobs = RP.Flora.jobs(grown); [RP.Props, RP.Fronts, RP.Shops, RP.Park, RP.Medians].forEach(function (q) { if (q && q.jobs) jobs = jobs.concat(q.jobs()); });
        var i = 0, t0 = performance.now(); return (function next() { var t = performance.now(); while (i < jobs.length && performance.now() - t < 12) jobs[i++](); if (i < jobs.length) return tick().then(next); P.buildMs = performance.now() - t0; })();
      });
    },
    init: function () { RP.Highway.ready(); RP.Paint.init(); RP.City.on('tile', RP.Paint.tile); RP.City.on('tile', RP.Dining.tile); RP.City.on('tile', RP.Paint.free); P.finish(); P.farInit(RP.Flora.treeNames); [RP.Flora, RP.Props, RP.Fronts, RP.Shops, RP.Park].forEach(function (q) { if (q && q.init) q.init(); }); },
    step: function (dt) { if (RP.Props && RP.Props.step) RP.Props.step(dt); },
    frame: function (dt, sdt) { var B = RP.sys.bit; RP.Medians.step(dt); if (RP.Fronts && RP.Fronts.frame) B('fronts', RP.Fronts.frame); if (RP.Shops && RP.Shops.frame) B('shops', RP.Shops.frame); if (RP.Park && RP.Park.frame) RP.Park.frame(dt); if (RP.Props && RP.Props.frame) RP.Props.frame(dt, sdt); P.frame(RP.R.camera); P.farFrame(); }
  });
})();
