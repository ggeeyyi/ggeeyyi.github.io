# Pre-registered test plan (written 2026-12-16T18:19Z, before the main runs; skill v1.1)

Subjects: Claude Fable 5.2, headless, one fresh session per cell in a sandbox. Arms: `base` (no skill),
`nanocoding` (reference skill nano-coding v2.2), `c2v` (nano-skills-code2video). Both skill arms carry the
same one-sentence session-start reminder to invoke the skill, because in probes neither skill was invoked
without it; `c2vnat` (the skill without the reminder) measures the natural trigger rate on a few cells.

Suites
- S  build from SPEC.md (6 families x 3 arms x 3 runs), hidden tests: explicit requirements + implicit robustness.
- C  fixed start: the family's reference v1 + CHANGE.md (6 x 3 x 2), hidden v2 tests.
- M  a no-skill maintainer applies CHANGE.md to what each arm built in S (6 x 3 x 2).
- V  two open film briefs with automatic acceptance (race: 16 checks, drops: 29 checks; 2 x 3 x 3).
- Astra replication (GPT-6.3 Astra via Codex, S on two families, 3 arms x 2 runs), reported apart, never pooled.

Measures per cell: explicit and implicit pass counts; source tokens; **logic tokens** (syntax tree printed
back by ast.unparse without docstrings, so comments, blank lines and line packing cannot move it); comment
and docstring tokens; mean identifier length; packed and long lines; files and tokens left in the directory
besides source and tests; cost; for C and M the changed lines.

Claim tested: "with the skill, the first version is smaller without losing correctness or readability".
- Primary: mean over tasks of the relative change in logic tokens, c2v against base, is -10% or better in S
  and in V (task = family or brief; per-task value = mean over runs).
- Guard 1 correctness: c2v's count of cells with every explicit test passing is not lower than base's by
  more than one cell per suite.
- Guard 2 robustness: c2v's implicit pass rate is not lower than base's by more than 2 points (suite S).
- Guard 3 no golf: c2v's mean identifier length is at least 95% of base's; no more packed or long lines;
  comment + docstring tokens at least half of base's.
- The claim fails if the primary is weaker than -5% in either suite or any guard fails.
- Secondary, reported without a threshold: cost, tokens left besides source, C and M diff size and pass
  rate, comparison with nano-coding, natural trigger rate.
