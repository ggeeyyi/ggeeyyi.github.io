# DeepSeek Sparse Attention · DSA

> Score historical tokens, then attend to the selected keys.

`dsa` · family **sparse** · 22 layers, FFN 6400 · 1.32 B parameters · training cost +0.474% from the anchor

## Mechanism

- A 4 × 128 indexer, 64-dimensional partial RoPE and signed head weights
- Gather attention over a causal top-256 token selection
- The first 512 updates use dense burn-in and an internal attention teacher

A multi-head ReLU indexer scores historical tokens and selects a causal top-256 set for attention. The adaptation transfers the selection mechanism without importing the complete DeepSeek MLA, MoE or FP8 system.

## Limits of this implementation

A from-scratch native-MHA adaptation. Indexer, teacher and auxiliary backward paths all contribute to training cost.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6652 | 21 of 45 |
| CORE at update 46,875 | 31.77 | 27 of 45 |
| BPB against Dense Baseline | +0.0007 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9024 | 0.8444 | 0.8130 | 0.7957 | 0.7845 | 0.7706 | 0.6652 |
| Gap to Dense | +0.0015 | −0.0005 | +0.0005 | +0.0009 | +0.0020 | +0.0009 | +0.0007 |

Rank 19 at update 2,000, rank 21 at the end: **steady**. The learning-rate decay lowered BPB by 0.1054 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 77,464 | 4,157 | 18.6× |
| of which in the forward pass | 41,290 | 1,239 | 33.3× |
| Distinct operators | 39 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 3: layers, mlp_width, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.32 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.60 B, 45.9% | 0.65 B, 48.3% | −50 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/dsa.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- Paper: [DeepSeek-V3.2-Exp · DeepSeek Sparse Attention](https://github.com/deepseek-ai/DeepSeek-V3.2-Exp/blob/87e509a2e5a100d221c97df52c6e8be7835f0057/DeepSeek_V3_2.pdf)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/sparse.py
- Records: `results/methods/dsa.json`, `results/runs/dsa.json`
