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

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 19,983 | 4,157 | 4.8× |
| of which in the forward pass | 6,085 | 1,239 | 4.9× |
| Distinct operators | 37 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 3: backend, layers, mlp_width |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.40 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 46.6% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/deltanet_hybrid.json`), with the `fla_chunk64` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

Training throughput, step time, peak memory and utilisation are not measured yet for this method.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.17 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.56 G | 1.69 G | 0.92× |
| Cached keys and values read per decoded token at 2,048 tokens of context, MiB | 24 | 272 | 0.09× |
| Decode arithmetic added per token of context, FLOPs | 12 k | 143 k | 0.09× |
| Operator calls of a one-token forward | 6,240 | 3,694 | 1.7× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 57,616 | 0.98× | 0.036 | 4.2 |
| 8 | 71,953 | 1.04× | 0.228 | 4.8 |
| 64 | 74,893 | 1.03× | 1.750 | 9.9 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 69,348 tokens per second at 64 rows (1.03× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.80.

Decode is not measured: the method has no incremental decoder, so generation reruns the whole prefix for every new token (36 ms per token at 2,048 tokens of context on NVIDIA H20).

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [Parallelizing Linear Transformers with the Delta Rule over Sequence Length](https://arxiv.org/abs/2406.06484)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/lm.py
- Records: `results/methods/deltanet_hybrid.json`, `results/runs/deltanet_hybrid.json`
