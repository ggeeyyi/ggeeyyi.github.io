# Repository: what the tree holds

Read when starting a repository, running a long or multi-agent project, or deciding what to commit
or persist. In the source study this level carried most of the weight: whole dropped files were a
median 64% of what a rewrite removed (over half in 23 of 29 projects). Much of that is packaging
rather than waste, and some dropped files still had readers, so the rules say where things live,
not that they should not exist.

## 1. Product tree and workshop

```text
README.md      how to run, the stages, known issues (not a diary)
run.sh         the product command (or `make`, `python -m pkg`): no install, no job submission
src/           only what the product command executes
tests/         the test suite, run by its own command
data/          inputs the product reads; each generated one names its generator
tools/         optional callers of the core: stills, checks, benchmarks
               (they import src and are never imported by it)
notes/         records the task asked for: report, timeline, decisions (nothing reads them)
work/          ignored: outputs, logs, caches, queue scripts, downloaded tools
```

**Check.** Copy only the tracked sources and declared inputs to a fresh temporary directory and run
the product command there: it works without `work/`, `notes/` or `tools/`. (Copy, do not delete:
the working directory may hold the only copy of unfinished work.)

This is the layout of a staged project. A program of a few hundred lines is one module, the entry
point its spec names and its tests; do not create directories for roles it does not have.

A record the task requires (a report, a progress log, recovery notes) is part of the job: write it,
in one place, off the run path. What does not belong in any file: a report nobody asked for (say it
in the reply or the pull request), a copy of the brief, anything a command writes, a downloaded
browser or toolchain. If a spec or README already says how to run the project, do not add a second
one.

## 2. One active source; a trial is a revision

| Seen in first drafts | Write instead |
|---|---|
| `src_v2_backup/`, `src2/`, `main_v3.frag` identical to `main.frag` | a commit or a branch; one live file per module |
| `stage1/ stage2/ stage3/fix/`, each with its own copy of the tools | directories named by role (`render/ prep/ qa/ data/`); stages are commits |
| pass N+1 that repaints what pass N drew | fix pass N |
| `film.py` beside `film_linux.py`, produced by a `sed` script | one file with the platform difference as data |

An experiment costs a diff, not a directory: before copying files to try something, name the lines
that will differ (one study project kept a second copy of eight files to change three lines).
When the winner is known, the same change deletes the loser, the flag or config key that selected
it, its README line and its callers.

**Check.** For the last experiment, can you name the changed lines, the verdict and the revision
that produced the result without diffing two directories?
**Limit.** Parallel work may need isolated copies for a while; agree when they merge. If the
approved result combines versions (one segment from an older cut), keep a revision per segment.

**Freeze after search.** Code that explores (a seed search, a parameter sweep, alternate cuts) is a
tool. Its winner becomes a named constant citing the tool, and the product stops taking
alternatives.

```python
# chosen by tools/seed_search.py: first seed with two lead changes; rerun if track.py changes
SEED = 4127
```

## 3. Every stored file has a producer or a pinned supplier

| Class | Examples | Rule |
|---|---|---|
| source | code, hand-written tables, shaders, the README | in the tree |
| generated | baked meshes, traced coordinates, lookup tables | one generator and its command in the tree; never edited by hand |
| supplied | fonts, recordings, models, another tool's export | pinned: version or digest, licence, where it came from |
| evidence | QC output, contact sheets, hashes of outputs | `notes/` if the task asks for it, otherwise outside |

Data in a `.py` file is still data: coordinates and tables a tool produced go to a data file with a
stated schema, loaded by one function. Bake nothing you can derive at load time. Shrink data by
dropping columns no reader uses, never by encoding it.

**Check.** Trace a build from an empty cache. For the largest data file, point to its reader, its
regeneration command or verified snapshot, and the schema version it uses.
**Limit.** Keep a verified copy when regeneration needs another tool or loses information (an
export carrying that tool's speed curves and transforms); keep lockfiles, licences and credits
even though no command reads them.

## 4. Stage boundaries and what to persist

```text
fetch.py  -> data/raw/        bake.py   -> data/world.npz
render.py -> work/frames/     encode    -> out/film.mp4
```

One command per arrow, one file format between them. Persist a handoff only for an independent
reader, a retry or an audit; inside one process pass values and write nothing.

**Check.** Imagine an interruption just before the final write: what must be repeated, what is the
largest buffer alive, and what proves a saved part belongs to this job (key it by inputs, code and
settings)?

**One job, many launchers.** A queue script, a container entry point and a developer's shell all
call the same local command; none of them carries its own copy of the pipeline. The product
command's imports never reach `tools/`, the baker or a test, and environment setup is its own
script. No path of this machine in source: the launcher resolves tools and fonts once, from the
environment, and fails with a message. Resume and progress are one shared helper or none and never
change the result; a write that replaces a file goes to a temporary name and is renamed.

## 5. Every promised product has a command

A mode without a committed command that runs it is silently broken by the next cleanup. In the
source study the accepted command was often a cheap preview, so the rewrites froze preview values
and the full-quality path died unnoticed (one guide still promised 1080p60 above a driver
fixed at 540p30). List the products in the README, give each one line in the run script, resolve a
profile once at the top, and run each before you finish.

**Check.** Take a non-default setting from the usage example and trace it through the launcher to a
changed result, and back to its only default.

## 6. Kit before fan-out

Parallel authors who cannot see each other each re-create the helpers: in one study project the
per-shot modules written by parallel sub-agents carried private copies that a 3,400-token shared
kit later replaced (about 30,000 tokens). Duplicates drift, and once an output is accepted the
drift is pinned. So before delegating:

```text
Shared kit: kit.py. Read it first; call it, do not copy from it.
Your module: shots/<name>.py = this shot's data + kit calls. Exemplar: shots/intro.py (15 lines).
You receive: {"t": 1.25, "events": [{"kind": "hit", "t": 1.20, "x": 0.4}]}      <- a real example
You return:  an RGB array (H, W, 3) uint8
A helper that does not mention your shot belongs in kit.py: add it there and say so.
Your area merges back into the shared tree after the first full render.
```

"Self-contained" means "depends only on the kit and its own data", not "copies what it needs".
Defensive parsing is what a delegate writes when it has not seen the producer; an example payload
costs less than the tolerance it prevents. Ownership rules that separate concurrent edits are
temporary: schedule the consolidation when you assign the work, or the old boundaries stay in the
dependency chain for a handful of helpers.
