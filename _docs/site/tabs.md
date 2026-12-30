# tabs.js

`e63334287a3deaa3/tabs.js` · [All notes](../../README.md)

the bar of tabs' behaviour (December 2026), shared by the Back Room page (through layout.js), the phone page and the
Daily Puzzles page, like the home page's three tabs: `BRTabs.init(nav, {key, hash, def, show})`. Tabs are
`<button role="tab">` with `data-tab` (or the Back Room's `data-go`), each `aria-controls` its panel; the open one
has `aria-selected="true"` and the only `tabindex="0"`, Left, Right, Up, Down, Home and End move and open, the
bubble slides to the open tab, and the bar gets `data-on` and `data-tone` for its colour. `key` remembers the tab
between visits in localStorage (`br:tab`, `m:tab`, `daily-hub:tab`); `hash` reads `#tab=<id>` on load and keeps the
address in step with `history.replaceState` (no history entries, so a page in a frame still closes with one Back),
only while the address has no other `#` (invites, `#pt-`, `#xj-`, `#avis-miles` are left alone); `show(id)` shows a
tab's content (by default the `aria-controls` panels get `hidden`, so a closed tab's lazy pictures don't load). It
fires `brtabs:change` on the bar. Nothing is sent anywhere.

**Scrolling:** when the tabs don't fit, the bar scrolls sideways (kit.css: each tab is at least as wide as its name,
`overflow-x:auto` with the scrollbar hidden) instead of squashing or cutting names; tabs.js keeps the open tab in
view, turns a mouse wheel over the bar into sideways scrolling until it reaches an end, and sets `.gs-more-l` /
`.gs-more-r` so kit.css fades the side that has more tabs.

**Swiping and the stuck bar (December 2026):** on a touch screen a sideways swipe on the open tab's content turns to
the next or previous tab, one page at a time: the content follows the finger and fades, the bubble slides between
the two tabs in step and the bar scrolls along. Past a fifth of the width, or with a quick flick, the page slides
off and the next tab slides in from the side with its top just under the bar, otherwise the page springs back (a
sideways two-finger trackpad swipe does the same on a computer). An earlier version (2.113 to 2.113.3) showed the
next tab beside the open one while you swiped, using a copy of it (a "ghost") made in idle moments; players found it
janky, so it went back to one page at a time and the copies (and the `peek` option) are gone.

**How it stays smooth:** touches are pointer events, every listener is passive, and the tab panels get
`touch-action: pan-y pinch-zoom`, so the browser scrolls up and down on its own without ever waiting for the script,
and only sideways moves come to tabs.js (an earlier version listened to `touchmove` with `passive: false` on the
whole page, which made every scroll wait for it). When the tab turns, the new tab opens without its CSS entrance
animation (`html.gs-swiped`), the page scrolls so it starts under the bar, and tabs.js slides it in with the Web
Animations API. "Under the bar" is worked out from where the bar sticks, not where it is: on the Back Room page the
bar's section can briefly end above the window when a long tab is swapped for a short one. The first eight pictures
of the two tabs next to the open one are fetched in idle moments after each pick, so they're loaded when you swipe
there: only once the page itself has finished loading and while the bar is within a screen of the window (`nearBy`;
on the phone page it starts two or three screens down, and about 480 KB went to people who never got there or had a
game open over the page), never with Data Saver or on a 2G or 3G connection, and at the
size the cards are drawn (so the copy fetched is the one the card uses). The open tab's CSS entrance animation is cancelled when a swipe starts, because a kept (fill-mode both) one
would hold the content still. Swipes are left alone when they start on anything that scrolls sideways by itself, a
text box, slider, canvas, video or `data-no-swipe`, within 14 px of the screen's edge (the browser's Back), or while
the game search has text (every tab shows then), and a tap that ends a swipe doesn't click the card under it. On
these pages (`html.gs-pager`, kit.css) the body clips sideways overflow and `overscroll-behavior-x: none` turns off
the browser's own Back/Forward swipe. Option `swipe: false` turns it off; `panels()` returns the elements that are
the open tab's content (default: the open tab's `aria-controls` panel; the phone page passes `#lists` plus any of
the open type's rows Edit layout put outside it). The bar is `position:sticky` (kit.css), so it stays at the top of
the window while you scroll down a tab; while stuck it gets `.gs-stuck` (solid ends instead of the fades, and a
shadow), and picking or swiping to a tab while scrolled down puts that tab's top just under the bar. The game search
box (gamesearch.js) right above the bar sticks too, so the search and the tabs are always right above the games:
gamesearch.js writes the box's height to `--gs-above` on their shared parent, and kit.css sticks the bar 6 px under
it (`.gsearch + .gs-nav`); tabs.js reads the bar's sticky top live, since it moves when the search's "N games match"
line comes and goes. During Edit layout (`html.lay-editing`) neither sticks, because the editor has its own sticky
bar.
