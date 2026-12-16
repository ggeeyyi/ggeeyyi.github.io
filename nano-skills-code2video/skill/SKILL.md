---
name: nano-skills-code2video
description: Write a repository, pipeline or change efficiently the first time, at repository, structure and function level. Use before writing code in any language - starting a project from zero, building or extending code that produces an artifact (video, audio, images, reports, datasets), adding a feature, fixing a bug, splitting work among parallel agents - and again before declaring the task done. Distilled from 29 before/after pairs of code-to-video repositories and their smaller rewrites.
license: MIT
---

# nano-skills-code2video

**Write each decision once, where it can be changed once. Derive the rest, or leave it out.**

Distilled from 29 before/after pairs. Most of what the smaller rewrites dropped was whole files;
what a careful first author could have avoided was about a tenth of the text: second copies,
options nobody turns, a pipeline written once per instance, operations pasted instead of named.
Work in this order: **what the tree holds, what varies, how it is written.**

**Size the rules to the task.** A program of a few hundred lines is one module plus the entry
point and the tests its spec names. The repository rules matter once there are stages, generated
data, several products or several authors.

**Size is not scope.** These rules decide how a thing is written, never how much its user gets.
Where the task leaves quality open (how a film looks and sounds, how a message reads, what a
report shows), plan what you would deliver without this skill, then write that once.

## Before the first file: five answers, one line each

1. **Readers.** Who builds, runs, edits and checks this, and with which command? Every promised
   product (preview and final, each format, each platform) gets a named, committed command.
2. **Clean machine.** What exists at checkout? Who produces or supplies every other input, and
   how is the right version recognised?
3. **Dials.** Which values change per job? Those are parameters. Fixed ones are constants; a
   preset found by running (a seed, a tuned gain) is a constant citing the tool that found it.
4. **Repeats.** What will exist more than once (scenes, formats, stages, records, voices)? These
   become rows on one shared path, never copies.
5. **Boundaries.** What crosses a process, language or author boundary: fields, units, order,
   failure signal? What is too expensive to redo after an interruption?

## Repository

- **One active source; a trial is a revision.** No `v2`, `_old`, `backup/`, `stage3/fix/` copies:
  an experiment costs a diff, not a directory. When a variant wins, the same change deletes the
  loser and the switch that selected it.
- **The product tree and the workshop are separate.** The tree holds source, tests, the data it
  reads, pins and licences, and how to run it. Outputs, logs, caches and downloaded tools go to an
  ignored directory. A record the task asks for (report, notes, status) is written where the task
  says, off the run path; one nobody asked for goes in your reply, not in a file.
- **Every stored file has a producer or a pinned supplier.** A generated file names its generator
  and command; an outside input is pinned (version, digest, licence). Numbers made by a tool are
  data files with a schema, not literals in code. Trace one build from an empty cache.
- **One job, many launchers.** Setup, scheduling and submission call the same command a developer
  runs; that command installs nothing and schedules nothing. No path of this machine in source:
  resolve tools and fonts once, from the environment, and fail with a message.
- **Looking and checking are callers.** Stills, probes, profiling and verification import the core
  and take the case and the run directory as arguments; no debug flags inside the core, and
  importing it starts no work. Checks are one program with cases as data, not a script per
  question; it reads the artifact and asserts. A printed number is not a check.
- **Kit before fan-out.** Parallel authors first get a shared kit, one short exemplar, an example
  payload of the data contract, and the date their separate areas merge back.

## Structure

- **One sequence; a variant names only its difference.** Tiers, formats, scenes, backends: one
  table of the values that differ, read in one place, on one path. At the second instance write
  the sequence once; never copy a module to start the next one. Share identical steps only: a
  genuinely different rule stays explicit.
- **Share the operation before you add the option.** What the spec, a public signature or a test
  fixes is implemented as stated. Among private helpers, a parameter needs a second value some
  caller really sets, and a default needs a second caller. Resolve each setting in one layer, wire
  it end to end, reject unsupported values, and never accept an argument you ignore.
- **One writer completes the record; readers get what they query.** Start from the reader's field
  list (unit, order, missing-value rule) and fill defaults where the record is built. Picture and
  sound, producer and consumer, read one ordered plan.
