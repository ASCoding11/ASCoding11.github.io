# Visitor stats (`analytics/`)

`analytics/tracker.js` writes one Firestore `pv` document per page view. `analytics/analytics.html` is the owner's page
that shows them, with the signed-in visitors (`members`), the prize wheel (`spins`, `prizes`) and Google Search.

**Why it must not read everything each time.** Every document read is one of the Firebase project's 50,000 free reads a
day, and the Marketplace, live Trivium, Boxed and Hype Cycle Exchange games, wallets and the admin page's Chat and
Feedback use the same ones: when they run out, all of those stop until midnight Pacific time, and so does the data view
in the Firebase console. Until December 25, 2026 the page read every page view of the last 30 days on each open, Refresh
or change of range.

**How it reads now** (`analytics/pageviews.js`):
- It opens on the last 7 days. Views it has read stay in this browser (IndexedDB `site-analytics`), at most 91 days of
  them, for one Google account; signing out empties it.
- After that it asks only for views whose `last` is newer than the previous read. `last` moves whenever a view's time is
  saved, so changed views come too. It looks back one extra hour because `last` is the visitor's own clock: a view from
  a computer whose clock is more than an hour slow can be missed until the page is read afresh (sign out and in).
- A longer range reads only the days that are missing, newest first, 2,000 at a time, and keeps each batch.
- It stops at 20,000 reads a day per browser (`DAILY`), says how far back it got, and goes on the next day.
- If Firestore refuses, it shows the saved views and says so. Its reads use `{ source: 'server' }`: a plain `get()`
  answers "nothing" when Firestore can't be reached, which would be kept as "no visits".
- Members and the prize wheel are read whole, so at most once in 10 minutes per open page.

A document deleted from `pv` in the console stays in the browser's copy until sign-out. No rules or indexes change.
Tests: `node --test _tests/pageviews.test.js` (it counts the reads).
