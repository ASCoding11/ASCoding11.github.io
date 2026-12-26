/*
 * What a skipped scene comes down to (TW.RECAPS): id -> [title, line, line]. One press of {jump} in a scene puts these on a slide
 * (js/scene.js), so whoever skips still knows what is going on and what to do next. The ids are the ones in K.scene(true, 'c1a').
 * Two lines, short enough to read in a few seconds, and nothing that has not happened yet. The Spanish is in js/es.js.
 */
(function () {
  'use strict';
  window.TW = window.TW || {};
  TW.RECAPS = {
    c1a: ['The last feast', 'Eleven of the guests are giants. They swam here, and they know your father is dead.', 'They want the hall. Throw them out.'],
    c1b: ['The slipway', 'More giants are wading in, all roped to one iron chain.', 'Iron, in salt water. Lightning will run from one to the next.'],
    c1c: ['The clay giant', 'They have built a giant out of river clay, and it is still wet.', 'Its shield covers its chest. Nothing covers its shins.'],
    c1d: ['It gives up', 'The clay giant sits down with its hands up. It is crying.', 'Break it, or walk on. That is up to you.'],
    c1e: ['One left', 'One giant is left. He has thrown his axe away and is running home.', 'Modi asks you to let him go. You want to throw.'],
    c1f: ['You missed', 'The hammer went past him and over the edge of the sea.', 'Far out there it hit something. It has not come back.'],
    c1g: ['The wave', 'Those are not stars out there. That is the sea, standing up and coming this way.', 'It takes you and Modi with it.'],

    c2a: ['Low tide', 'The sea leaves you in Selvik, a fishing village. No hammer, no thunder, no Modi.', 'Ragna has fed you for three days. Now she has a boat to carry.'],
    c2b: ['Your brother', 'You had Modi by the hand when the wave came. Then you did not.', '“Then you have someone to look for,” says Ragna. “Row.”'],
    c2c: ['Fog', 'Supper is over before it starts. Ragna wants everyone indoors.', 'Something is coming in with the fog.'],
    c2d: ['Iron gloves', 'The drowned will be back tomorrow, and bigger. You need iron gloves to hold them.', 'The smith has no iron, but the village has. Go and ask.'],
    c2e: ['A ship’s nail', 'It is from her son’s ship, and Ragna wants you to have it.', '“You are not taking it. You are holding it for us.”'],
    c2f: ['A pair', 'The gloves are done, and they are ugly. The left one fits Modi exactly.', 'You had never looked at his hands.'],
    c2g: ['The ghost ship', 'There is a ship in the bay with nobody living on it.', 'It is throwing its anchor at the village.'],
    c2h: ['A message', 'King Thrym has your hammer. He will swap it for a goddess to marry.', 'You have no goddess. Modi has a tablecloth, and he is looking at you.'],

    c3a: ['The wrong bride', 'You are the bride. Modi does the talking.', 'Get into Thrym’s hall, and get the hammer back.'],
    c3b: ['The gate', 'The guards have never seen a bride this tall.', 'Modi talks you past them.'],
    c3c: ['The wedding feast', 'Thrym is delighted with you. His sister Busla asks where her presents are.', 'You are starving. Eat when he is not looking.'],
    c3d: ['Under the veil', 'Thrym saw lightning in your eyes. Modi told him it was love.', 'Busla wants your brooch. Modi gets you out of there, “to wash your hands”.'],
    c3e: ['Father’s belt', 'It is in Busla’s treasure room.', 'Go through the kitchen and past the kennels, and go quietly.'],
    c3f: ['Busla', 'You have the belt. It is on, under the dress.', 'Busla heard you. Do not let her see you.'],
    c3g: ['The hammer', 'Thrym found it in his field, thrown away. He says he is like that hammer.', 'They are bringing it to your lap. Wait for Modi’s word.'],
    c3h: ['It was a good feast', 'Thrym is not angry any more. He asks you not to throw the hammer away again.', 'Something is out there. It took nine days to go past his field.'],

    c4a: ['Wheels', 'You leave in Father’s chariot. His two goats pull it, and they remember you.', 'Modi holds on. You steer.'],
    c4b: ['The eagle', 'It is a giant in an eagle’s shape. When he beats his wings, that is the wind.', 'He wants you out of his way.'],
    c4c: ['The last of his wind', 'He was not hunting you. He was running: the end of the sky moved under him.', 'He gives you the wind he has left, to get home.'],
    c4d: ['The Serpent', 'It goes all the way round the world, and your throw woke it up.', 'You turn round. The hammer is gone, and so is Modi.'],
    c4e: ['On the ice', 'Modi is going to sink the hammer where nobody can throw it again.', 'You want it back. He says no.'],
    c4f: ['Two gloves', 'You tell him he was right that night, and you give him the hammer.', 'There are two gloves. From now on you both throw.'],

    c5a: ['Nine steps', 'The Serpent has come to Selvik, and the village is running up the hill.', 'Run along its back and pin the loose scales. That will slow it down.'],
    c5b: ['The far rock', 'Modi is out on the far rock.', 'Throw him the hammer, through whatever is in between.'],
    c5c: ['It has Modi', 'The Serpent has wrapped itself round the rock, and round him.', 'He throws you the hammer. Make it let go.'],
    c5d: ['Going fishing', 'It has gone deep, and it will not come up for shouting.', 'Father once caught it with an ox’s head on an anchor. Ragna has an ox’s head.'],
    c5e: ['Keep pulling', 'Your feet went through the boat. Now they are on solid ground.', 'Pull.'],
    c5f: ['Its mouth is open', 'Throw the hammer straight down its throat.', 'Held to the sea bed, it will sleep.'],
    c5g: ['Down it goes', 'The hammer has it pinned to the sea bed.', '“Stay there,” you tell the hammer. “Good girl.”'],
    c5h: ['It holds', 'The Serpent is asleep.', 'The hammer has to stay where it is.'],
    c5i: ['Its breath', 'It breathed on you. That is how Father died: nine steps, and he fell.', 'Start walking.'],
    c5j: ['Ten', 'Modi has you. Ten. Eleven. Twelve.', 'Nobody ever told Father he could keep counting.'],
    c5k: ['The morning after', 'You wake up. That noise is not thunder. It is the Serpent, snoring.', 'Tove found a gold game piece in the grass. The gods used to play with those.']
  };
})();
