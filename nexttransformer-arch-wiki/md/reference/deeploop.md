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

- [Weight sharing and loops](../patterns/weight-sharing-loops.md)

## Sources

- Paper: [DeepLoop · v2](https://arxiv.org/abs/2607.13491v2)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/looped.py
- Records: `results/methods/deeploop.json`, `results/runs/deeploop.json`
