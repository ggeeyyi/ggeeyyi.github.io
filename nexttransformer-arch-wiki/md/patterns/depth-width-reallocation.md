# Depth and width reallocation

Status: **open (confounded)**

> Use when: testing whether the fixed compute is better spent on more, narrower layers.

## What it is
Trade FFN width for layers at equal training cost, for example 27 layers at FFN 4608 instead of 23 at 6144.

## Evidence
| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | 0.6578 | −0.0067 | 35.99 | +2.90 | 0.8069 | 4 → 3 | 1.36 B |
| [Hydra](../reference/hydra.md) | 0.6550 | −0.0095 | 37.04 | +3.94 | 0.8046 | 2 → 1 | 1.78 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Reading the evidence
- Hydra is the only formal run with this reallocation and also carries a hashed memory, so its gain cannot be
  assigned to depth.
- In one research session the 27-layer variant was behind the 23-layer one at 2,000 updates (leads of 0.0018 and
  0.0031 over the control) and level with it at 6,000 (0.7764 and 0.7763). One pair, one seed.
- Arena v1 tried a deeper layout at 2,000 updates and saw no gain.

## Not yet tried
- A clean formal pair: the same model at two depth and width settings with nothing else changed.

## Related

- [Hashed n-gram memory](hashed-ngram-memory.md)
- [Calibrate a design to the cost anchor](../recipes/calibrate-to-the-cost-anchor.md)
- [The learning-rate decay reorders close candidates](../pitfalls/anneal-reorders.md)
