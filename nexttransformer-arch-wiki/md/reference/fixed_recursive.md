# Fixed Recursive

> Isolate weight sharing, without routing or conditioning.

`fixed_recursive` · family **looped** · 15 layers, FFN 6144 · 0.93 B parameters · training cost -0.200% from the anchor

## Mechanism

- 3 prelude + 9 core blocks × 2 recursions + 3 coda
- The shared core and its Value Embeddings are reused together
- Full backpropagation through time with language-model loss only

A shared-core control baseline. Every token traverses the same core twice, isolating the effect of parameter sharing and providing a control for the additional mechanisms used by adaptive looped models.

## Limits of this implementation

A project control baseline, rather than a full reproduction of an individual Recursive Transformers paper.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6757 | 36 of 45 |
| CORE at update 46,875 | 32.45 | 24 of 45 |
| BPB against Dense Baseline | +0.0112 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9042 | 0.8477 | 0.8173 | 0.8005 | 0.7900 | 0.7765 | 0.6757 |
| Gap to Dense | +0.0033 | +0.0028 | +0.0048 | +0.0056 | +0.0075 | +0.0068 | +0.0112 |

Rank 22 at update 2,000, rank 36 at the end: **fast starter**. The learning-rate decay lowered BPB by 0.1008 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,283 | 4,157 | 1.0× |
| of which in the forward pass | 1,289 | 1,239 | 1.0× |
| Distinct operators | 32 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 2: layers, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 0.93 B | 1.36 B | 0.7× |
| Lookup parameters (read by index, not by a matrix product) | 0.45 B, 48.8% | 0.65 B, 48.3% | −201 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/fixed_recursive.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 16,808 | 18,949 |
| Training throughput relative to Dense Baseline, same job | 0.77 | 0.75 |
| Median time per update, seconds | 7.80 | 6.92 |
| Peak memory per GPU, GiB | 72.2 | 59.8 |
| Model FLOPs utilisation | 53.0% | 59.7% |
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
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 3,858 | 3,710 | 1.0× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 47,617 | 0.81× | 0.043 | 2.8 |
| 8 | 55,185 | 0.79× | 0.297 | 3.5 |
| 64 | 57,478 | 0.79× | 2.280 | 9.8 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 54,135 tokens per second at 64 rows (0.80× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.35.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 10.9 | 1.06× | 1,997 |
| 8 | 11.0 | 1.08× | 1,997 |
| 64 | 11.3 | 1.07× | 1,997 |

With a cache to read, 64 rows are estimated at 19 ms per token at 2,048 tokens of context and 36 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 43 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `CausalSelfAttention.forward` | 65% | shared model code |
| `ReferenceLM._block` | 12% | shared model code |
| `Block.forward` | 11% | shared model code |
| `MLP.forward` | 10% | shared model code |

## Design patterns

- [Weight sharing and loops](../patterns/weight-sharing-loops.md)

## Sources

- Fixed Recursive · shared-core control baseline
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/looped.py
- Records: `results/methods/fixed_recursive.json`, `results/runs/fixed_recursive.json`
