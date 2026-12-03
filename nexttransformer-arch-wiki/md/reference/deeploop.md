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

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,807 | 4,157 | 1.2× |
| of which in the forward pass | 1,505 | 1,239 | 1.2× |
| Distinct operators | 32 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 5: core_layers, layers, post_layers, pre_layers, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 0.74 B | 1.36 B | 0.5× |
| Lookup parameters (read by index, not by a matrix product) | 0.35 B, 47.5% | 0.65 B, 48.3% | −302 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/deeploop.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 17,014 | 18,746 |
| Training throughput relative to Dense Baseline, same job | 0.78 | 0.74 |
| Median time per update, seconds | 7.70 | 6.99 |
| Peak memory per GPU, GiB | 72.7 | 60.1 |
| Model FLOPs utilisation | 53.6% | 59.0% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.17 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.59 G | 1.70 G | 0.94× |
| KV/index cache stored at 2,048 tokens of context, MiB | 126 | 276 | 0.46× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 126 | 276 | 0.46× |
| Growth of KV/index cache read per token of context | 36.0 KiB | 138.0 KiB | 0.261× |
| Decode arithmetic added per token of context, FLOPs | 37 k | 143 k | 0.26× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 4,026 | 3,710 | 1.1× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 48,380 | 0.83× | 0.042 | 2.3 |
| 8 | 56,103 | 0.81× | 0.292 | 3.0 |
| 64 | 58,486 | 0.80× | 2.241 | 9.3 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 55,033 tokens per second at 64 rows (0.82× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.72.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 11.6 | 1.13× | 1,973 |
| 8 | 12.0 | 1.16× | 1,973 |
| 64 | 12.1 | 1.15× | 1,973 |

With a cache to read, 64 rows are estimated at 19 ms per token at 2,048 tokens of context and 36 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 42 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `CausalSelfAttention.forward` | 62% | shared model code |
| `DeepLoopBlock.forward` | 21% | shared model code |
| `MLP.forward` | 10% | shared model code |
| `ReferenceLM._block` | 5% | shared model code |

## Design patterns

- [Weight sharing and loops](../patterns/weight-sharing-loops.md)

## Sources

- Paper: [DeepLoop · v2](https://arxiv.org/abs/2607.13491v2)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/looped.py
- Records: `results/methods/deeploop.json`, `results/runs/deeploop.json`
