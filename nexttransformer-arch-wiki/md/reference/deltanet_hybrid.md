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

Reference hardware: **NVIDIA H200**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Value |
|---|---:|
| Training throughput, tokens per second per GPU | not measured |
| Training throughput relative to Dense Baseline, same machine | not measured |
| Median step time at the formal batch, seconds | not measured |
| Peak memory per GPU, GiB | not measured |
| Model FLOPs utilisation | not measured |
| Decode throughput, tokens per second (batch 1 and 64) | not measured |
| Prefill latency at 2,048 tokens, seconds | not measured |

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [Parallelizing Linear Transformers with the Delta Rule over Sequence Length](https://arxiv.org/abs/2406.06484)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/lm.py
- Records: `results/methods/deltanet_hybrid.json`, `results/runs/deltanet_hybrid.json`
