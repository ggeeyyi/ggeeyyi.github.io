# ELU-Norm

> Stabilize positive features by fixing the q/k scale.

`elu_qknorm` · family **linear** · 25 layers, FFN 6144 · 1.46 B parameters · training cost -0.431% from the anchor

## Mechanism

- RMSNorm(q, k) × 8 before φ(x) = ELU(x) + 1
- S = Σφ(k)vᵀ read as φ(q)ᵀS without a denominator
- Per-head output RMSNorm with gain; IEEE FP32 chunked attention

Per-head parameter-free RMSNorm of q and k (FP32) with a fixed temperature of 8 precedes the ELU+1 feature map. The state is read without the φ(q)ᵀz denominator and normalized by a per-head RMSNorm with a learned gain. Attention runs in IEEE FP32 so gradients stay accurate when the state is nearly rank one.

## Limits of this implementation

Uses NormAttention-style output normalization and fixed pre-feature q/k normalization without a learned affine map. The pilot used a documented post-hoc substitution for its final numerical check.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6970 | 42 of 45 |
| CORE at update 46,875 | 23.04 | 45 of 45 |
| BPB against Dense Baseline | +0.0326 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9921 | 0.9133 | 0.8696 | 0.8449 | 0.8289 | 0.8138 | 0.6970 |
| Gap to Dense | +0.0912 | +0.0684 | +0.0571 | +0.0501 | +0.0464 | +0.0441 | +0.0326 |

Rank 42 at update 2,000, rank 42 at the end: **steady**. The learning-rate decay lowered BPB by 0.1168 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 5,445 | 4,157 | 1.3× |
| of which in the forward pass | 1,444 | 1,239 | 1.2× |
| Distinct operators | 34 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 3: backend, layers, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.46 B | 1.36 B | 1.1× |
| Lookup parameters (read by index, not by a matrix product) | 0.70 B, 48.2% | 0.65 B, 48.3% | +50 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/elu_qknorm.json`), with the `fla_chunk64` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

Training throughput, step time, peak memory and utilisation are not measured yet for this method.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.16 T | 3.18 T | 0.99× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.54 G | 1.69 G | 0.91× |
| Cached keys and values read per decoded token at 2,048 tokens of context, MiB | 0 | 272 | 0.00× |
| Decode arithmetic added per token of context, FLOPs | 0 k | 143 k | 0.00× |
| Operator calls of a one-token forward | 5,636 | 3,694 | 1.5× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 48,190 | 0.82× | 0.042 | 4.3 |
| 8 | 54,739 | 0.79× | 0.299 | 5.2 |
| 64 | 56,718 | 0.78× | 2.311 | 12.7 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 53,448 tokens per second at 64 rows (0.79× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 6.73.

Decode is not measured: the method has no incremental decoder, so generation reruns the whole prefix for every new token (42 ms per token at 2,048 tokens of context on NVIDIA H20).

## Design patterns

- [Linear state mixers](../patterns/linear-state-mixers.md)

## Sources

- Paper: [Transformers are RNNs: Fast Autoregressive Transformers with Linear Attention](https://arxiv.org/abs/2006.16236)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/linear.py
- Records: `results/methods/elu_qknorm.json`, `results/runs/elu_qknorm.json`
