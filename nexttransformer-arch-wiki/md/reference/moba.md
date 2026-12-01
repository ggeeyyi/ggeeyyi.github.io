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

- [Sparse attention](../patterns/sparse-attention.md)

## Sources

- Paper: [MoBA: Mixture of Block Attention for Long-Context LLMs](https://arxiv.org/abs/2502.13189)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/sparse.py
- Records: `results/methods/moba.json`, `results/runs/moba.json`
