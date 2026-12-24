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
