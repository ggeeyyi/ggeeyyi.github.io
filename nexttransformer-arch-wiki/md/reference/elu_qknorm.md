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

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 17,817 | 18,879 |
| Training throughput relative to Dense Baseline, same job | 0.81 | 0.74 |
| Median time per update, seconds | 7.36 | 6.94 |
| Peak memory per GPU, GiB | 90.0 | 84.1 |
| Model FLOPs utilisation | 56.0% | 59.3% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 8 micro-batches of 8 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128. It ran out of memory at 16 rows per micro-batch.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.16 T | 3.18 T | 0.99× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.54 G | 1.70 G | 0.91× |
| KV/index cache stored at 2,048 tokens of context, MiB | 0 | 276 | 0.00× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 0 | 276 | 0.00× |
| Growth of KV/index cache read per token of context | 0.0 KiB | 138.0 KiB | 0.000× |
| Fixed recurrent / conv state per row, MiB | 18.8 | 0.0 | – |
| Decode arithmetic added per token of context, FLOPs | 0 k | 143 k | 0.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 5,652 | 3,710 | 1.5× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 48,190 | 0.82× | 0.042 | 4.3 |
| 8 | 54,739 | 0.79× | 0.299 | 5.2 |
| 64 | 56,718 | 0.78× | 2.311 | 12.7 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 53,448 tokens per second at 64 rows (0.79× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 6.73.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 21.5 | 2.09× | 2,861 |
| 8 | 21.9 | 2.13× | 2,936 |
| 64 | 22.2 | 2.11× | 2,936 |

The table runs this method's chunk kernel on one token. On the reference backend a one-token forward is one step of the recurrence, which is what a decoder would run: 14.2 ms per token (1.41× the Dense Baseline). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 42 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `LinearMixer.forward` | 40% | shared model code |
| `_elu_numerator` | 21% | shared model code |
| `ReferenceLM._block` | 9% | shared model code |
| `Block.forward` | 8% | shared model code |
| `forward` | 7% | shared model code |

## Design patterns

- [Linear state mixers](../patterns/linear-state-mixers.md)

## Sources

- Paper: [Transformers are RNNs: Fast Autoregressive Transformers with Linear Attention](https://arxiv.org/abs/2006.16236)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/linear.py
- Records: `results/methods/elu_qknorm.json`, `results/runs/elu_qknorm.json`
