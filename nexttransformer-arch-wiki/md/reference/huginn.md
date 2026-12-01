# Huginn · Recurrent-depth

> Reinject the input. Sample depth. Truncate the gradient.

`huginn` · family **looped** · 14 layers, FFN 6528 · 0.87 B parameters · training cost -0.502% from the anchor

## Mechanism

- 3 prelude + 8 core blocks × 1–4 sampled recursions + 3 coda; 3 recursions at evaluation
- Keyed random sampling makes row-level initial noise and update-level depth reproducible
- Concatenated input injection, sandwich RMSNorm and backpropagation through the final 2 recursions

Each recursion reads both the evolving latent state and a fixed input representation. Training samples recurrent depth and backpropagates through the final recursions; earlier forward-only recursions still count toward training cost.

## Limits of this implementation

A common-backbone adaptation. The registered truncated distribution averages 2.6503467 recursions, not its mean parameter of 3.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.7009 | 43 of 45 |
| CORE at update 46,875 | 27.26 | 43 of 45 |
| BPB against Dense Baseline | +0.0364 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9652 | 0.9046 | 0.8722 | 0.8462 | 0.8293 | 0.8696 | 0.7009 |
| Gap to Dense | +0.0642 | +0.0597 | +0.0597 | +0.0514 | +0.0469 | +0.0998 | +0.0364 |

Rank 43 at update 2,000, rank 43 at the end: **steady**. The learning-rate decay lowered BPB by 0.1687 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 5,804 | 4,157 | 1.4× |
| of which in the forward pass | 2,429 | 1,239 | 2.0× |
| Distinct operators | 32 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 5: core_layers, layers, max_loops, mlp_width, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 0.87 B | 1.36 B | 0.6× |
| Lookup parameters (read by index, not by a matrix product) | 0.40 B, 46.3% | 0.65 B, 48.3% | −252 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/huginn.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- Paper: [Scaling up Test-Time Compute with Latent Reasoning: A Recurrent Depth Approach](https://arxiv.org/abs/2502.05171)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/looped.py
- Records: `results/methods/huginn.json`, `results/runs/huginn.json`
