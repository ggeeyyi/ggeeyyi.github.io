# Depth attention residual

Status: **heavily explored**

> Use when: you need the strongest known trunk, or a control for a change to the residual wiring.

## What it is
Each sublayer reads a learned softmax mixture over the embedding and earlier block outputs instead of one residual
stream. The pseudo-queries start at zero. Block AttnRes groups blocks into depth sources; Full AttnRes makes every block
its own source; MSAR uses several streams with temporal context.

## Cost profile
Training cost stays within the anchor at 23 layers and FFN 6144; the depth read adds few parameters.

## Evidence
| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Standard Residual](../reference/residual_standard.md) | 0.6712 | +0.0068 | 31.95 | −1.14 | 0.8234 | 31 → 31 | 1.36 B |
| [Block Attention Residuals · AttnRes](../reference/attnres.md) | 0.6602 | −0.0042 | 34.00 | +0.90 | 0.8107 | 11 → 8 | 1.36 B |
| [MSAR](../reference/msar.md) | 0.6583 | −0.0062 | 36.75 | +3.65 | 0.8101 | 8 → 5 | 1.36 B |
| [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | 0.6578 | −0.0067 | 35.99 | +2.90 | 0.8069 | 4 → 3 | 1.36 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Reading the evidence
- Against its control, Standard Residual, Block AttnRes lowers final BPB by 0.0110 and raises CORE by 2.05.
- MSAR has the second-highest CORE of all runs (36.75) with a BPB 0.0005 behind AttnRes-Canon.
- All 223 candidates of the first six Arena v2 research sessions kept this trunk. Further gains on it have been
  0.003 BPB or less.

## Combines with
- Local convolution mixing (Canon layers): the pair is AttnRes-Canon, the reference the v2 sessions built on.
- A hashed n-gram memory read as one more depth source (Hydra).

## Not yet tried
- This wiring with a linear, hybrid or sparse mixer. Every run on this trunk uses full softmax attention.
- A formal run of Full AttnRes without Canon layers, to separate the two changes.
- Any change to the depth read itself. Four published variants report gains over AttnRes (a multi-head read, a
  separate route for values, routing per-sublayer changes, low-rank keys); none has been run here. See the
  literature page.

## Related

- [Multi-stream residual (hyper-connections)](multi-stream-residual.md)
- [Local convolution mixing (Canon layers, ShortConv)](local-convolution-mixing.md)
- [Hashed n-gram memory](hashed-ngram-memory.md)
- [A small gap at 2,000 updates is close to a coin flip](../pitfalls/small-early-gaps.md)
- [Literature: attention over depth and dense connections](../literature/depth-attention.md)
