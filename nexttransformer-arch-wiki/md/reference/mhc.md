# Manifold-Constrained Hyper-Connections · mHC

> Hyper-connections whose stream mixing is kept close to doubly stochastic.

`mhc` · family **residual** · 23 layers, FFN 6016 · 1.35 B parameters · training cost +0.042% from the anchor

## Mechanism

- Flattened 4×1536 stream with parameter-free RMSNorm and one 6144×24 projection for read, write and mixing logits
- Read = σ, write = 2σ; residual mixing = 20 log-space Sinkhorn-Knopp normalizations (rows sum to one, columns approximately)
- 23 full-attention layers, FFN 6016, value embeddings; coefficients in at least FP32

mHC with four streams on the full-attention shell: a single projection of the flattened 4×1536 stream produces the read, write and residual-mixing logits; the read and write gates are sigmoids, and the residual mixing matrix is projected toward the doubly stochastic manifold with 20 Sinkhorn-Knopp iterations computed in log space. Calibration narrowed the FFN to 6016 to stay within the shared budget.

## Limits of this implementation

Single seed 42. Compare with Standard Residual, accounting for the narrower FFN (6016 vs 6144). The run switched to log-space Sinkhorn at update 31,500 after a non-finite gradient. Twenty Sinkhorn iterations approximate doubly stochastic mixing.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6589 | 6 of 45 |
| CORE at update 46,875 | 35.33 | 6 of 45 |
| BPB against Dense Baseline | −0.0056 | |
| BPB against Standard Residual | −0.0123 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9096 | 0.8462 | 0.8103 | 0.7887 | 0.7744 | 0.7604 | 0.6589 |
| Gap to Dense | +0.0087 | +0.0013 | −0.0022 | −0.0062 | −0.0081 | −0.0093 | −0.0056 |

Rank 10 at update 2,000, rank 6 at the end: **steady**. The learning-rate decay lowered BPB by 0.1015 (mean of all runs 0.1055).

## Design patterns

- [Multi-stream residual (hyper-connections)](../patterns/multi-stream-residual.md)

## Sources

- Paper: [mHC: Manifold-Constrained Hyper-Connections](https://arxiv.org/abs/2512.24880)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/residual.py
- Records: `results/methods/mhc.json`, `results/runs/mhc.json`
