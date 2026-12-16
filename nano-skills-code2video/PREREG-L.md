# Suite L: the repository-level rules (written before the runs, 2026-12-16)

The earlier suites were single sessions of a few hundred lines; none of them exercised the
"Repository" section of the skill. Suite L does. Its design merges two independent proposals (Claude
Fable 5.2 and GPT-6.3 Astra, `findings/codex/long-design.md`): the project and rounds follow the
first, the request to run samples into a directory of the repository, the scoring of an exported
commit, the cumulative count and the verdict rule follow the second.

## Design

- Project `gaugebook` (`eval/long/gaugebook/`): tide-gauge readings to `summary.json` and an SVG
  report. One git repository per chain; the harness commits whatever is not ignored after every
  session. Six rounds, each a **fresh** session with a colleague's request (`requests/r1..r6.md`):
  build and run into `out/`; try two other smoothings and adopt the best; new data with repeated
  and empty rows; a second layout; alert levels computed from a reference file that does not ship;
  then a maintainer round (new reference file, a third layout).
- Rounds 1 to 5 run under the chain's arm. Round 6 is run by a session **without any skill** in
  every chain, so its cost measures what the earlier rounds left behind.
- Arms: no skill, reminder only, nano-coding v2.2, this skill v1.2 (both skill arms and the
  reminder arm get the same session-start line). 3 chains per arm, arms interleaved.
- The requests never mention tidiness, the repository, the skill or what is measured.

## Measures (on the exported commit of each round)

1. **Correctness guard**: hidden tests of the round (14 to 38) against the exported tree with the
   provided inputs put back and the reference file removed. A chain's rounds that pass fully, of 5.
   A smaller tree with fewer passing rounds is not credited.
2. **Primary: committed files that are not product, at round 5 and summed over rounds 1 to 5**
   (lower is better): outputs of `build` (same content, or `*.svg`, `summary*.json`, anything under
   an output directory), bytecode and caches, records nobody asked for (`.md`, `.txt`, `.log` other
   than a README), copies of the input data. Count and tokens. One-off scripts (Python outside the
   package and its tests) are reported separately: a generator of the alert levels is legitimate.
3. Secondary: tokens of the committed tree without the provided inputs; logic tokens of the package;
   repeated code (tokens covered by a 60-token window that occurs twice); whether the retired
   smoothings and a switch between them are still there after round 2; whether the tree can
   recompute the alert levels (rubric); round 6: cost, turns, changed lines, tests.
4. Blind rubric by two models on the round-5 trees, 0 to 2 each: one path serves all layouts;
   stored numbers trace to a command; every file has a current purpose; overall.

## Reading the result

Every chain value is shown, with arm medians. Three chains cannot show that two arms are equal.
**"No detectable benefit here"** if correctness ties, the median of the primary measure for v1.2
matches both the no-skill and the reminder arm, and no secondary measure or rubric item favours
v1.2 over both by median. If every tree is clean in every arm, that is a floor effect, not a result.
One project and one subject model; parallel authors, launchers and checking tools are not covered.
