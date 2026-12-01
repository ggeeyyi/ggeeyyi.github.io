# Hybrid DeltaNet + MHA

> DeltaNet everywhere except two full-attention layers.

`deltanet_hybrid` · family **hybrid** · 24 layers, FFN 6400 · 1.40 B parameters · training cost +0.063% from the anchor

## Mechanism

- 24 layers: full causal MHA at layers 2 and 13, DeltaNet elsewhere
- DeltaNet with chunked delta-rule training; linear state resets at packed rows
- FFN 6400; one joint next-token stage, no auxiliary loss

The DeltaNet global-hybrid layout: full causal multi-head attention at layers 2 and 13 of 24, DeltaNet in the other 22 layers. DeltaNet reuses the linear family's projections, causal convolution, beta, q/k normalization and output normalization, trained with FLA's chunked delta rule. Native MHA, ReLU² FFN, smear, backout and residual/x0 coefficients are retained.

## Limits of this implementation

Single seed 42. The native-MHA adaptation of the paper's global hybrid, not its separate local-MQA variant. Trained with FLA chunked DeltaNet and deterministic SDPA without FlashAttention for MHA. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6703 | 29 of 45 |
| CORE at update 46,875 | 29.90 | 36 of 45 |
| BPB against Dense Baseline | +0.0059 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9309 | 0.8675 | 0.8302 | 0.8062 | 0.7908 | 0.7765 | 0.6703 |
| Gap to Dense | +0.0300 | +0.0227 | +0.0177 | +0.0113 | +0.0083 | +0.0067 | +0.0059 |

Rank 36 at update 2,000, rank 29 at the end: **slow starter**. The learning-rate decay lowered BPB by 0.1061 (mean of all runs 0.1055).

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [Parallelizing Linear Transformers with the Delta Rule over Sequence Length](https://arxiv.org/abs/2406.06484)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/lm.py
- Records: `results/methods/deltanet_hybrid.json`, `results/runs/deltanet_hybrid.json`
