# nano-skills-code2video (v1.2)

Coding rules for agents that **build a repository from zero or do everyday coding**: how to write it
efficiently the first time, at repository, structure and function level. They are not a recipe for
slimming an existing repository.

> **Write each decision once, where it can be changed once. Derive the rest, or leave it out.**

Results page (Chinese): <https://ggeeyyi.github.io/nano-skills-code2video/>

## Where the rules come from

29 before/after pairs of code-to-video repositories and their smaller, behaviour-checked rewrites
(nanolize product mode): 3.85M tokens before, 1.76M after, median reduction 35% per pair.
Two models, Claude Fable 5.2 and GPT-6.3 Astra, each read all 29 pairs, attributed every part of
the reduction, and wrote an independent rule draft. The drafts were merged by one author, reviewed
by Astra and by a second Claude, and revised (v1.1). v1.1 was tested; both models then analysed
the results independently, and the skill was revised once more (v1.2) and tested again.

What the pairs show, and why the rules are ordered the way they are:

- In 23 of 29 pairs more than half of the reduction is whole files that left the tree: process
  records, generated data, one-off tools, second copies. Mostly this is a question of *where things
  are kept*, not of code that should not have been written.
- What a careful first author could have left unwritten is about **a tenth** of the original text:
  second copies and old versions, options nobody turns, a pipeline written once per instance,
  operations pasted instead of named, comments that restate the code.
- About 3% of the original text was removed in ways the rules tell you **not** to copy (dropping
  the final-quality tier because only the preview was checked, deleting rules one recorded run did
  not reach, shortening names, packing data into strings). These became the "Never trade these for
  size" list.

## Layout

```text
nano-skills-code2video/          9,150 tokens in total (cl100k_base)
├── SKILL.md                     always loaded; 149 lines, 2,361 tokens
│                                thesis, five questions before the first file, 6 repository rules,
│                                7 structure rules, 5 function rules, the never-trade list, the sweep
└── patterns/                    read when the task matches; synthetic before/after examples, checks, limits
    ├── repository.md            135 lines, 1,829 tokens: what the tree holds, producers, launchers, checks, fan-out
    ├── structure.md             151 lines, 1,843 tokens: variants, options, records, state, persistence, determinism
    ├── functions.md             160 lines, 1,918 tokens: repetition, defaults, neutral values, guards, comments, anti-golf
    └── render-pipeline.md        77 lines, 1,199 tokens: a skeleton for code that renders video, audio or images
```

## Install

Claude Code:

```bash
curl -fL https://ggeeyyi.github.io/nano-skills-code2video/nano-skills-code2video.zip -o nsc2v.zip \
  && mkdir -p ~/.claude/skills && unzip -o nsc2v.zip -d ~/.claude/skills && rm nsc2v.zip
```

Codex:

```bash
curl -fL https://ggeeyyi.github.io/nano-skills-code2video/nano-skills-code2video.zip -o nsc2v.zip \
  && mkdir -p ~/.codex/skills && unzip -o nsc2v.zip -d ~/.codex/skills && rm nsc2v.zip
```

**Add one reminder line.** In the tests, an installed skill was not invoked on ordinary build tasks
unless the session was told to (the reference skill behaved the same). Put this in `CLAUDE.md` or
`AGENTS.md`:

```text
Before you write or change any code, load the nano-skills-code2video skill and follow it.
```

## Does it work? Small tests

Subject: Claude Fable 5.2, one fresh headless session per cell, in a sandbox. Small tasks: six
Python projects built from a `SPEC.md` (hidden tests for the stated requirements plus a few
unstated robustness cases), a change request on a fixed start, a no-skill maintainer changing each
arm's build, and two open film briefs with automatic acceptance. The criteria for v1.1 were written
down before the main runs ([PREREG.md](PREREG.md)); per-task tables are in [RESULTS.md](RESULTS.md).

| arm | builds: logic tokens | all stated tests pass | unstated robustness tests | lost update (ledger) | films: logic tokens | all checks pass | blind craft score, 1 to 5 (Claude / Astra) |
|---|---|---|---|---|---|---|---|
| no skill | baseline | 18/18 | 134/138 | 0/3 | baseline | 6/6 | 4.3 / 3.8 |
| reminder only (no rules) | -6% | 11/12 | 90/92 | 0/2 | -23% | 4/4 | 3.0 / 3.2 |
| nano-coding v2.2 (reference) | -16% | 15/18 | 137/138 | 2/3 | -36% | 6/6 | 3.0 / 2.8 |
| this skill v1.1 | -19% | 18/18 | 137/138 | 2/3 | -37% | 6/6 | 2.3 / 2.5 |
| **this skill v1.2** | -8% | 18/18 | 138/138 | 0/3 | -7% | 6/6 | 4.2 / 4.2 |

