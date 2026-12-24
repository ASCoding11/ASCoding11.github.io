/* WWII: Ironwing: the opening film of each mission (js/cine.js plays them and describes a shot). Each one is the chart of
   the Kalder Sea with the leg ahead, one or two shots of what you are going to meet, and a last shot that ends behind
   your own aircraft. Camera places are [right, up, ahead] in metres from what the shot is about, in its own heading.
   The words are the narrator's, in our own words, and say nothing the story (js/story.js) does not. */
(function () {
  'use strict';
  const chart = (o, cap) => ({ t: 7, fadeIn: 0.7, fadeOut: 0.5, chart: o, cap });
  // the last shot: from beside your aircraft to the game's own camera behind it. It starts abeam (well out to one side,
  // not far ahead), so the move swings round the wingtip and never through the aircraft.
  const hand = (cam, cap, o) => Object.assign({ t: 4.5, at: 'player', cam, look: [0, 1, 1], fov: 40, toPlayer: true, cap, slug: '' }, o || {});
  IW.films = {
    school: { shots: [
      chart({ from: 'south', to: 'sea', kicker: 'The Kalder Sea · three days out', title: 'Flight School', names: { atoll: '', tern: '', reef: 'Kalder Reef', skarn: '', anchorage: '', lane: '' } },
        [[0.7, 'For two years the enemy has held these islands.'], [3.7, 'This spring one carrier goes back in. You are her newest pilot.']]),
      { t: 5.5, at: 'carrier', slug: 'The carrier Resolute · 0740', cam: [160, 8, 300, 105, 14, 215], look: [0, 18, 20], fov: 38, fadeIn: 0.5,
        cap: 'Before anyone shoots back, the deck officer wants to see you fly.' },
      hand([15, 4, 8], 'Launch, shoot, bomb, and come back aboard in one piece.')
    ] },
    dawnstrike: { shots: [
      chart({ from: 'sea', to: 'flot', kicker: 'Day one · first light', title: 'Dawn Strike', names: { atoll: 'The landing beaches', tern: '', skarn: '', anchorage: '', lane: '' }, mark: ['flot', 0.97, 'Enemy flotilla'] },
        [[0.7, 'The marines land on the first atoll at dawn.'], [3.6, 'An enemy flotilla is already steaming to shell the beaches.']]),
      { t: 5.5, at: 'ca', slug: 'Enemy flotilla · seven kilometres north', cam: [240, 12, 460, 170, 18, 340], look: [0, 14, 0], fov: 34, fadeIn: 0.5,
        cap: 'Two destroyers and a cruiser, with fighters overhead.' },
      hand([-15, 4, 8], 'The strike launches in the half-dark to meet it.', { slug: 'Resolute · flight deck' })
    ] },
    atoll: { shots: [
      chart({ from: 'flot', to: 'atoll', kicker: 'Day four', title: 'Hold the Atoll', names: { skarn: '', anchorage: '', lane: '' }, mark: ['tern', 0.6, 'Raids forming'] },
        [[0.7, 'Kestrel Field is three days old, and the only airstrip we hold.'], [3.8, 'The enemy wants it back before it can be used against them.']]),
      { t: 5.5, at: [0, 0, 0], slug: 'Kestrel Field · noon', cam: [-1250, 240, -760, -900, 170, -520], look: [0, 10, 100], fov: 38, fadeIn: 0.5,
        cap: 'Their bombers are already forming up.' },
      hand([16, 3.5, 8], 'Scramble.')
    ] },
    longreach: { shots: [
      chart({ from: 'atoll', to: 'tern', done: ['atoll'], kicker: 'Day six · the Herons', title: 'Long Reach', names: { skarn: '', anchorage: '', lane: '' }, mark: ['tern', 0.97, 'Fuel and bombs'] },
        [[0.7, 'The raids on the field were armed and fuelled from Tern Rock.'], [3.8, 'Four Herons can reach it now, if somebody keeps the fighters off them.']]),
      { t: 5.5, at: 'heron', slug: 'Over Kestrel Field', cam: [-44, 7, 70, -34, 4, 52], look: [0, 0, 0], fov: 34, fadeIn: 0.5,
        cap: 'All the way there, and until they are clear.' },
      hand([-16, 3.5, 8], 'They are circling the field, waiting for you.')
    ] },
    fleetshield: { shots: [
      chart({ from: 'reef', to: 'fleet', foe: true, done: ['atoll', 'tern'], kicker: 'Day nine · they have found her', title: 'Fleet Shield', names: { skarn: '', anchorage: '', lane: '' }, mark: ['fleet', 0.97, 'The Resolute'] },
        [[0.7, 'Their carrier has found ours.'], [3.4, 'She is out of our reach. Her aircraft are not out of hers.']]),
      { t: 5.5, at: 'carrier', slug: 'The Resolute · general quarters', cam: [330, 70, -460, 240, 46, -330], look: [0, 20, 60], fov: 40, fadeIn: 0.5,
        cap: 'Torpedo bombers low, dive bombers high, and every one of them wants the Resolute.' },
      hand([15, 4, 8], 'Launch all fighters.', { t: 4 })
    ] },
    reefraid: { shots: [
      chart({ from: 'fleet', to: 'reef', done: ['atoll', 'tern'], kicker: 'Day ten · sunset', title: 'Fire on Kalder Reef', names: { skarn: '', anchorage: '', lane: '' } },
        [[0.7, 'Kalder Reef is the airfield their raids fly from.'], [3.6, 'Tonight the Resolute is close enough to burn it.']]),
      { t: 5.5, at: [1650, 9, 10850], slug: 'Kalder Reef · enemy airfield', cam: [1150, 190, -1000, 820, 130, -700], look: [0, 20, 0], fov: 36, fadeIn: 0.5,
        cap: 'The fuel, the radar and the guns.' },
      hand([-15, 4, 8], 'The sun will be down soon.')
    ] },
    blackwater: { shots: [
      chart({ from: 'fleet', to: 'lane', via: ['reef'], done: ['atoll', 'tern', 'reef'], kicker: 'Day thirteen · moonrise', title: 'Black Water', names: { skarn: '', anchorage: '' }, mark: ['lane', 0.97, 'Two tankers'] },
        [[0.7, 'A jet drinks three times the fuel of a Kestrel.'], [3.6, 'The enemy has two fleet tankers left, and they move only at night.']]),
      { t: 5.5, at: 'tanker', slug: 'The tanker lane · no lights', cam: [-170, 10, 330, -110, 15, 240], look: [0, 12, 0], fov: 36, fadeIn: 0.5,
        cap: 'Tonight the moon is up.' },
      hand([15, 4, 8], 'Find them by their wakes.')
    ] },
    thunderhead: { shots: [
      chart({ from: 'west', to: 'atoll', done: ['atoll', 'tern', 'reef', 'lane'], kicker: 'Day sixteen · the storm line', title: 'Thunderhead', names: { skarn: '', anchorage: '' } },
        [[0.7, 'We have a jet too. Four Whistlers are coming to Kestrel Field,'], [3.6, 'without guns or fuel to spare, under a line of thunderstorms.']]),
      { t: 5.5, at: 'ferry', slug: 'Ferry flight · under the storm', cam: [32, 6, 58, 24, 3, 42], look: [0, 0, 0], fov: 34, fadeIn: 0.5,
        cap: 'The enemy has heard them coming.' },
      hand([-24, 5, 6], 'Bring them home.', { t: 4 })
    ] },
    narrows: { shots: [
      chart({ from: 'atoll', to: 'skarn', via: ['tern'], done: ['atoll', 'tern', 'reef', 'lane'], kicker: 'Day nineteen · Skarn Island', title: 'The Narrows', mark: ['anchorage', 0.5, 'The Hadrun'] },
        [[0.7, 'The enemy carrier Hadrun hides in the northern anchorage, behind the radar on Skarn.'], [4, 'One fjord cuts the island from the south, too deep for the beams to see into.']]),
      { t: 6, at: [-400, 0, 5200], slug: 'Skarn Island · the south shore', cam: [0, 150, -3200, 0, 100, -1700], look: [-200, 260, 3000], fov: 40, fadeIn: 0.5,
        cap: 'It is called the Narrows.' },
      hand([24, 4, 10], 'You fly the Whistler now. Stay under the rim, and the radar never sees you.')
    ] },
    lastlight: { shots: [
      chart({ from: 'anchorage', to: 'open', via: ['skarn'], foe: true, done: ['atoll', 'tern', 'reef', 'lane', 'skarn'], kicker: 'Day twenty · last light', title: 'Last Light', mark: ['open', 0.97, 'The Hadrun'] },
        [[0.7, 'Skarn is dark. The Hadrun has slipped her moorings and run for open water.'], [4, 'If she is still afloat when the light goes, she is gone for good.']]),
      { t: 5, at: 'hadrun', slug: 'The carrier Hadrun · steaming west', cam: [-260, 18, 430, -180, 26, 310], look: [0, 20, 30], fov: 36, fadeIn: 0.5,
        cap: 'Six Herons are on their way to her.' },
      hand([-24, 5, 10], 'The Whistlers go in first.')
    ] }
  };
})();
