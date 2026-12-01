# RetNet · Retention

> Retain memory across several decay timescales.

`retnet` · family **linear** · 23 layers, FFN 6144 · 1.41 B parameters · training cost -0.906% from the anchor

## Mechanism

- Head-specific fixed decay rates for the retention state
- Rotary positional structure and an output gate
- Per-head RMSNorm; trained with FLA chunk kernels with FP32 state

Different attention heads use different fixed decay rates. Retention state and positional structure preserve historical information. Per-head RMSNorm replaces the paper’s GroupNorm to fit the common backbone.

## Limits of this implementation

Normalization differs from the original paper, so this is a native adaptation. An efficient generation cache is not provided.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6797 | 38 of 45 |
| CORE at update 46,875 | 29.36 | 38 of 45 |
| BPB against Dense Baseline | +0.0152 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9387 | 0.8768 | 0.8381 | 0.8148 | 0.7989 | 0.7835 | 0.6797 |
| Gap to Dense | +0.0378 | +0.0319 | +0.0256 | +0.0200 | +0.0164 | +0.0138 | +0.0152 |

Rank 38 at update 2,000, rank 38 at the end: **steady**. The learning-rate decay lowered BPB by 0.1038 (mean of all runs 0.1055).

## Design patterns

- [Linear state mixers](../patterns/linear-state-mixers.md)

## Sources

- Paper: [Retentive Network: A Successor to Transformer for Large Language Models](https://arxiv.org/abs/2307.08621)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/linear.py
- Records: `results/methods/retnet.json`, `results/runs/retnet.json`