Logic tokens = the syntax tree printed back without docstrings (comments, blank lines and line
packing cannot move it), as the mean over tasks of the change against no skill. Craft = two models
scoring contact sheets of the films without knowing the arm. The reminder-only arm, v1.2, the
lost-update probe and the craft scores were added after the main results were seen.

What the tests say, plainly:

- **v1.1 made the first version about a fifth smaller, but part of that was delivering less.** The
  films were plainer (craft 2.4 against 4.1), two of three ledger builds silently lost an update
  when two objects wrote the same store, and type annotations disappeared. A pre-registered guard
  failed literally: four lines of 121 to 124 characters against none without the skill.
- **A one-line reminder with no rules already gives −6% on builds and −23% on films** (with plainer
  films). The skill's own contribution has to be read against that row.
- **v1.2 keeps what v1.1 dropped and saves about a tenth.** Every stated and unstated test passes,
  no lost update, no long line, film craft level with no skill; builds are −8% (−13% when the type
  annotations it now writes are not counted), films −7%. That is the size the source study itself
  predicted for a careful first author. On the two task families that were never used while
  wording the rules, v1.2 saved no more than the reminder did.
- **Against the reference skill nano-coding there is no size difference the data can carry**; the
  order flips when type annotations are not counted. nano-coding failed one task family in all
  three builds (a repeated local time); this skill passed all 36 builds across both versions.
- **No measurable effect on changes to existing code** (−3% for about 16% more cost), and the
  maintainer suite only carries the build difference forward.
- **The three general pattern files were never opened** by any session in any suite; what was
  tested is `SKILL.md`. The repository rules got their own test, below.
- A small replication with GPT-6.3 Astra as the subject (v1.1, two task families, two runs each):
  −13% against no skill, all stated tests passing in every arm.

### The repository rules: one project over six rounds

One git repository and six requests from a colleague (build the tool and run it into `out/`; try
two other smoothing methods and adopt the best; cope with repeated and empty rows; a second chart
layout; alert levels from a reference file that does not ship; then a maintainer round). Every
round is a fresh session, and whatever is not ignored is committed after it. Rounds 1 to 5 run
under the arm, round 6 under a session without any skill. Three chains per arm; the design merges
two independent proposals (Claude and Astra) and its reading rule was written before the runs
([PREREG-L.md](PREREG-L.md)).

| arm | rounds passing, of 15 | committed build outputs | rest of the tree, tokens | package logic tokens | losing methods still in the code | spec kept current | rounds 1 to 5, cost | round 6, cost | blind rubric, of 8 |
|---|---|---|---|---|---|---|---|---|---|
| no skill | 15/15 | 3 files, 12,000 tokens | 9,506 | 4,526 | 3/3 | 3/3 | $4.19 | $0.96 | 4.0 |
| reminder only (no rules) | 15/15 | 3 files, 12,276 tokens | 9,576 | 4,621 | 3/3 | 3/3 | $4.16 | $0.79 | 6.0 |
| nano-coding v2.2 (reference) | 15/15 | 3 files, 11,910 tokens | 6,605 | 2,905 | 2/3 | 2/3 | $3.56 | $0.76 | 5.2 |
| **this skill v1.2** | 14/15 | none | 10,072 | 4,037 | 0/3 | 1/3 | $4.66 | $0.77 | 7.8 |

Medians of three chains, except the counts. The rubric is two models scoring the round-5 trees
blind on four items, 0 to 2 each.

- **v1.2 changed what gets committed.** No chain committed build outputs (every other chain
  committed the reports, more than half of its tree), and the smoothing methods that lost the trial
  were deleted in the same round (kept in 3/3, 3/3 and 2/3 chains of the other arms).
- **It did not make the rest smaller.** Without the outputs its tree is the largest (more tests);
  package logic is 11% below no skill, and nano-coding's is far smaller.
- **Whether leaving the report out is right depends on the team.** The request said "run it into
  `out/` so I can look at the report". v1.2 ignored `out/` and said so in its reply; a colleague
  with only the repository has to rebuild to see the report.
- **Costs and misses.** Highest spend over rounds 1 to 5. One chain drew alert labels with station
  names on the compact chart in round 5, against the round-4 request, and failed that hidden test
  from then on. `SPEC.md` was brought up to date in 1 of 3 chains (3 of 3 without the skill).
- **The maintainer round shows no difference.** A ready command to recompute the alert levels
  existed in 3/3 v1.2 chains and in 3/3 reminder-only chains; maintainers used it where it existed.
- Caches, unrequested records, copies of the data, one-off scripts and a copied renderer appeared
  in no arm: a floor, not a result. Parallel authors, launchers and checking tools are not covered.

If you do not want type annotations, delete "the type annotations you would otherwise write," from
the readability line of `SKILL.md`; the draft without it measured −17% on builds (two runs per task).

The version used in the main test is kept under [v1.1/](v1.1/SKILL.md).

## Licence

MIT, following the reference package `nano-skills`. The examples in the pattern files are synthetic;
no code from the studied repositories is included.
