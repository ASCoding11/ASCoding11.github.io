/* WWII: Ironwing story: the words between the missions, in one place (as js/story.js is in WWII: Frontline). The Story screen
   shows the prologue, then each finished mission's `before` and `after`, then the `before` of the one you are on.
   The results screen shows `after`. All of it is invented: no real nation, place, ship or person. */
(function () {
  'use strict';
  IW.story = {
    prologue: {
      title: 'The Kalder Sea',
      text: [
        'For two years the enemy\'s fleet has held the islands of the Kalder Sea, and nothing of ours has sailed there without being bombed. This spring the carrier Resolute goes back in, with one air group and nobody coming behind her.',
        'You are the newest pilot in her fighter squadron. Your aircraft is the Kestrel. Your flight leader is Hale. The squadron\'s board has four names on it for your flight, and yours is chalked in last.'
      ]
    },
    chapters: {
      school: {
        before: 'The islands are still three days\' sailing away. Before anyone shoots back, the deck officer wants to see the new pilot launch, shoot, bomb and come back aboard.',
        after: 'You came back aboard in one piece, which is all the deck officer asked for. Hale moved your name up the board: Kestrel Four.'
      },
      dawnstrike: {
        before: 'The marines land on the first atoll at dawn. An enemy flotilla is already steaming to shell the beaches: two destroyers and a cruiser. The Resolute\'s strike launches in the dark to meet it.',
        after: 'The flotilla never reached the beaches. By noon the marines held the atoll, and by dusk they were rolling a runway flat with captured trucks. They named it Kestrel Field, after the aircraft overhead.'
      },
      atoll: {
        before: 'Kestrel Field is three days old and the only airstrip we hold in the Kalder Sea. The enemy wants it back before it can be used against them, and their bombers are already forming up.',
        after: 'Three raids, and the field still stands. That night the first Herons flew in: bombers of our own, within reach of everything the enemy has.'
      },
      longreach: {
        before: 'The raids on the field were armed and fuelled from Tern Rock. Four Herons can reach it now, if somebody keeps the fighters off them all the way there, and until they are clear of the island.',
        after: 'Tern Rock burned for two days, and the enemy\'s forward fields are living on what they already hold. They cannot afford to leave the Resolute afloat now. And they know where she is.'
      },
      fleetshield: {
        before: 'Their carrier has found ours. She is out of our reach, but her aircraft are not out of hers: torpedo bombers low, dive bombers high, and every one of them wants the Resolute.',
        after: 'The Resolute is scarred, wet and still making way, and the enemy\'s air group has spent itself against her guns and yours. For the first time the sea between us and Kalder Reef is open.'
      },
      reefraid: {
        before: 'Kalder Reef is the airfield their raids fly from. Tonight the Resolute is close enough to burn it: the fuel, the radar and the guns.',
        after: 'Kalder Reef is finished as an airfield. But on the way home something went through the flight like a thrown knife: aircraft with no propellers, faster than anything we have. The intelligence officers already have a name for them. Wraith.'
      },
      blackwater: {
        before: 'A jet drinks three times the fuel of a Kestrel. The enemy has two fleet tankers left to carry it, and they move only at night, without lights. Tonight the moon is up.',
        after: 'Both tankers are burning on the water. Whatever jets the enemy has left will fly on what is already in their tanks. And an answer of our own is on its way to Kestrel Field.'
      },
      thunderhead: {
        before: 'We have a jet too. Four Whistlers are coming to Kestrel Field straight off the supply ships, without guns or fuel to spare, under a line of thunderstorms. The enemy has heard them coming.',
        after: 'The Whistlers are in the hangars at Kestrel Field with the armourers all over them. One has your name chalked under the canopy rail. Hale says the paint can wait.'
      },
      narrows: {
        before: 'The enemy carrier Hadrun hides in the northern anchorage, behind the radar on Skarn Island. Nothing can strike her while it watches. One fjord cuts Skarn from the south, too deep for the beams to see into. It is called the Narrows.',
        after: 'Skarn is dark. For one evening the Hadrun cannot see what is coming, and she knows it: she has slipped her moorings and run for open water. Every aircraft we have is being fuelled.'
      },
      lastlight: {
        before: 'The Hadrun is in the open, steaming west into the sunset. Six Herons are on their way to her, and the Whistlers go in first. If she is still afloat when the light goes, she is gone for good.',
        after: 'The Hadrun went down with the sun. You came aboard the Resolute by her deck lights, the last aircraft home. The Kalder Sea is open. The squadron\'s board has a new line at the top, in fresh chalk: your name, and nothing after it.',
        // straight after the mission it says how Hale came home: he may have been shot down in it
        hale: 'The Hadrun went down with the sun. You came aboard the Resolute by her deck lights, the last aircraft home, and Hale was waiting at the wingtip. The Kalder Sea is open. The squadron\'s board has a new line at the top, in fresh chalk: your name, and nothing after it.',
        wet: 'The Hadrun went down with the sun. You came aboard the Resolute by her deck lights, the last aircraft home. A destroyer had already pulled Hale out of the sea, and he was waiting at the wingtip, wet through. The Kalder Sea is open. The squadron\'s board has a new line at the top, in fresh chalk: your name, and nothing after it.'
      }
    }
  };
  // what the results screen shows for the mission just flown
  IW.story.told = () => { const M = IW.mission, ch = IW.story.chapters[M.def.id]; return ch && (ch[M.flags.haleDown ? 'wet' : 'hale'] || ch.after); };
})();
