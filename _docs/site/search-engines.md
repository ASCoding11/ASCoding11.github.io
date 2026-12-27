# Search engines

[All notes](../../README.md)

**Search engines (December 2026):** the Back Room page (`e63334287a3deaa3/`), the phone page (`m/`) and every game
with a Back Room card are indexed, so Google and AdSense can review the games:
`<meta name="robots" content="index,follow">`, a canonical link written straight to its ascoding11.com address (not
through `functions/_middleware.js`, since `_routes.json` is capped at 100 rules) and an entry in `sitemap.xml`; the
games listed in `play/games.json` also got a `<meta name="description">`. Still noindex and out of the sitemap:
Rumble Karts, Starhop and Abyssal (secret), the admin-only previews (Midnight Ops, Warzone, Ironwing, Slickwater,
Black Tie, Hemlock, Road Rascals, Wet Paint, the tycoons), archived games without a card, the admin page, analytics,
`offline.html`, `404.html` and the old redirect pages at the site root. When a preview opens to everyone, give it
the same tag, canonical link and sitemap entry.

**The public pages** name ascoding11.github.io in their files, and `functions/_middleware.js` turns that into
ascoding11.com as they leave ascoding11.com, but only for the addresses listed in `_routes.json`. So **a new public page
goes in `_routes.json` as well as `sitemap.xml`** (Contact, Terms and the Explore pages were missed until 25 Dec 2026, so
Google was told their main address was the github.io copy). `node --test _tests/main-address.test.js` names any that are
missing, and checks the list stays under Cloudflare's 100.

**Descriptions:** Google cuts a page's description at about 155 characters and its title at about 60, so the public pages'
fit in that, with "free" and what the page does first. The home page's title and description (seven copies in `index.html`,
counting the link preview's and the site data's, plus a shorter one in `manifest.webmanifest`) lead with the 3D places,
study tools and engineering and still name the games (Arjun, 27 Dec 2026): keep both halves, so the site is described as
all it is. It says "over 40" games rather than a number that goes out of date. The games' folders, the Marketplace and `privacy.html` keep their own. Every indexed page has one: the
last 23 without (2048, Blockstorm, the Back Room page, the phone page and others) got theirs on 25 Dec 2026, up to 160
characters, written as "Name: what you do. Free to play in your browser." Give a new game the same line.
