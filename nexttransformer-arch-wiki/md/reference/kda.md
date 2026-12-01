# Kimi Delta Attention · KDA

> Apply fine-grained forgetting before delta correction.

`kda` · family **linear** · 23 layers, FFN 6144 · 1.41 B parameters · training cost +0.429% from the anchor

## Mechanism

- Feature-wise state decay followed by a delta update
- Causal convolution of width 4, Q/K L2 normalization, β and a learned decay bias
- Trained with FLA chunk kernels (chunk 64) and a fused causal convolution; FP64 recurrent oracle checks

Feature-wise decay first updates the memory, then a delta rule corrects the decayed state. The adaptation transfers only the KDA mixer, without the complete Kimi Linear hybrid architecture or MoE.

## Limits of this implementation

The KDA mixer only, without Kimi Linear's MLA layers or MoE. The repository keeps constant 0/−3 gate initialization rather than Kimi's. The published formal run is the restarted KDA v2; a generation state cache is not implemented.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6644 | 16 of 45 |
| CORE at update 46,875 | 31.06 | 31 of 45 |
| BPB against Dense Baseline | −0.0001 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9270 | 0.8608 | 0.8214 | 0.7968 | 0.7797 | 0.7639 | 0.6644 |
| Gap to Dense | +0.0261 | +0.0159 | +0.0089 | +0.0020 | −0.0027 | −0.0059 | −0.0001 |

Rank 26 at update 2,000, rank 16 at the end: **slow starter**. The learning-rate decay lowered BPB by 0.0995 (mean of all runs 0.1055).

## Design patterns

- [Linear state mixers](../patterns/linear-state-mixers.md)

## Sources

- Paper: [Kimi Linear: An Expressive, Efficient Attention Architecture](https://arxiv.org/abs/2510.26692)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/linear.py
- Records: `results/methods/kda.json`, `results/runs/kda.json`
