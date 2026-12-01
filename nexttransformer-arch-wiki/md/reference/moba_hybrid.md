# Hybrid MoBA + MHA

> Block-sparse attention, with full attention in the last three layers.

`moba_hybrid` · family **hybrid** · 25 layers, FFN 6016 · 1.45 B parameters · training cost -0.266% from the anchor

## Mechanism

- 22 MoBA layers, then 3 full-attention layers (25 layers)
- MoBA: block 128, budget 256 including the current block
- FFN 6016; native value embeddings; no burn-in or auxiliary loss

Mixture of Block Attention in the first 22 layers and full causal multi-head attention in the last three. MoBA uses 128-token blocks and a 256-token budget including the current block. Calibration kept exactly three final full-attention layers at 25 layers.

## Limits of this implementation

Single seed 42. Uses the repository's local block-attention kernels, not the upstream fused implementation; no optimized generation cache is claimed. Trained with the local MoBA kernel backend and deterministic SDPA without FlashAttention for MHA; CORE evaluation uses the reference path. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6676 | 27 of 45 |
| CORE at update 46,875 | 32.74 | 21 of 45 |
| BPB against Dense Baseline | +0.0032 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9070 | 0.8519 | 0.8179 | 0.7991 | 0.7871 | 0.7745 | 0.6676 |
| Gap to Dense | +0.0061 | +0.0070 | +0.0054 | +0.0043 | +0.0046 | +0.0047 | +0.0032 |

Rank 23 at update 2,000, rank 27 at the end: **steady**. The learning-rate decay lowered BPB by 0.1068 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 12,874 | 4,157 | 3.1× |
| of which in the forward pass | 4,204 | 1,239 | 3.4× |
| Distinct operators | 33 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 2: layers, mlp_width |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.45 B | 1.36 B | 1.1× |
| Lookup parameters (read by index, not by a matrix product) | 0.70 B, 48.5% | 0.65 B, 48.3% | +50 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/moba_hybrid.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [MoBA: Mixture of Block Attention for Long-Context LLMs](https://arxiv.org/abs/2502.13189)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/lm.py
- Records: `results/methods/moba_hybrid.json`, `results/runs/moba_hybrid.json`
