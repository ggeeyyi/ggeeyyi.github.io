# Mixture of Block Attention · MoBA

> Select blocks by query, attend within them by token.

`moba` · family **sparse** · 25 layers, FFN 6144 · 1.46 B parameters · training cost +0.024% from the anchor

## Mechanism

- KV context is partitioned into 128-token blocks for query-dependent selection
- The 256-token budget includes the mandatory current block
- Token-level attention over the selected set, trained with the common language-model objective

Each query scores pooled keys for each attention head. Historical blocks compete for top-k selection; the current block is always retained with strict causal attention. No additional teacher objective is introduced.

## Limits of this implementation

The reference uses an independent gather implementation rather than the official fused kernel. Theoretical sparsity alone does not establish measured speed.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6714 | 32 of 45 |
| CORE at update 46,875 | 31.04 | 32 of 45 |
| BPB against Dense Baseline | +0.0069 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9262 | 0.8622 | 0.8257 | 0.8073 | 0.7931 | 0.7802 | 0.6714 |
| Gap to Dense | +0.0253 | +0.0173 | +0.0132 | +0.0124 | +0.0106 | +0.0105 | +0.0069 |

Rank 32 at update 2,000, rank 32 at the end: **steady**. The learning-rate decay lowered BPB by 0.1088 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 14,020 | 4,157 | 3.4× |
| of which in the forward pass | 4,594 | 1,239 | 3.7× |
| Distinct operators | 32 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 2: layers, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.46 B | 1.36 B | 1.1× |
| Lookup parameters (read by index, not by a matrix product) | 0.70 B, 48.2% | 0.65 B, 48.3% | +50 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/moba.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 19,232 | 22,270 |
| Training throughput relative to Dense Baseline, same job | 0.88 | 0.88 |
| Median time per update, seconds | 6.82 | 5.89 |
| Peak memory per GPU, GiB | 83.0 | 71.1 |
| Model FLOPs utilisation | 60.7% | 70.3% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128. Sparse attention ran on the kernel backend, as in the formal run.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.17 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.56 G | 1.70 G | 0.92× |
| KV/index cache stored at 2,048 tokens of context, MiB | 301 | 276 | 1.09× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 29 | 276 | 0.11× |
| Growth of KV/index cache read per token of context | 0.6 KiB | 138.0 KiB | 0.004× |
| Decode arithmetic added per token of context, FLOPs | 1 k | 143 k | 0.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 7,052 | 3,710 | 1.9× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 34,512 | 0.59× | 0.059 | 4.3 |
| 8 | 57,645 | 0.83× | 0.284 | 5.1 |
| 64 | 61,358 | 0.84× | 2.136 | 11.3 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 57,512 tokens per second at 64 rows (0.85× the Dense Baseline). The faster of the two sparse execution paths is shown where both ran. Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 8.00.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 31.8 | 3.10× | 4,436 |
| 8 | 32.0 | 3.11× | 4,436 |
| 64 | 49.3 | 4.67× | 4,436 |

With a cache to read, 64 rows are estimated at 49 ms per token at 2,048 tokens of context and 49 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 59 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `SparseMixer._projections` | 33% | shared model code |
| `block_indices` | 24% | shared model code |
| `SparseMixer.forward` | 19% | shared model code |
| `ReferenceLM._block` | 7% | shared model code |
| `Block.forward` | 6% | shared model code |

## Design patterns

- [Sparse attention](../patterns/sparse-attention.md)

## Sources

- Paper: [MoBA: Mixture of Block Attention for Long-Context LLMs](https://arxiv.org/abs/2502.13189)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/sparse.py
- Records: `results/methods/moba.json`, `results/runs/moba.json`
