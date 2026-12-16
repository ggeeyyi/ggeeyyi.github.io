# Functions: repetition, defaults, branches, guards, tables, comments

Read when writing or editing function bodies. In the source study the code on surviving paths
shrank about 12% (median), part of it by losing behaviour. The moves below are the part worth
copying.

## 1. Name a repeated operation, and back-port it

The idioms that get pasted are the ones that feel too small to name. Name a multi-line sequence at
its second use and a one-expression idiom at its third; a helper used twice in a small program is
often not worth its definition.

```python
# Before: typed 11 times in one module, 8 times in the next
n = int(dur * SR); t = np.arange(n) / SR
gain = smooth(ramp(now, a, b))                 # 35 times

# After
def axis(duration):
    return np.arange(int(duration * SR)) / SR

def step(now, start, end):
    return smooth(ramp(now, start, end))
```

- When an API is about to be called dozens of times with the same trailing arguments (drawing calls,
  event appends, uniform sets), write the three-line wrapper before the fortieth call.
- A record pushed from ten places gets a constructor, and the constructor owns the bookkeeping
  that must happen together: the count, the clip, the capacity check before the write.
- A family of generators (voices, effects, exporters) is the shared loop and the shared envelope
  first, then each member as the lines that differ.
- When you write the helper, replace the earlier copies too. The common failure is fixing only the
  newest one.
- Build a deterministic template once, when its inputs are stable, and apply per-instance
  transforms separately (one wave crest reused 390 times); keep the order of random draws.
- A helper returns the small thing; placing it (mixing into a bus, positioning on a canvas) is the
  caller's job.
- Bind the current row or shared quantity once, in the shape the next operation uses (`row =
  grid[i]`,
  one broadcast instead of three channel expressions). Keep separate names for distinct physical
  quantities even where one nested expression would be shorter.

**Check.** Mark everything that must happen together when one item is added. Can a caller forget a
field, a clip, an increment or a reset? Run the operation in your head at capacity.

## 2. Pick the neutral value

Choose the empty case so that ordinary arithmetic gives the right answer, and the branch is never
written.

```python
# Before: every decay checks "has anything happened yet?"
level = 0.0 if last_hit is None else math.exp(-(t - last_hit) * 6)

# After: before the first hit, the last hit was infinitely long ago
last_hit = -math.inf                      # neutral: exp(-inf) == 0
level = math.exp(-(t - last_hit) * 6)
```

Check the neutral value against every operation that consumes it, and test the first real element
and the empty input.

## 3. Find the last writer before computing a default

```python
# Before: a side vector is computed for every route, then all eight routes supply their own
side = normalize(cross(up, forward))            # dead on arrival
for route in ROUTES: place(route, side=route.side)

# After: the value is required, the default computation is gone
for route in ROUTES: place(route, side=route.side)
```

For each fallback, handler or initial value, find a legal call that reaches it, its last writer and
the first read before something replaces it. Work that every caller overwrites, a filter that is
vetoed for its whole interval, a field cleared before anyone reads it: delete at the source.

**Limit.** An expression nobody reads may still have an effect (it advances a random stream, it
creates the objects a later stage finds). Make that effect explicit before removing the value.

## 4. Branches choose values; the work is written once

```python
# Before
if kind == "csv": write(path + ".csv", to_csv(rows))
elif kind == "json": write(path + ".json", to_json(rows))

# After
encode = {"csv": to_csv, "json": to_json}[kind]      # kind was validated where it entered
write(f"{path}.{kind}", encode(rows))
```

## 5. Sweep the residue of iteration

Tuning leaves fossils that cost every later reader as much as live code. Check that a neutral
term has no effect of its own (a swell multiplied by zero may still advance a random stream), then
remove them in the edit that decides: `x * 0`, `+ 0.0`, `if False`, an empty `pass` branch,
identical `if`/`else` arms, a
variable assigned twice, a loop over one element, an unused import, uniform, field or function, a
flag fixed at one value, a fallback to something already superseded.

## 6. Validate once, where every caller passes; inside, prove the bound

- **Every public interface is a boundary**: a command, a file reader, a network reply, and each
  exported function of a library. Put a domain constraint once, in the function other code can
  import, so every caller passes it; the command in front only parses its arguments and maps that
  error to an exit status. Two validators for one rule drift apart.
  Reject what would give a wrong answer or a foreign traceback: for each value that arrives from
  outside, decide what one of the wrong kind, shape or range does. Report through the
  interface's documented error (an exception type, an exit status). Include what the spec forgot
  to mention; do not invent limits the domain does not have, and remember that empty is often valid.
- **Between your own writer and reader, do not re-validate**: no coercion of every field, no
  `try/except` around every event. Fix the contract instead (section 4 of the structure guide).
- **Inside, derive the bound from the destination** (`n = min(len(out), len(tail)); out[:n] +=
  tail[:n]` for a tail that may be trimmed; an error before writing for a record that may not), or
  state the proof where the size is fixed (`# 29 + 19 wake points fit the 48 slots`). Remove an
  inner guard only with such a proof, never because today's data does not reach it:
  moving the last cue 0.2 s later must not overrun the track.
- **Every loop that waits or retries has an exit**, and a worker's failure is checked, not slept
  through.
- A guard that exists because something once went wrong says so in one line (`# x264 picks a thread
  count per machine; pinned so two runs match`).

**Check.** Call each exported function and the command directly with a boundary value and an
invalid one. Try zero items, one item, one past capacity and an input that never succeeds. Point to
a proof, a clipped view or a specific error for each.

## 7. Tables and comments

```python
SHOTS = [   # name      start_s  length_s  camera
    ("approach",  0.0,     4.0,      "dolly"),
    ("impact",    4.0,     1.5,      "locked"),
]
```

One record per line under a header naming the columns; exempt such tables from one-item-per-line
formatting. The header is part of the interface.

Comments worth their tokens: units, the layout of positional data, the order random numbers are
drawn in, the reason an odd line exists, the tool that produced a constant. Not worth them: a
restatement of the next line, section banners, the history of the file.

## 8. Denser is not smaller

Verified rewrites also did the following, and each one passed only because a single fixed command
was the judge. Do not copy them:

- stripping comments that state contracts; packing several statements on a line; shortening names;
- letting a line run past the project's width; nesting lambdas until the order of evaluation is
  hidden;
- dropping the type annotations the code would otherwise carry;
- folding named constants into arithmetic; replacing keyword arguments by positional ones;
- re-encoding readable data into strings that need a private decoder;
- deleting a branch because one recorded run did not reach it (a fixed trace is not a
  specification);
- deleting range clamps and input checks; flattening a class into rebinding globals;
- hard-coding one machine's paths; leaving a flag the program now ignores;
- dropping the lockfile, the licence or the digest list of the inputs; shipping a packed asset
  without its generator; deleting the independent check together with the code it checked.
