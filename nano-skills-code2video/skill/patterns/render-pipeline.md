# Code that renders video, audio or images

Read when the product is a film, an animation, a game replay or any artifact rendered from code.
This is the general rule set applied to the domain it was distilled from.

## Skeleton

For a film of more than a few shots. A film of a few seconds is `render.sh`, one `film.py` and one
check; grow into this layout when a second file has its own reader.

```text
run.sh             bash run.sh [tier]  ->  out/<tier>.mp4      nothing else in it
film/
  timeline.py      SHOTS and CUES: the one schedule, read by picture and sound
  frame.py         frame(t, width, height, samples) -> RGB array: pure and deterministic
  score.py         score() -> PCM, placed on CUES
  render.py        TIERS, segments, encoder: pipes frames to ffmpeg, muxes the sound
tools/             still.py, sheet.py, check.py: each imports frame() or reads out/*.mp4
data/              inputs, each generated one with its generator
```

## The picture is the product

Economy applies to the code, not to the film. What the brief leaves to you (backdrop, titles,
lighting and shadow, easing, an effect that answers each event, sound design) is what the viewer
gets: design it as richly as you would without this skill. Before the renderer, list the beats
the viewer should notice, shot by shot; after rendering, find each one in a contact sheet of the
finished film. Then write it cheaply: each effect is a row on the one schedule or a small pure
function of `t`, so adding one does not add a pass.

## Rules

1. **One frame function.** Everything visible is `frame(t)` (or `frame(i)`), a pure function of
   time and tier; a simulation hands it state or snapshots instead of being replayed from zero for
   each frame. Preview, stills, contact sheets and segments are callers of it. A debug view is a
   caller too, not a uniform in the production shader.
2. **Tiers are rows** of one table (width, height, fps, samples, quality under a header naming the
   columns), read in one place; no `if width > 1900` or `samples == 24` tests in leaf modules. Work
   in
   resolution-independent units and convert once at the edge.
3. **Every tier the brief names has a command and is run before you finish.** The cheap tier is
   the one everyone checks; the expensive one is the one that silently breaks. One deliverable
   means one row: add a preview tier only when it helps iteration.
4. **One schedule.** Shot boundaries and cue times live in one ordered table with stable keys. The
   picture reads it, the score reads it, titles read it; never retype a time in a second file.
   Derive starts from durations only where gaps and overlaps are impossible, and keep holds and
   negative starts explicit. Test: lengthen one shot and insert one cue; the next cut, the sound
   onset and the active passes all move.
5. **Segments are a function of the frame index.** Segment only when a full render costs more
   than you would redo. A worker gets a range and writes
   `seg_0007.mp4`; a finished segment is reused only if it matches the frame range, inputs, code
   and settings. Frame content never depends on the segmenting.
6. **Pipe, do not store.** Frames go straight to the encoder's stdin; write intermediate files only
   at a boundary where a retry is expensive (a simulation, a bake).
7. **Sound is a sibling stage**: `score()` writes one buffer; mux at the end without re-encoding
   the picture. A family of voices is one loop and one envelope plus the lines that differ.
8. **Reproducible by construction.** Seeded stream per decision (stars, shake, particles); encoder
   thread count pinned; fonts in the tree; no clock in the output. Rendering twice and comparing the
   decoded frames is the regression test.
9. **Checks read the film.** `tools/check.py out/final.mp4` asserts duration, frame count, peak
   level and whatever the brief fixes, and exits non-zero. Statistics printed during rendering are
   not a check, and a file that encodes is not yet a valid frame: keep a cheap check before a
   result is committed and an independent one on the delivered film. Test a domain invariant (a
   rigid panel stays rigid, a mix never clips) apart from the file.
10. **Search, then freeze.** Seed searches, look-development sweeps and alternate cuts are tools.
    The chosen values become named constants that cite the tool; the film stops taking alternatives.
11. **The run command renders.** It does not create environments, download fonts, submit jobs,
    make web encodes, posters or reports. Each of those, if wanted, is its own short command, and
    the queue script calls the same render command a developer runs.
12. **Workers fail loudly.** Check each worker's exit status and each segment's frame count, and
    publish the final file by renaming a finished temporary.

## What stays as written

The numeric core is usually tight on the first pass: in the source study shaders lost about 1%
(median) while the scripts around them lost about a quarter. Spend the effort on the tree, the
tiers and the schedule, not on squeezing the shader.