- **State lives with its owner.** Buffers, random streams, counters and caches belong to the
  smallest job that owns them and are passed on, not rebound as module globals. A file another
  object or process can change is read inside the operation that writes it; a copy taken at
  construction is already stale.
- **Persist only for an independent reader, a retry or an audit.** There, a stage boundary is a
  file format with one command on each side. Everywhere else pass values and write nothing.
- **Determinism is an interface.** One seeded stream per independent decision; pinned threads,
  fonts and tools; a stated order wherever order changes the result. Then a second run is a test.
- **No layer that only forwards.** Keep a layer that owns state, enforces an invariant or keeps a
  contract. Inline a wrapper with one caller, a class around one instance's data, a file per noun.

## Function

- **Name a repeated operation, with its bookkeeping, and back-port it**: a multi-line sequence at
  its second use, a one-expression idiom (`clamp01`, a time axis) at its third. An append that
  must also count and clip is one function.
- **Find the last writer before computing a default.** If every caller overwrites a private
  value, require it and delete the default.
- **Pick the neutral value** (time of minus infinity, weight 0, an empty list) so ordinary
  arithmetic covers the empty case instead of a branch at every site.
- **Validate once, where every caller passes; inside, prove the bound.** A domain constraint lives
  in the public function other code imports; the command in front of it only parses arguments and
  maps that error to an exit status. Outside and persisted data are checked where they enter.
  For each value that arrives from outside, decide what one of the wrong kind does, also where
  the spec is silent; invent no limit the domain lacks. Inside, derive sizes from the
  destination, and remove an inner guard only with a stated proof of the bound, never because
  today's data misses it. Every loop that waits has an exit.
- **Comments state contracts**: units, the layout of positional data, the order random numbers are
  drawn in, why an odd line exists. Tables: one record per line under a header naming the columns.

## When changing existing code

Read the callers first and keep the codebase's conventions. Replace, do not layer: edit the
function in place, with no `_v2` beside it; add a thin adapter only where an existing contract (a
public name, a file format) requires one. Old behaviour that a requirement keeps becomes a row or
branch on the one path.

## Never trade these for size

Input validation and security; error types, messages and exit codes; output formats and public
names; specified options; stated compatibility; tests; failure paths, timeouts and the exit
status of every worker; a failed write never destroys the existing file; a branch one recorded
run did not reach (untested is not dead); pins, licences and credits; the generator of any baked
or packed asset; independent checks of the result.
Also readability: full names, the type annotations you would otherwise write, one statement per
line, lines wrapped at the project's width (100 columns if it sets none), named constants, keyword
arguments, a named function where nested lambdas would hide the order of evaluation, data in
readable form. A smaller file that needs a decoder to read is not smaller.
Also the product: what the task left to your judgement (titles, motion, sound, a helpful message)
is what its user gets, not waste.

## Before you stop: the sweep

In an existing codebase the sweep covers only what your change added or edited, and a clean state
is a fresh output directory or checkout, never deleted files.

1. List the tree. Every file is source, a test or check, data the product reads, a pin or
   licence, how to run, or a record the task asked for. Nothing a command writes; no copies.
2. For each flag, parameter and default that no spec, public signature or test fixes, look at its
   callers. One value: make it a constant.
3. Delete what you neutralized or superseded while iterating (`* 0`, `if False`, an unread
   field). Leave a small regression case for each defect you hit.
4. Call each public interface directly with a boundary value and an invalid one: a right answer
   or its own error, never a wrong answer or a foreign traceback. If it keeps a store, write
   through two handles in turn and read back both changes.
5. Run the product command in a clean state (twice if output must repeat) and each promised
   product once.
6. Unless a reply format is prescribed, end with two lines: what you left out on purpose, and
   what you did not verify.

## Patterns (read each that applies)

| Task | Guide |
|---|---|
| Starting a repository, organising a long or multi-agent project, deciding what to commit or persist | [`patterns/repository.md`](patterns/repository.md) |
| Variants, options, modes, records passed between parts, state, reproducibility | [`patterns/structure.md`](patterns/structure.md) |
| Repetition inside functions, defaults, branches, guards, tables, comments | [`patterns/functions.md`](patterns/functions.md) |
| Code that renders video, audio or images from code | [`patterns/render-pipeline.md`](patterns/render-pipeline.md) |
