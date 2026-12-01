# DeepLoop

> Stabilize shared depth through normalization and scaling.

`deeploop` · family **looped** · 12 layers, FFN 6144 · 0.74 B parameters · training cost -0.254% from the anchor

## Mechanism

- 12 shared blocks × 2 recursions, with no separate prelude or coda
- Inner and outer RMSNorm with residual scaling α = √(2N)
- Initialization gain β = 1/√(8N) for V/O and both feed-forward matrices

Twelve shared blocks execute twice with DeepLoop α/β scaling. Because sharing, residual parameterization and normalization change together, paired controls are needed to distinguish their effects.

## Limits of this implementation

Scaling the native Value Embeddings is an adaptation. Normalization controls should be reported separately.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.7145 | 45 of 45 |
| CORE at update 46,875 | 25.45 | 44 of 45 |
| BPB against Dense Baseline | +0.0500 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9479 | 0.9172 | 0.9250 | 0.8807 | 0.8540 | 0.8453 | 0.7145 |
| Gap to Dense | +0.0470 | +0.0723 | +0.1125 | +0.0858 | +0.0715 | +0.0755 | +0.0500 |

Rank 44 at update 2,000, rank 45 at the end: **steady**. The learning-rate decay lowered BPB by 0.1308 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Design patterns

- [Weight sharing and loops](../patterns/weight-sharing-loops.md)

## Sources

- Paper: [DeepLoop · v2](https://arxiv.org/abs/2607.13491v2)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/looped.py
- Records: `results/methods/deeploop.json`, `results/runs/deeploop.json`
