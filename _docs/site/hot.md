# hot.js

`e63334287a3deaa3/hot.js` · [All notes](../../README.md)

**Hot right now** (Back Room page, home page Back Room and phone page). A row near the top (above Fastest climbing
Aisles today) of the games the most people are in at this moment, busiest first (up to six, each with its phone
thumbnail and "🔥 N playing"), plus a matching flame badge on those games' cards (bottom-left of a card's picture on
computers, top-right of phone tiles and puzzle tiles). A game marked **▲ surging** has at least 3 more players than
10 minutes ago (counts this page kept since it opened).

**Data:** the Online list's own nodes `rooms/ol-lobby/players/<uid>` (social.js already listens to them, so this
downloads nothing extra): a player counts for `g`, the game they have open (social.js's GAMES keys; `GAMES` at the
top of hot.js maps them to folders), while their node has a heartbeat in the last 75 s. Single-player games aren't
advertised there, so they never show; people with Hide me on aren't counted. Hidden while nobody is in a game.
Clicking a game opens it like its card (`window.BackRoom.openGame` on the home page and the phone page). Writes
nothing. Loaded in the same three places as climb.js.
