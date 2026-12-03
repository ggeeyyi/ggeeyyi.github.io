# Universal Transformer · ACT

> Let each token accumulate enough computation to halt.

`ut_act` · family **looped** · 12 layers, FFN 6144 · 0.74 B parameters · training cost -0.264% from the anchor

## Mechanism

- 3 prelude + 6 core blocks × up to 3 recursions + 3 coda
- Coordinate signals, accumulated halting mass and a final remainder
- Language-model loss plus ACT ponder cost

A causal nanochat adaptation of Universal Transformer with Adaptive Computation Time. Halting mass accumulates across recursions, intermediate states are combined, and a ponder cost regularizes computation depth.

## Limits of this implementation

The reference path computes every candidate recursion. Average exit depth does not imply lower training compute.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6866 | 41 of 45 |
| CORE at update 46,875 | 30.07 | 35 of 45 |
| BPB against Dense Baseline | +0.0222 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9167 | 0.8589 | 0.8257 | 0.8079 | 0.8010 | 0.7847 | 0.6866 |
| Gap to Dense | +0.0158 | +0.0140 | +0.0132 | +0.0130 | +0.0185 | +0.0150 | +0.0222 |

Rank 33 at update 2,000, rank 41 at the end: **fast starter**. The learning-rate decay lowered BPB by 0.0980 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,488 | 4,157 | 1.1× |
| of which in the forward pass | 1,374 | 1,239 | 1.1× |
| Distinct operators | 35 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 3: core_layers, layers, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 0.74 B | 1.36 B | 0.5× |
| Lookup parameters (read by index, not by a matrix product) | 0.35 B, 47.5% | 0.65 B, 48.3% | −302 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/ut_act.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 16,501 | 18,570 |
| Training throughput relative to Dense Baseline, same job | 0.76 | 0.73 |
| Median time per update, seconds | 7.94 | 7.06 |
| Peak memory per GPU, GiB | 72.0 | 59.4 |
| Model FLOPs utilisation | 52.0% | 58.5% |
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
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 4,198 | 3,710 | 1.1× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 46,359 | 0.79× | 0.044 | 2.3 |
| 8 | 54,473 | 0.78× | 0.301 | 3.1 |
| 64 | 56,771 | 0.78× | 2.309 | 9.7 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 53,442 tokens per second at 64 rows (0.79× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 6.17.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 13.1 | 1.28× | 2,200 |
| 8 | 13.2 | 1.28× | 2,200 |
| 64 | 13.3 | 1.26× | 2,200 |

With a cache to read, 64 rows are estimated at 19 ms per token at 2,048 tokens of context and 36 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 44 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `CausalSelfAttention.forward` | 60% | shared model code |
| `ReferenceLM._block` | 14% | shared model code |
| `Block.forward` | 10% | shared model code |
| `MLP.forward` | 9% | shared model code |
| `ReferenceLM._loop_hidden` | 4% | shared model code |

## Design patterns

- [Weight sharing and loops](../patterns/weight-sharing-loops.md)

## Sources

- Paper: [Universal Transformers](https://arxiv.org/abs/1807.03819)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/looped.py
- Records: `results/methods/ut_act.json`, `results/runs/ut_act.json`
