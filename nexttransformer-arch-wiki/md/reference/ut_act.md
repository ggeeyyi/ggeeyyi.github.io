# Universal Transformer · ACT

> Let each token accumulate enough computation to halt.

`ut_act` · family **looped** · 12 layers, FFN 6144 · 0.74 B parameters · training cost -0.264% from the anchor

## Mechanism

- 3 prelude + 6 core blocks × up to 3 recursions + 3 coda
- Coordinate signals, accumulated halting mass and a final remainder
- Language-model loss plus ACT ponder cost

A causal nanochat adaptation of Universal Transformer with Adaptive Computation Time. Halting mass accumulates across recursions, intermediate states are combined, and a ponder cost regularizes computation depth.

## Limits of this implementation

The reference path computes every candidate recursion. Average exit depth does not imply lower training compute.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6866 | 41 of 45 |
| CORE at update 46,875 | 30.07 | 35 of 45 |
| BPB against Dense Baseline | +0.0222 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9167 | 0.8589 | 0.8257 | 0.8079 | 0.8010 | 0.7847 | 0.6866 |
| Gap to Dense | +0.0158 | +0.0140 | +0.0132 | +0.0130 | +0.0185 | +0.0150 | +0.0222 |

Rank 33 at update 2,000, rank 41 at the end: **fast starter**. The learning-rate decay lowered BPB by 0.0980 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Design patterns

- [Weight sharing and loops](../patterns/weight-sharing-loops.md)

## Sources

- Paper: [Universal Transformers](https://arxiv.org/abs/1807.03819)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/looped.py
- Records: `results/methods/ut_act.json`, `results/runs/ut_act.json`
