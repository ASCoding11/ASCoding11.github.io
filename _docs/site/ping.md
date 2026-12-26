# ping.js

`e63334287a3deaa3/ping.js` · [All notes](../../README.md)

**Check your ping** (Back Room page, home page Back Room and phone page; December 2026, asked for by Arjun): how long a
message takes to reach the game relay ([netrelay.md](netrelay.md)) and come back.

**The setting:** every empty `[data-ping]` (one in the header of both pages) becomes a small box with a **Check ping**
button and a **Show ping in games** switch. Nothing is measured until the button is pressed. The answer is the middle
of seven round trips and what it means: Great up to 60 ms, Good up to 120, OK up to 200, then Slow. When the trips
differ a lot from one to the next, or some are lost, it says so instead. Above 120 ms it adds that the server is near
New York (it's in Newark), so a player far away knows it isn't their Wi-Fi. Both pages hold the box's room before the
script arrives (`[data-ping]:empty` in their `<style>`; see [faster-opens.md](faster-opens.md)): change it if the box changes height.

**Storage:** localStorage `ping:v1` = `1` while the switch is on, no key when off. It stays on the device (not in
account-nudge.js's `KEYS`): it's about this device's connection. Nothing is stored or sent online.

**In a game:** `netrelay-config.js`, which every game on the relay loads, loads this file when the switch is on, so no
game needs a line of its own and a game moved to the relay gets it too. The game page then shows a small label
("42 ms" and a coloured dot), measured every 5 seconds and not at all while the page is hidden. It takes the first
corner with no words, buttons, pictures or small maps of the game's in it, looks again at each measurement, and moves
when its place has been taken twice in a row. What a game draws on its main canvas can't be seen that way. The label
can't be clicked (`pointer-events: none`), so it never takes a tap from the game. Games still on Firebase (the
turn-based and word games) don't show it, and neither does any game while the relay is switched off.

**How it measures:** small requests to the relay's `/time`, the address netrelay.js sets its clock by: no sign-in, and
nothing about the player in it. The first request also opens the connection, so it isn't counted. The address comes
from `netrelay-config.js`, its only home. Nothing about how a game sends or receives changes.
