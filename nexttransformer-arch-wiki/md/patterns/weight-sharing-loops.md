# Weight sharing and loops

Status: **explored, behind on BPB**

> Use when: parameter count matters. Not competitive on BPB at equal training compute.

## What it is
A block or group of blocks is applied several times, with or without adaptive halting.

## Evidence
| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Dense Baseline](../reference/dense_full.md) | 0.6645 | +0.0000 | 33.10 | +0.00 | 0.8125 | 17 → 17 | 1.36 B |
| [Fixed Recursive](../reference/fixed_recursive.md) | 0.6757 | +0.0112 | 32.45 | −0.65 | 0.8173 | 22 → 36 | 0.93 B |
| [Universal Transformer · ACT](../reference/ut_act.md) | 0.6866 | +0.0222 | 30.07 | −3.03 | 0.8257 | 33 → 41 | 0.74 B |
| [Huginn · Recurrent-depth](../reference/huginn.md) | 0.7009 | +0.0364 | 27.26 | −5.84 | 0.8722 | 43 → 43 | 0.87 B |
| [Ouro · LoopLM](../reference/ouro.md) | 0.7047 | +0.0403 | 27.70 | −5.40 | 0.8356 | 37 → 44 | 0.61 B |
| [DeepLoop](../reference/deeploop.md) | 0.7145 | +0.0500 | 25.45 | −7.64 | 0.9250 | 44 → 45 | 0.74 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Reading the evidence
- All are 0.011 BPB or more behind Dense. Fixed Recursive reaches CORE 32.45 with 0.93 billion parameters, against
  33.10 with 1.36 billion for Dense.
- The gain from the learning-rate decay varies most in this family (0.09 to 0.17 BPB), so early readings are the
  least reliable here.
- Papers on looped models report gains at equal parameters or equal test-time compute. None in the literature page
  shows one at equal training FLOPs, which is what this protocol fixes.

## Not yet tried
- Looping each layer in turn instead of the whole stack or a core.
- Looping only the mixer and applying the FFN once.
- A small per-loop adapter (relaxed sharing).

## Related

- [The learning-rate decay reorders close candidates](../pitfalls/anneal-reorders.md)
- [Literature: looped and weight-shared models](../literature/looped.md)
