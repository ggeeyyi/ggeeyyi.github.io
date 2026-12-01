# Qwen Sparse Attention · QSA

> Compress micro-blocks before selecting historical context.

`qsa` · family **sparse** · 23 layers, FFN 6144 · 1.38 B parameters · training cost +0.020% from the anchor

## Mechanism

- Four-token key pooling, followed by RMSNorm and partial RoPE
- Up to 64 complete blocks within a 256-token selection budget
- Cross-head normalized, max-pooled teacher targets with KL supervision on selected blocks

Four-token key blocks are pooled for indexer scoring. Attention selects fully visible historical blocks and retains the unfinished tail. Only the QSA mixer is transferred, without the original system’s hybrid layers or additional training recipe.

## Limits of this implementation

Excludes the GDN/QSA hybrid, MoE, gated residuals, MTP and 256K continued pretraining. The tail can add up to 3 tokens.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6681 | 28 of 45 |
| CORE at update 46,875 | 29.82 | 37 of 45 |
| BPB against Dense Baseline | +0.0036 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 1.8247 | 0.9902 | 0.9393 | 0.9123 | 0.8108 | 0.7824 | 0.6681 |
| Gap to Dense | +0.9237 | +0.1453 | +0.1268 | +0.1174 | +0.0283 | +0.0126 | +0.0036 |

Rank 45 at update 2,000, rank 28 at the end: **slow starter**. The learning-rate decay lowered BPB by 0.1143 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 68,603 | 4,157 | 16.5× |
| of which in the forward pass | 40,431 | 1,239 | 32.6× |
| Distinct operators | 38 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 1: window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.38 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 47.5% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/qsa.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- Paper: [Qwen3.8-Next technical report · §2.1.2 QSA](https://arxiv.org/html/2608.30320v1#S2.SS1.SSS2)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/sparse.py
- Records: `results/methods/qsa.json`, `results/runs/qsa.json`
