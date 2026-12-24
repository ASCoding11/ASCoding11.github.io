# namefilter.js

`namefilter.js` · [All notes](../../README.md)

`namefilter.js` (site root): the name filter. Every page where players pick a name others can see loads it with a
plain `<script src="/namefilter.js"></script>` right after `<meta charset>` (every Back Room game, the Back Room and
phone pages, Hype Cycle Exchange, Boxed and the home page, where only the ascoding11.com landing redirect comes
before it; not the admin page). `NameFilter.clean(name)` masks rude words at the start of a word after their first
letter (`F***face`), the same way and with the same look-alike digits as `social.js`'s and `leaderboard.js`'s
`mask`, and turns a name that hides one of the worst words some other way (`f.u.c.k`, `fuuuck`, `xfuckx`) into
`Player`; clean names come back unchanged. On its own it cleans the name boxes the games use (`#name`, `#inName`,
`#joinName`, `#hostName`, `#newName`, `#ptyName`, or any `input[data-name-filter]`, such as the Online name box) on
load, on blur or change, and on any click, Enter or submit before the game's own handlers run, so Play, Join and
Host always read a cleaned name; it doesn't change a name while it's being typed. `social.js`, `party.js`,
`leaderboard.js` and `stats.js` also pass every name through it in their `cleanName`, so names other people already
saved are masked where those panels show them. A new game gets it by using one of those ids for its name box (or
`data-name-filter`) and adding the script tag. The word lists are stored in ROT13; the comment at the top of the
file says how to add words, and which list also looks for words hidden inside names.
