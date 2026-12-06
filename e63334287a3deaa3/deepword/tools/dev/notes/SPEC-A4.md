# Amendment A4: a prompt can take answers its filter misses, and refuse ones it lets through

(To be appended to SPEC.md's AMENDMENTS. It overrides sections 3 and 4 where they differ.)

## Why

About 80 prompts cut a big list down with a hand-written pattern: "Name a tropical fruit" is the list `fruits`
through `^(banana|pineapple|mango|…)$`, "Name a sport done on wheels", "Name a drink that is usually served hot"
(`tea|coffee|latte|…`), "Name a Hogwarts teacher". The blind test (probe-misses.json) had 490 good answers refused
on the 57 prompts whose pattern is a plain list of names, and more on the looser ones: sapodilla and ackee are not
tropical fruits to the game, rollerblading is not a sport on wheels, Dumbledore is not a Hogwarts teacher. Growing the
big list cannot fix these, and `prompts.js` must stay byte-identical (Mainstream and Puffer Party read it, and the
Daily before the era switch is dealt from it). So the fix goes in the curated files.

## Curated prompt files gain two sections

`tools/curated/<bank file>@<index>.txt` may now also have:

```
[add]
# Answers that count for THIS prompt whatever its filter says.
rollerblading                      an answer the list has (any spelling of it)
Roller derby|rollerderby           an answer the list does not have: Shown Name|spelling|spelling
[drop]
# Answers the filter lets through that are wrong for THIS prompt (they still count for the list's other prompts).
iced tea
```

- `[add]`, a line that resolves to an answer of the list (after the list file's own adds and drops): that answer
  counts for this prompt. Extra `|spelling` fields on such a line are refused with a message (spellings belong in
  the list file's `[add]`: `existing answer|new spelling`).
- `[add]`, a line that does not resolve: it is a new answer. It is added to the LIST as well, exactly as if the
  line stood in the list file's `[add]` (every answer to "a sport on wheels" is an answer to "a sport"), and it
  counts for this prompt. If the list file's `[add]` or another prompt file adds the same answer, they are one
  answer (spellings merged). The school-safe check applies as for list adds.
- `[drop]`, one answer per line (any spelling): must be an answer that passes the prompt's filter (else a warning
  that the line does nothing), and may be hand-written (unlike a list-level drop: here it only leaves this prompt).
- An answer in a prompt's `[add]` may be named in that prompt's `[said]`, `[lure]`, `[gem]` and `[deep]` although the
  filter does not pass it. A name in both `[add]` and `[drop]` is refused.
- A prompt with no filter may also have the two sections (`[add]` then simply adds to the list, `[drop]` removes an
  answer from that prompt only).

## The rank line

`p:{"<index>":{s,l,g,x,a,d}}`: `a` = first spellings forced in, `d` = first spellings forced out, `;` between
them. New answers from a prompt's `[add]` go in the list-level `a` like any add; the prompt's `a` then names them.
The build may put many names in a prompt's `a` from a data feed (see below), so the page must cope with a few
thousand names there quickly (a Set, built once per prompt and dropped by `clearList`).

## The page (inside the marked region)

`entriesOf(p)`: the list's entries that pass the filter, minus those whose first spelling is in the prompt's `d`,
plus every list entry whose first spelling is in the prompt's `a` and is not there already (in the order of `a`,
after the filtered ones). A name in `a` that is not in the list yet (its tail file has not arrived) is skipped and
picked up when the tail arrives (the caches are cleared then already). Everything downstream (`mapOf`, `check`,
`known`, `said`, `rankInfo`, `answerCount`, the All answers list, the Daily standing) already goes through
`entriesOf`, so nothing else should change; prove that with tests. A forced-in answer is scored like any other answer
of the prompt: by the prompt's and the list's said lines, else deep; in the uncurated fallback by its weight if it
is hand-written, else 90. An answer forced in is treated as passing by its first spelling (no `via`).
With no rank data the page behaves exactly as before.

## The tools

- `curate.js`: read the two sections in prompt files; `init --prompts` writes them into new prompt skeletons with
  the comment lines above; `show <list>@<index>` and `check` print per prompt "N answers: F through the filter,
  A added, D dropped" and list the added and dropped names; `compile`/`apply` write `a` and `d`; a curated answer
  named only by a prompt's `[add]` counts as curated-named for the head file (it rides in the list-level `a` if it
  is tail-only, as said lines do).
- `check-safe.js`: scan the per-prompt `a` and `d` too. `check-scores.js`: its checks must run over the widened
  answer sets (they go through `entriesOf`, so this should come free; confirm).
- `build.js` (done by the build's owner, not in the first A4 change): a source file may export
  `promptFeeds: { "<index>": "<feed key>" }`; the build runs that feed, adds its answers to the prompt's list (so
  their spellings live in the head or tail like any data answer) and writes their first spellings into that
  prompt's `a`, after the curated ones. Feed-named answers are NOT moved into the head for that reason alone.

## Tests to add

For the page: a prompt with an enumerated filter takes a forced-in answer (accepted, scored 90, or by a said line
that names it), refuses a dropped one, and keeps every old acceptance; the tail case; no rank data = old behaviour
(the existing compat test must still pass for all 866 prompts). For the tools: a prompt file with both sections
round-trips through `check`, `apply` (idempotent) and the page.
