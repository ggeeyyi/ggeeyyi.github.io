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

## Design patterns

- [Sparse attention](../patterns/sparse-attention.md)

## Sources

- Paper: [MoBA: Mixture of Block Attention for Long-Context LLMs](https://arxiv.org/abs/2502.13189)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/sparse.py
- Records: `results/methods/moba.json`, `results/runs/moba.json`
