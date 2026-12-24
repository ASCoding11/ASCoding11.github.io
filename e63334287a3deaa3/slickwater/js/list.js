/*
 * The game's scripts, in the order they load. Every page (the game, tests/*.html) loads this one file and says which lines it wants:
 *
 *   <script src="js/list.js" data-with="base light city streets"></script>        data-with="all": the whole game
 *   <script> SCRIPTS.then(function () { ... everything is here ... }); </script>
 *
 * One list for each part (DESIGN.md, 7), one file a line: add yours to your own list, in the order they need. A file may use, while it loads,
 * only what stands above it; anything else it looks up later (in init, step, frame). (.gitattributes joins this file by itself when two chats
 * have added lines: take a look afterwards, `node tests/list-check.js`.)
 */
(function () {
  var LIST = {
    base: `
      core
      sys
      places`,

    light: `
      render
      squeeze
      city/light
      sky
      scans
      weather
      clock
      city/shopfront
      city/walls
      city/hidden
      city/facade
      city/ground
      city/grass
      night`,

    city: `
      world
      city/city
      city/roads
      city/collide
      city/water
      city/far`,

    streets: `
      city/pool
      city/shapes
      city/trees
      city/notrees
      city/furniture
      city/subway
      city/records
      city/paint
      city/props
      city/dining
      city/fronts
      city/park
      city/medians
      city/streets
      city/shops
      city/parks
      city/parks/things
      city/parks/bronze
      city/parks/play
      city/parks/bryant
      city/parks/union
      city/parks/madison
      city/parks/washington
      city/parks/corners
      city/parks/downtown
      city/parks/village
      city/parks/pocket
      city/parks/little
      city/parks/highline
      city/parks/railyard
      city/parks/spur
      city/parks/central
      city/parks/zoo
      city/parks/reservoir
      city/parks/memorial
      city/parks/through
      city/parks/piers
      city/parks/eastriver
      city/parks/eastwalk
      city/parks/hills
      city/parks/upper`,

    landmarks: `
      city/landmarks
      city/landmarks/parts
      city/landmarks/towers
      city/landmarks/midtown
      city/landmarks/downtown
      city/landmarks/cityhall
      city/landmarks/uptown
      city/bridges
      city/landmarks/midwest
      city/landmarks/midwest2
      city/landmarks/midwest3
      city/landmarks/midwest4
      city/landmarks/midwest5
      city/landmarks/midwest6
      city/landmarks/plaza
      city/landmarks/roofs
      city/screens-map
      city/landmarks/timessquare
      city/screens
      city/landmarks/mideast-data
      es/timessquare
      city/landmarks/mideast
      city/landmarks/mideast-42
      city/landmarks/mideast-5th
      city/landmarks/mideast-lex
      city/landmarks/chelsea
      city/landmarks/chelsea-union
      city/landmarks/chelsea-herald
      city/landmarks/chelsea-mile
      city/landmarks/chelsea-west
      city/landmarks/chelsea-east
      city/landmarks/chelsea-more
      city/landmarks/villagekit
      city/landmarks/villagehouse
      city/landmarks/villageparts
      city/landmarks/villagedata
      city/landmarks/villageironfloors
      city/landmarks/villageironstoreys
      city/landmarks/villageshapes
      city/landmarks/villagesteps
      city/landmarks/villagerows
      city/landmarks/villagesknown
      city/landmarks/villageplain
      city/landmarks/villageplainwest
      city/landmarks/mideast-rows
      city/landmarks/midwest-rows
      city/landmarks/villages
      city/landmarks/villageswest
      city/landmarks/villageseast
      city/landmarks/chelsearows
      city/landmarks/chelsea-houses
      city/landmarks/chelsealofts
      city/landmarks/chelsearest
      city/landmarks/villageblocksdata
      city/landmarks/villagecolours
      city/landmarks/midwest-blocks
      city/landmarks/midwest7
      city/landmarks/chelsea-lofts
      city/landmarks/midwest-cakes
      city/landmarks/midwest8
      city/landmarks/midwest9
      city/landmarks/midwest-towers
      city/landmarks/midwest10
      city/landmarks/midwest-public
      city/landmarks/midwest11
      city/landmarks/midwest12
      city/landmarks/sohofronts
      city/landmarks/chelsea-soho
      city/landmarks/chelsea-soho2
      city/landmarks/chelsea-left
      city/landmarks/chelsea-fifth
      city/landmarks/chelsea-gramercy
      city/landmarks/chelsea-big
      city/landmarks/chelsea-sky
      city/landmarks/chelsea-sixth
      city/landmarks/villageblocks
      city/landmarks/chelsea-street
      city/landmarks/chelsea-corners
      city/landmarks/villagesown
      city/landmarks/villagesleftdata
      city/landmarks/villagesleft
      city/landmarks/chelsea-own
      city/landmarks/chelsea-tall
      city/landmarks/chelsea-found
      city/landmarks/chelsea-churches
      city/landmarks/chelsea-schools
      city/landmarks/chelsearoofs
      city/landmarks/chelsea-roofs
      city/landmarks/villagesmarks
      city/landmarks/villagesabc
      city/landmarks/villagesgarden
      city/landmarks/villagesmore
      city/landmarks/fidi
      city/landmarks/civic
      city/landmarks/downtownrows
      city/landmarks/sohorows
      city/landmarks/downtownlofts
      city/landmarks/downtownmarks
      city/landmarks/downtownmore
      city/landmarks/downtowntowers
      city/landmarks/timessquare-avenues
      city/landmarks/sixthavenue
      city/landmarks/fultonstreet
      city/landmarks/downtownplaces
      city/landmarks/downtownbway
      city/landmarks/downtowncourts
      city/landmarks/bridgefoot
      city/beyond
      es/landmarks
      city/landmarks/mideast-quiet
      city/landmarks/mideast-towersdata
      city/landmarks/mideast-towers
      city/landmarks/mideast-small
      city/landmarks/stations
      city/landmarks/mideast-reg
      city/landmarks/mideast-tudor
      city/landmarks/mideast-first
      city/landmarks/mideast-lex2
      city/landmarks/lowereastdata
      city/landmarks/lowereast
      city/landmarks/lowereastown
      city/landmarks/lowereastchurch
      city/landmarks/eastsidedata
      city/landmarks/eastsidebays
      city/landmarks/eastside
      city/landmarks/eastsidetowers
      city/landmarks/eastside-own
      city/landmarks/mideast-corners
      city/landmarks/walls`,

    sound: `
      unpack
      audio
      citysound
      placesound
      passers
      motor
      music
      radio
      es/sound`,

    people: `
      anim
      through
      chars
      faces
      ragdoll
      wear
      motion
      board
      crowd
      idlers
      dogs
      saddle`,

    cars: `
      cars
      vehicles
      parked
      boats
      helis
      tops
      garage
      cans
      transit
      stops
      couriers
      lines
      es/cars`,

    action: `
      gunmodels
      weapons
      items
      fx
      scars
      combat
      shore
      inside
      escape
      player
      camera
      ai
      switch
      es/action`,

    life: `
      traffic
      peds
      spots
      outings
      police
      events
      es/life`,

    rooms: `
      rooms
      rooms/rob
      rooms/lift
      rooms/garage
      rooms/diner
      rooms/deli
      rooms/jewel
      rooms/bank
      rooms/auction
      rooms/precinct
      rooms/loan
      rooms/records
      rooms/law
      rooms/tailor
      rooms/bodyshop
      rooms/hardware
      rooms/station
      rooms/arch
      rooms/tower
      rooms/quiet
      rooms/home
      rooms/high
      rooms/corners
      rooms/corner
      rooms/gallery
      rooms/seaport
      rooms/office
      rooms/penthouse
      rooms/pier
      rooms/nine
      rooms/stacks
      es/rooms`,

    yards: `
      sets/kit
      sets/models
      sets/outdoor
      sets/plaza
      sets
      sets/pound
      sets/carwash
      sets/bastion
      sets/auction
      sets/roofs
      sets/bridges
      sets/tunnels
      sets/ships
      sets/marina
      sets/landings
      sets/westpads
      sets/sights
      sets/terminal
      sets/slips
      sets/eastwalls
      sets/forecourt
      sets/under
      sets/wedding
      city/yards
      city/rooftops
      city/boards
      city/riverside
      city/edges
      city/play
      es/yards`,

    story: `
      talk
      story/lines/any
      story/lines/cards
      story/lines/borrowed-time
      story/lines/lunch-rush
      story/lines/wedding-cake
      story/lines/slow-tail
      story/lines/golden-gull
      story/lines/shopping-list
      story/lines/keep-it-running
      story/lines/evidence
      story/lines/forty-seven
      story/lines/dust-to-dust
      story/lines/last-stop
      story/lines/safe-deposit
      story/lines/three-stories
      story/lines/closing-time
      story/lines/the-viewing
      story/lines/the-quiet-room
      story/lines/calls
      story/lines/boxes
      story/lines/errands
      story/lines/orders
      story/lines/races
      story/lines/sights
      story/lines/road
      story/lines/bounties
      story/lines/favours
      story/lines/strangers
      story/kit
      story/points
      story/tower
      story/tram
      story/tank
      story/cards
      story/cctv
      story/m01
      story/m02
      story/m03
      story/m04
      story/m05
      story/m06
      story/m07
      story/m08
      story/m09
      story/m10
      story/m11
      story/m12
      story/m13
      story/m14
      story/m15
      story/m16
      story/after
      story/boxes
      story/errands
      story/orders
      story/races
      story/sights
      story/bounties
      story/favours
      story/strangers
      story/street
      story/recap
      es/story`,

    screens: `
      prefs
      icons
      input
      gps
      atlas
      map
      hud
      phone
      menu
      locker
      mycars
      photo
      roofads
      credits
      here
      hints
      es/screens`,

    main: `
      tex
      stand
      missions
      main`
  };
  var me = document.currentScript, want = (me && me.getAttribute('data-with') || 'all').split(' '), base = me ? me.src.replace(/[^\/]*$/, '') : 'js/', files = [];
  for (var k in LIST) if ((want[0] === 'all' || want.indexOf(k) >= 0) && LIST[k]) files = files.concat(LIST[k].trim().split(/\s+/));
  window.SCRIPTS = new Promise(function (ok, no) {
    if (!files.length) ok();
    files.forEach(function (f, i) {
      var s = document.createElement('script'); s.src = base + f + '.js'; s.async = false;   // (async = false: fetched side by side, run in order)
      s.onerror = function () { no(new Error('js/' + f + '.js did not load')); }; if (i === files.length - 1) s.onload = function () { ok(); };
      document.head.appendChild(s);
    });
  });
})();
