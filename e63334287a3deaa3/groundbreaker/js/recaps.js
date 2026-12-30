/*
 * What a skipped scene comes down to (GB.RECAPS): id -> [title, line, line]. One press of {jump} in a scene puts these on a slide
 * (js/stage.js), so whoever skips still knows what is going on and what to do next. The ids are the ones in S.begin('c1a').
 * Two lines, short enough to read in a few seconds, and nothing that has not happened yet. The Spanish is in js/es.js.
 * A scene with nothing in it that matters later has no recap: a press simply ends it.
 */
(function () {
  'use strict';
  window.GB = window.GB || {};
  GB.RECAPS = {
    c1a: ['The flyover', 'A lorry has knocked your bus half over the edge, four floors up.', 'Somebody has to hold it. You are the one standing there.'],
    c1b: ['The edge goes', 'Everybody is off the bus. Then the edge breaks, and you go down with it.', 'You ought to be dead. Get up.'],
    c1c: ['Gran', 'Your grandmother is Mainstay. She has looked after this city for twenty-five years.', 'What she has, you have too. It missed your mother.'],
    c1d: ['Soup', 'The papers call you Groundbreaker, after the holes. They do not mean it nicely.', 'But you caught a man today, and you were on time.'],

    c2a: ['The Second Shift', 'Olu makes a shield for nine seconds. Dot cannot be moved. Wen takes the sound out of a place.', 'Your gran does the headlines. You four do the small print.'],
    c2b: ['Lantern Street', 'Everybody is out of the fire.', 'Now a block has come down, four floors of it. People were home.'],
    c2c: ['Mr. Salas', 'You got the girl out. Lift what is on Mr. Salas, and the stair comes down on your friends.', 'It would take an hour to prop it up. He did not have an hour. You stayed with him.'],
    c2d: ['The count', 'White beads were at the fire, and now they are here. They are keeping score.', 'Somebody has come for the total, and wants you to stand aside.'],
    c2e: ['An hour late', 'Mainstay gets there when it is all over. “There were eleven,” she says.', 'Nobody had told her that yet.'],

    c3a: ['Nineteen photographs', 'Nineteen disasters, a bead in every picture, and your grandmother one minute late each time.', 'The beads are at the Alta bridge now. Get there first.'],
    c3b: ['Early', 'The bridge is empty. The Tally says two hundred and twelve people are due today, here or somewhere else.', 'It has all been agreed, it says. Nobody asked you.'],
    c3c: ['In order', 'Your grandmother came down between you and them, and they bowed to her.', 'She promised them their two hundred and twelve.'],

    c4a: ['The terms', 'Twenty-five years ago she fought them and lost. So she lets them take a few, on time: 11,406 people so far.', 'You are going to tell everyone. She will not let you off this roof.'],
    c4b: ['All of it', 'She took you up until the world was small enough to cover with one hand.', 'That is what she is holding. You think she holds it too tight.'],
    c4c: ['Out to sea', 'She dropped you a long way from the city, where nobody can get hurt.', 'She wants you to stay down.'],
    c4d: ['Put it down', 'You kept getting up, and she is too tired to go on.', '“Then I have broken the terms already,” she says, and she goes.'],
    c4e: ['Four thousand names', 'She rang the radio station and read out the names. She got as far as four thousand.', 'Then the sky did that.'],

    c5a: ['No deal', 'The Tally is here for one person in ten, and wants them in a line.', 'Last time they only had to beat one person. Now they have to beat all of you.'],
    c5b: ['Too heavy', 'Six hundred people are up there, and the bridge is too heavy for you.', 'Dot cannot lift it. But she can stand still.'],
    c5c: ['The 14 bus', 'Everybody you held the bus for has come down under the bridge.', 'They want to know where to stand.'],
    c5d: ['The assessor', 'The Tally has sent somebody to work out what you are worth.', 'Be worth a lot more than that.'],
    c5e: ['Late', 'It is the whole sky, and it is too heavy. Then somebody is beside you.', 'Your grandmother is late. She gets her shoulder under it.'],
    c5f: ['Written off', 'The Abacus went to pieces above the sky.', 'You cost more to collect than you owe. They are gone, and they are sorry to have troubled you.'],
    c5g: ['Seven thousand names', 'They do not come back for a bad debt. She has to go and finish reading.', 'She will be there on Sunday, if they let her.']
  };
})();
