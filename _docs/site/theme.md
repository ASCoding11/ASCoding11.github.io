# theme.js

`theme.js` · [All notes](../../README.md)

the site's light/dark switch, with three choices: Auto (the default: follow the device's light or dark mode, except
on the pages that are dark unless Light is picked, and the home page, which is light unless Dark is picked, see below), Light and Dark. Loaded with a plain
`<script src="/theme.js"></script>` in the `<head>`, just before the stylesheet (not deferred, so it runs before the
page is drawn and there's no flash), by every page that uses `site.css` and nothing else of its own for colours
(home, Web Development Projects, Productivity, Engineering Projects, Marketplace, About, Outreach, Project Daedalus,
the Docket, Prompted, Boxed and Hype Cycle Exchange guides), by Docket, Prompted, Boxed and Hype Cycle Exchange, the
Back Room page and the phone page.

**The switch** is one small button showing the current choice (half circle, sun or moon) that opens a menu with the
three; theme.js puts it at the end of the page's `.topbar` by itself (its menu opens leftwards, or rightwards when
the top bar has wrapped it to the left edge, as on a phone held sideways), right after the Sign in button (so
`account/` is unchanged), which makes it the same place on every page with the top bar, the Back Room included; any
other empty element with `data-theme-switch` is filled in too (the phone page has one in its header, since it has no
top bar; Boxed has one at the right of its own top bar, so the switch goes there instead of at the end, and Hype
Cycle Exchange, which has no top bar, has one at the end of its header).

**The note beside Auto** in the menu (and the button's label) says what Auto gives on the page: "follows this
device", or "dark on this page" where the page's CSS sets `--theme-auto: dark` on `:root`, as `pages.css`, Boxed and
Hype Cycle Exchange do, or "light on this page" where it sets `--theme-auto: light`, as the home page does (in its
`:root:has(.hero)` block, with its colours). A new page that is dark unless Light is picked, or light unless Dark is
picked, sets it too. theme.js reads it when the menu opens and once the
page has loaded, since the stylesheets may not have arrived when the switch is built.

**On phones (December 2026):** where the page's CSS sets `--theme-bar` on `:root` (`pages.css` sets it to `--ground`),
theme.js keeps `<meta name="theme-color">`, the browser's own bar, on that colour as the theme changes, so Light doesn't
keep a black bar; the tag in the page's HTML holds the dark colour (`#08090B`, or `#1B1D21` inside a project), used
until the page has loaded. It also adds an empty `touchstart` listener: iPhones only show `:active` where there is one.

**Storage:** localStorage `theme` (`light` or `dark`; removed for Auto), so the choice carries to every page; pages
already open in other tabs, and pages inside frames (the home page's phone-version frame), follow a change straight
away through the `storage` event. Nothing is stored online.

**How the CSS follows it:** an explicit choice puts `data-theme="light"` or `data-theme="dark"` on `<html>`, and
Auto leaves it off. Each dark-mode block is written twice: inside `@media (prefers-color-scheme: dark)` as
`:root:not([data-theme="light"])` (Auto, or Dark on a dark device), and again as `:root[data-theme="dark"]` (Dark on
a light device). That's how `site.css` and `games.css` do it. The pages that load `pages.css` are
dark unless Light is picked, so there Auto gives the dark look whatever the device says, and the dark colours are
written once, as `:root:not([data-theme="light"])` (Docket's and Prompted's own colours too, and all of Boxed's and
Hype Cycle Exchange's); the phone page is dark by itself, so it does the opposite with its light look. The home page
(since its Editorial look, December 2026) is the other way round: light unless Dark is picked, so Auto gives its
light look whatever the device says. Its light colours are its defaults, in `:root:has(.hero)`, which names every
colour `site.css`'s dark block sets and comes after it, and its dark colours are written once,
as `:root[data-theme="dark"]:has(.hero)`; see `home-page.md`. Both blocks also set the home page's own tokens: the
one orange (`--spark`, and `--spark-ink` where it is text), `--focus`, the ink field of its dark bands (`--field`,
which in the dark set is the slightly raised surface with hairlines, `--field-line`), the top bar's translucent
ground (`--bar`) and the one soft shadow (`--lift`, none in the dark set). `--accent`, which theme.js uses for the
ticked choice in its menu, is `#C24A00` there in light (4.9:1 on the menu's white) and `#FF7A1A` in dark (7.1:1).
The home page also sets `--body` to its own typeface while it shows, so the menu's words are set in it there. A new page
that uses `site.css` only needs the script line; a page with its own dark colours needs both blocks too. The shared
Back Room scripts that add their own styles (party.js, avatar.js, miles.js, leaderboard.js, news.js, social.js,
account-nudge.js, events.js, feedback.js and the rest) take their colours from the page's variables, so they follow
without changes. `SiteTheme.get()` / `.set('auto'|'light'|'dark')` / `.wire(el)`, and a `site-theme` event on
`window` after a change (seasons.js redoes its seasonal tint on it).

**Pages that don't follow it** keep their own look: every game (each has its own fixed look, light or dark), the
Daily Puzzles page, the admin page, and the pages that follow the device with their own CSS only: the analytics
dashboard and the privacy policy.
