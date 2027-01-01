# Site upkeep

The whole site · [All notes](../../README.md)

Arjun's standing instruction (December 2026): when nobody has given the agent teams anything to do, they look after the
site and make minor improvements. A scheduled task called "Site upkeep" starts one run a night in a fresh session.

**Stand aside first.** Asked-for work always comes first. End the run without changing anything if another Claude session
is working on this repo, or if a branch was pushed or a pull request updated in the last hour. Leave alone any game or page that has an open pull
request, that somebody changed in the last two days, or that a team is working on (Starving Trials and the next game in
`smart-bots.md`).

**What to look for, in this order**
1. Broken: pages that don't load, errors in the console, dead links, missing pictures. Use `.claude/scripts/health_check.mjs`.
2. Hard to use: text cut off or overlapping, sideways scrolling or buttons too small on a phone, missing labels.
3. Slow: stutter, slow loading, work done every frame for nothing. Measure before and after.
4. Out of date: notes, `README.md` lines, cards or Spanish text that no longer match the game.
5. Small polish that a player would be glad of and nobody would argue with.

Look at about eight games or pages a night, those checked longest ago first, so the whole site gets a turn. The list of what
was checked is in the descriptions of the merged upkeep pull requests (titles start with "Upkeep:").

**Limits**
- At most three fixes a night, each its own small pull request titled "Upkeep: ...". Finding nothing worth fixing is a good result:
  never make a change just to have one.
- Only fix what was seen going wrong, and check it again afterwards at computer and phone size.
- Never on its own: new features, games, levels or modes; changes to difficulty, prices, rewards or a game's look; deleting or
  archiving; anything about online play, rooms, sign-in, accounts or saved data; and the files `CLAUDE.md` says to name in
  the pull request. Write these down as suggestions for Arjun instead.
- Small, tested fixes merge automatically, as `CLAUDE.md` says. If a check fails or there is any doubt, leave the pull request open and say why.
- Never touch somebody else's branch or pull request.

**The team** is the `agent-team` one, up to four, and up to three Haiku checkers: a quality lead whose checkers look (two browsers at a time at most), a build
lead whose specialists fix, a design lead when something is about looks, and a reviewer who didn't write the fix. Start only those with work to do.

**Report:** one short message in plain words: what was checked, what was fixed, what needs Arjun.

**To stop or change it,** Arjun can tell Claude, or switch off "Site upkeep" in their scheduled tasks.
