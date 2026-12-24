# tycoon-jobs.js

`e63334287a3deaa3/tycoon-jobs.js` · [All notes](../../README.md)

today's jobs, for the three tycoon games (`window.TycoonJobs`, or `require` in node). `TycoonJobs.make(cfg)` takes a
game's list of jobs and does the rest: three a day, picked by the player's local date (the same three for everyone
who can do them; one that can't be done yet is passed over for the next in line), counting, prizes, the saved field,
the line by the goal, the card and the shared Spanish. Each job gives a x2 boost that is kept until the player
starts it, at most three (with three kept, the next starts at once); all three give a little of the game's lasting
currency. A game may set its own boost length (`sec`) and share (`share`), because ten minutes each opened places
too soon in all three. No streak, no countdown and nothing lost by missing a day; a day can't be done twice,
whatever the clock says. When a player starts over, a target that is now too big shrinks and what is done shrinks
with it, so a job never finishes by itself. The save gets one optional field, `jobs`, and anything broken in it
reads as "new today". The comment at the top explains a job's fields; the lists are in each game's `js/jobs.js`.
Nothing here is sold.
