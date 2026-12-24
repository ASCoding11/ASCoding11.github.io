# traffic.js

`functions/api/traffic.js` · [All notes](../../README.md)

`GET https://ascoding11.com/api/traffic`, live traffic numbers, made for the old showcase page; no page on the site
loads it now (last 30 UTC days including today, in the analytics dashboard's "Copy showcase numbers" shape:
anonymous totals, no names, emails or visitor IDs; the homepage is left out of the top pages, and sessions made only
of 0-second homepage views with no referrer are treated as bots). It reads the analytics `pv` pageviews with the
shop's `FIREBASE_SERVICE_ACCOUNT` secret, so no Firestore rules change. To keep reads low it saves each finished
day's summary in `traffic_days/{YYYY-MM-DD}` once and reuses its last answer (`traffic_days/_latest`) for 30
minutes; only this function touches `traffic_days`.
