# Working files for the Deepword upgrade (not part of the game)

Nothing here is loaded by the game or linked from any page. These are the working files of the answer-bank and
scoring upgrade, kept in the branch so they survive between sessions:

- `notes/`: the spec every change follows (SPEC.md, SPEC-A4.md), the curators' guide and brief, the lead's
  running state (STATE.md), the data-feed format, and the reports of every agent that finished (agent-reports.json:
  what each changed, tested and left unfinished, and the curators' Daily Dive verdicts).
- `data/`: the blind test (probes.json: answers written for all 866 prompts by people who never saw the lists;
  probe-misses.json: what the original game refused) and the curation batches.
- `tests-core/`, `tests-screens/`: the regression suites for the new scoring, matching, loading and screens
  (`sh tests-core/run-all.sh`, `sh tests-screens/run-screens.sh`; they expect copies in the session scratchpad,
  see the paths at the top of each, and tests-core/orig-index.html is the original page:
  `git show 5f8fd2a:e63334287a3deaa3/deepword/index.html`).
- `scripts/`, `pilot/`, `workflows/`: helpers (probe.js is the blind-test report curators run) and the scripts that
  ran the agents.

The planning notes are removed before the pull request; the tests may stay.
