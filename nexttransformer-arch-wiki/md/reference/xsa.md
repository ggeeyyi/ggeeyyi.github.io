# XSA · Exclusive Self Attention

> Project each attention output orthogonal to its current effective value.

`xsa` · family **others** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.067% from the anchor

## Mechanism

- Causal softmax includes self; per-head z = y - dot(y, normalize(v)) normalize(v)
- Projection uses the effective attention value, with FP32 arithmetic for half-precision inputs
- No added parameters; shared RoPE, QK normalization, value embeddings and optimizer

Exclusive Self Attention (paper Equation 2 and Algorithm 1) after ordinary full causal attention. Each head projects the attention output orthogonal to its own current-token effective value, including gated value embeddings. The self key remains in softmax. Retains RoPE and the shared QK normalization, scaling, residual shell and optimizer. No added parameters or custom kernel.

## Limits of this implementation

Single seed 42; fixed-compute mechanism adaptation, not the source model's complete training recipe. CORE left truncation removes BOS and affects SQuAD interpretation; only original protocol scores are published. The 64-rank execution layout is registered in the run audit.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6641 | 15 of 45 |
| CORE at update 46,875 | 31.73 | 28 of 45 |
| BPB against Dense Baseline | −0.0004 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9018 | 0.8449 | 0.8116 | 0.7932 | 0.7818 | 0.7696 | 0.6641 |
| Gap to Dense | +0.0009 | +0.0000 | −0.0009 | −0.0017 | −0.0007 | −0.0001 | −0.0004 |

Rank 14 at update 2,000, rank 15 at the end: **steady**. The learning-rate decay lowered BPB by 0.1055 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,732 | 4,157 | 1.1× |
| of which in the forward pass | 1,400 | 1,239 | 1.1× |
| Distinct operators | 32 | 32 |  |
| Plugin source, code lines | 52 | built in |  |
| Settings changed from Dense Baseline | 0 |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.3% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/xsa-20261114/xsa.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 20,187 | 21,790 |
| Training throughput relative to Dense Baseline, same job | 0.93 | 0.86 |
| Median time per update, seconds | 6.49 | 6.02 |
| Peak memory per GPU, GiB | 90.2 | 78.3 |
| Model FLOPs utilisation | 63.8% | 68.8% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.18 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.70 G | 1.70 G | 1.00× |
| KV/index cache stored at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| Growth of KV/index cache read per token of context | 138.0 KiB | 138.0 KiB | 1.000× |
| Decode arithmetic added per token of context, FLOPs | 143 k | 143 k | 1.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 3,940 | 3,710 | 1.1× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 54,705 | 0.93× | 0.037 | 4.0 |
| 8 | 64,420 | 0.93× | 0.254 | 4.8 |
| 64 | 67,298 | 0.93× | 1.948 | 11.4 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 62,772 tokens per second at 64 rows (0.93× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.57.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 13.3 | 1.30× | 2,174 |
| 8 | 13.4 | 1.30× | 2,174 |
| 64 | 13.6 | 1.29× | 2,174 |

With a cache to read, 64 rows are estimated at 31 ms per token at 2,048 tokens of context and 97 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 37 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `ExclusiveSelfAttention.forward` | 61% | the method's plugin |
| `ReferenceLM._block` | 12% | shared model code |
| `Block.forward` | 11% | shared model code |
| `MLP.forward` | 9% | shared model code |
| `exclusive_projection` | 6% | the method's plugin |

## Sources

- Paper: [Exclusive Self Attention](https://arxiv.org/abs/2603.09078v1)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/xsa/__init__.py
- Records: `results/methods/xsa.json`, `results/runs/xsa.json`
