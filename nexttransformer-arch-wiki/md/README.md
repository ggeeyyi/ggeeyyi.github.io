# Architecture design wiki

What the NextTransformer project knows about language-model architecture design under its fixed training protocol,
written for an agent or a person about to propose a design. It follows the knowledge bases of kernel-optimization
agents: reference implementations, design patterns, pitfall records, recipes, and tables of numbers that must be
cited rather than remembered.

It covers 50 published methods and 45 audited formal runs. Tables and reference pages are generated
from the run records; pattern, pitfall and recipe pages are written by hand from those tables. A second layer,
`literature/`, lists papers that are not implemented here, area by area; [coverage](log/coverage.md) says which
areas have one.

## How to use it

1. **Before proposing anything, read** [the landscape](tables/landscape.md), [the anchors](tables/anchors.md) and
   [the open questions](log/open-questions.md).
2. **Find the patterns your idea touches** in the [index](INDEX.md). Each pattern page lists the evidence, what the
   evidence does not separate, and what has not been tried.
3. **Read the pitfalls** linked from those patterns. They are short.
4. **Cite.** Any number in a proposal or a forecast (an anchor's BPB, a gap, a noise figure) is copied from a page
   here and named by its path. A number without a path is treated as a guess.
5. **Check a reading against** [proxy fidelity](tables/proxy-fidelity.md) before acting on it. At 2,000 updates,
   close pairs of runs are ordered correctly only 64% of the time.

## What a page claims

Every statement carries one of three levels, and a page never mixes them in one table.

| Level | Meaning | Where it appears |
|---|---|---|
| Formal | A complete run of 46,875 updates under the reference protocol | generated tables, reference pages |
| Research | A prefix of a run, one seed, read against a control | `log/research-sessions`, sentences that say "in research" |
| Prior | A reading of the evidence, or a claim from a paper | "Use when" lines, "Reading the evidence" |

Priors are there to choose what to try first. A measured result overrides them.

## What the wiki is not

- Not a ranking to copy. The best trunk has been extended 223 times in research; the pattern pages mark what is
  crowded and what is empty.
- Not a verdict on negative results. An entry in `log/negative-results` names its length and number of attempts.
  One attempt at 2,000 updates is weak evidence.

## Adding to it

- A new formal run appears by itself: rerun `python build.py`.
- A pattern, pitfall or recipe page is a Markdown file under `src/` with a front matter (`title`, `type`, `status`,
  `members`, `related`). `{{evidence: id, id}}` inserts a table for those method ids.
- Write a finding back only when it has a control at the same update and its gap clears the trust table, and state
  the conditions. Findings from a search in progress stay in that search's own notes until then.
- `graph.json` lists every page and its links, for tools that walk the wiki.
