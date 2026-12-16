# Structure: one path, and only what varies

Read when the task has variants, options or modes, when parts hand records or state to each other,
or when results must repeat.

## 1. One path; variants are rows

```python
# Before: the preview is a fork of the product
if args.preview:
    frames = render_preview(scene)                 # a copy of render() with fewer samples
    encode(frames, 960, 540, 30, crf=20, out="out/preview.mp4")
else:
    frames = render(scene)
    encode(frames, 1920, 1080, 60, crf=14, out="out/final.mp4")

# After: tiers are rows, read once, on one path
TIERS = {              # width height fps samples crf
    "preview": (960, 540, 30, 2, 20),
    "final": (1920, 1080, 60, 16, 14),
}

def main(tier):
    width, height, fps, samples, crf = TIERS[tier]
    frames = (frame(i / fps, width, height, samples) for i in range(round(DURATION * fps)))
    encode(frames, width, height, fps, crf, out=f"out/{tier}.mp4")
```

- At the **second** instance of a pipeline (a second scene, format, backend, instrument), write
  the pipeline once and make the instances data: constants plus the one function that really
  differs.
  Never copy a module to start the next one, and if a loader supports includes, the second file
  includes.
- One switch per variant, not per property: collect a variant's values in one block, so adding a
  property never adds another `if variant ==` ladder.
- When one consumer must stay on old behaviour, freeze a named parameter set for the same function,
  not a copy of the source.

**Check.** Write the verbs of two variants side by side and underline the first difference in
inputs, order or stopping condition. Can the caller name just that difference?
**Limit.** Share the identical steps only. Keep a genuinely different rule explicit (eight
refinement rounds where the others use nine), and do not force a client to pass a dummy callback
so that it fits the shared sequence.

## 2. Share the operation before you add the option

First drafts generalize controls early and still repeat the work behind them: a constant geometry
argument forwarded through every layer, beside upload code pasted once per object. Start from
the narrow operation the existing callers already share; add a parameter when a caller needs a
second value.

An option or default the spec or task names is implemented, with or without a local caller. For
private helpers whose callers are all known, review each `def f(..., x=default)` against its
callers:

| Callers | Do |
|---|---|
| none pass `x` | delete the parameter |
| all pass the same value | make it a constant |
| all pass a value, values differ | make it required; the default was a false statement |
| some pass, some rely on the default | keep both |

A value is set in one layer. If the run script passes every flag, the CLI repeats the defaults and
the function signature repeats them again, two of the three will go stale. A parameter is wired
from the command line to the place that uses it, or it is not offered; a program never accepts an
argument it ignores, and it rejects an unsupported value before work starts. The values the product
ships with are what the code does when called bare.

**Check.** Name the second supported value and what selects it. Distinguish a guaranteed constant,
a tuned preset and a run outcome (a chosen seed proves nothing about other seeds).
**Limit.** When you fix an option, follow it through every reader in both directions: a width
flag the renderer ignores and a sample count that reaches a deleted uniform are worse than the
option.

## 3. Looking is a caller, not a mode

Every way the author looked at the work tends to become a flag in the main program (`--stills`,
`--strip`, `--probe`, `PROF=1`, a debug view in the production shader). Expose one core call and
write each look as a few lines that import it:

```python
# tools/still.py - one frame as an image
from film import frame, TIERS
width, height, _, samples, _ = TIERS["preview"]
write_png(sys.argv[2], frame(float(sys.argv[1]), width, height, samples))
```

Importing the core starts no work and writes no files; smoke-test that with a bare `import`.

A check is a sibling program that reads the artifact and fails loudly:

```python
# tools/check.py out/film.mp4
info = probe(sys.argv[1])
assert info.frames == round(DURATION * info.fps), info.frames
assert peak(sys.argv[1]) < 0.98, "audio clips"
```

Moving the check out of the generator is the lesson; deleting it is not.

## 4. Records and schedules

- **The writer completes the record.** Defaults are filled where the record is built, once. A reader
  full of `event.get("x", 0)` means the contract was never fixed.
- **Emit from the reader's field list.** Write the reader's accesses first; fields, events and
  statistics nobody reads are not written. A worker that needs two columns of a ten-column plan
  gets a checked two-column projection; the full record stays with planning and audit.
- **Label every exported field** with its reader, unit and missing-value rule, and say who
  guarantees order, count and identity.
- **One schedule, every reader.** When picture and sound (or client and server, code and docs) must
  agree on times, both read one table; neither retypes it.

```python
CUES = [            # start_s  kind      strength
    (2.00, "impact", 1.0),
    (3.75, "impact", 0.6),
]
# frame(t) flashes on CUES; score() places a hit on the same CUES
```

- **Convert at the boundary.** Call sites speak one representation (seconds, linear colour, one
  coordinate system); the primitive converts once. Write an artifact in its consumer's language
  instead of keeping a translator in the run path.

## 5. Determinism is an interface

- One seeded stream per purpose (`rng("stars")`, `rng("camera-shake")`), so removing a feature does
  not shift every later draw. A cache must not change how many numbers are drawn.
- Pin what the result depends on: thread counts of encoders and BLAS, fonts (in the tree), tool
  versions; no clock, hostname or dict order in outputs.
- Where float summation order or draw order matters, say so in a comment at that line. Extracting a
  helper or hoisting a loop must keep the order of draws; selecting two populations and then
  perturbing both draws differently from two select-and-perturb calls.
- Then "run it twice and compare" is the cheapest regression test you have.

## 6. State lives with its owner; no layer that only forwards

- Bind working state (a buffer, a random stream, a counter, the previous result) to the smallest
  job or operation that owns it, set it up there and pass on only what changes. Sketch two calls in
  one process and circle anything the second could inherit from the first.
- Do not rebind module globals to save arguments: that hides who owns the mixer or the generator.
  Say when a returned view or reused buffer expires.
- A store on disk can change behind an object that loaded it. Read it inside the operation that
  writes it (load, change, save as one step), or detect the change and report a conflict. Loading
  once in the constructor and saving that copy later silently drops what another handle wrote.
  Test: two handles on one file, one write through each, then read back both.
- Keep a layer that owns state, enforces an invariant, keeps a contract or isolates an effect.
  Inline one that only forwards: a wrapper with one caller, a factory or registry around something
  that exists once, a file per noun. Write those when the second caller or reader exists.
- A dispatcher should not list its implementations' private fields; let each producer return what a
  generic operation must touch.
