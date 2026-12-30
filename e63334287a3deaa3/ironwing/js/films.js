/* WWII: Ironwing: the opening film of each mission (js/cine.js plays them and describes a shot). Each one is the chart of
   the Kalder Sea with the leg ahead, one or two shots of what you are going to meet, and a last shot that ends behind
   your own aircraft. Camera places are [right, up, ahead] in metres from what the shot is about, in its own heading.
   The words are the narrator's, in our own words, and say nothing the story (js/story.js) does not. One line a shot, and
   about 14 seconds in all (owner's wish, December 2026: less story). Whoever skips a film gets one slide with the chart's
   heading, its line and the line of one more shot: the second, or the one `say` names. */
(function () {
  'use strict';
  const chart = (o, cap) => ({ t: 5.4, fadeIn: 0.5, fadeOut: 0.4, chart: o, cap });
  // the last shot: from beside your aircraft to the game's own camera behind it. It starts abeam (well out to one side,
  // not far ahead), so the move swings round the wingtip and never through the aircraft.
  const hand = (cam, cap, o) => Object.assign({ t: 4, at: 'player', cam, look: [0, 1, 1], fov: 40, toPlayer: true, cap, slug: '' }, o || {});
  IW.films = {
    school: { say: 2, shots: [
      chart({ from: 'south', to: 'sea', kicker: 'The Kalder Sea · three days out', title: 'Flight School', names: { atoll: '', tern: '', reef: 'Kalder Reef', skarn: '', anchorage: '', lane: '' } },
        'One carrier goes back into the Kalder Sea. You are her newest pilot.'),
      { t: 4.4, at: 'carrier', slug: 'The carrier Resolute · 0740', cam: [160, 8, 300, 105, 14, 215], look: [0, 18, 20], fov: 38, fadeIn: 0.5,
        cap: 'Before anyone shoots back, the deck officer wants to see you fly.' },
      hand([15, 4, 8], 'Launch, shoot, bomb, and come back aboard in one piece.')
    ] },
    dawnstrike: { shots: [
      chart({ from: 'sea', to: 'flot', kicker: 'Day one · first light', title: 'Dawn Strike', names: { atoll: 'The landing beaches', tern: '', skarn: '', anchorage: '', lane: '' }, mark: ['flot', 0.97, 'Enemy flotilla'] },
        'The marines land at dawn. An enemy flotilla is coming to shell the beaches.'),
      { t: 4.4, at: 'ca', slug: 'Enemy flotilla · seven kilometres north', cam: [240, 12, 460, 170, 18, 340], look: [0, 14, 0], fov: 34, fadeIn: 0.5,
        cap: 'Two destroyers and a cruiser, with fighters overhead.' },
      hand([-15, 4, 8], 'The strike launches in the half-dark to meet it.', { slug: 'Resolute · flight deck' })
    ] },
    atoll: { shots: [
      chart({ from: 'flot', to: 'atoll', kicker: 'Day four', title: 'Hold the Atoll', names: { skarn: '', anchorage: '', lane: '' }, mark: ['tern', 0.6, 'Raids forming'] },
        'Kestrel Field is the only airstrip we hold. The enemy wants it back.'),
      { t: 4.4, at: [0, 0, 0], slug: 'Kestrel Field · noon', cam: [-1250, 240, -760, -900, 170, -520], look: [0, 10, 100], fov: 38, fadeIn: 0.5,
        cap: 'Their bombers are already forming up.' },
      hand([16, 3.5, 8], 'Scramble.')
    ] },
    longreach: { shots: [
      chart({ from: 'atoll', to: 'tern', done: ['atoll'], kicker: 'Day six · the Herons', title: 'Long Reach', names: { skarn: '', anchorage: '', lane: '' }, mark: ['tern', 0.97, 'Fuel and bombs'] },
        'Their raids are fuelled from Tern Rock. Four Herons can reach it now.'),
      { t: 4.4, at: 'heron', slug: 'Over Kestrel Field', cam: [-44, 7, 70, -34, 4, 52], look: [0, 0, 0], fov: 34, fadeIn: 0.5,
        cap: 'Keep the fighters off them, all the way there and until they are clear.' },
      hand([-16, 3.5, 8], 'They are circling the field, waiting for you.')
    ] },
    fleetshield: { shots: [
      chart({ from: 'reef', to: 'fleet', foe: true, done: ['atoll', 'tern'], kicker: 'Day nine · they have found her', title: 'Fleet Shield', names: { skarn: '', anchorage: '', lane: '' }, mark: ['fleet', 0.97, 'The Resolute'] },
        'Their carrier has found ours. Her aircraft are on their way.'),
      { t: 5, at: 'carrier', slug: 'The Resolute · general quarters', cam: [330, 70, -460, 240, 46, -330], look: [0, 20, 60], fov: 40, fadeIn: 0.5,
        cap: 'Torpedo bombers low, dive bombers high, and every one of them wants the Resolute.' },
      hand([15, 4, 8], 'Launch all fighters.')
    ] },
    reefraid: { shots: [
      chart({ from: 'fleet', to: 'reef', done: ['atoll', 'tern'], kicker: 'Day ten · sunset', title: 'Fire on Kalder Reef', names: { skarn: '', anchorage: '', lane: '' } },
        'Their raids fly from Kalder Reef. Tonight we are close enough to burn it.'),
      { t: 4.4, at: [1650, 9, 10850], slug: 'Kalder Reef · enemy airfield', cam: [1150, 190, -1000, 820, 130, -700], look: [0, 20, 0], fov: 36, fadeIn: 0.5,
        cap: 'The fuel, the radar and the guns.' },
      hand([-15, 4, 8], 'The sun will be down soon.')
    ] },
    blackwater: { say: 2, shots: [
      chart({ from: 'fleet', to: 'lane', via: ['reef'], done: ['atoll', 'tern', 'reef'], kicker: 'Day thirteen · moonrise', title: 'Black Water', names: { skarn: '', anchorage: '' }, mark: ['lane', 0.97, 'Two tankers'] },
        'The enemy has two tankers left to fuel their jets. They move only at night.'),
      { t: 4.4, at: 'tanker', slug: 'The tanker lane · no lights', cam: [-170, 10, 330, -110, 15, 240], look: [0, 12, 0], fov: 36, fadeIn: 0.5,
        cap: 'Tonight the moon is up.' },
      hand([15, 4, 8], 'Find them by their wakes.')
    ] },
    thunderhead: { shots: [
      chart({ from: 'west', to: 'atoll', done: ['atoll', 'tern', 'reef', 'lane'], kicker: 'Day sixteen · the storm line', title: 'Thunderhead', names: { skarn: '', anchorage: '' } },
        'Four jets of our own are coming to Kestrel Field, with no guns and little fuel.'),
      { t: 4.4, at: 'ferry', slug: 'Ferry flight · under the storm', cam: [32, 6, 58, 24, 3, 42], look: [0, 0, 0], fov: 34, fadeIn: 0.5,
        cap: 'The enemy has heard them coming.' },
      hand([-24, 5, 6], 'Bring them home.')
    ] },
    narrows: { say: 2, shots: [
      chart({ from: 'atoll', to: 'skarn', via: ['tern'], done: ['atoll', 'tern', 'reef', 'lane'], kicker: 'Day nineteen · Skarn Island', title: 'The Narrows', mark: ['anchorage', 0.5, 'The Hadrun'] },
        'Their carrier hides behind the radar on Skarn. One fjord cuts in from the south.'),
      { t: 4.4, at: [-400, 0, 5200], slug: 'Skarn Island · the south shore', cam: [0, 150, -3200, 0, 100, -1700], look: [-200, 260, 3000], fov: 40, fadeIn: 0.5,
        cap: 'It is called the Narrows.' },
      hand([24, 4, 10], 'You fly the Whistler now. Stay under the rim, and the radar never sees you.', { t: 4.8 })
    ] },
    lastlight: { shots: [
      chart({ from: 'anchorage', to: 'open', via: ['skarn'], foe: true, done: ['atoll', 'tern', 'reef', 'lane', 'skarn'], kicker: 'Day twenty · last light', title: 'Last Light', mark: ['open', 0.97, 'The Hadrun'] },
        'The Hadrun is running for open water. Sink her before the light goes.'),
      { t: 4.4, at: 'hadrun', slug: 'The carrier Hadrun · steaming west', cam: [-260, 18, 430, -180, 26, 310], look: [0, 20, 30], fov: 36, fadeIn: 0.5,
        cap: 'Six Herons are on their way to her.' },
      hand([-24, 5, 10], 'The Whistlers go in first.')
    ] }
  };
})();
