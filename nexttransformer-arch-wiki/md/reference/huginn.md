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

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

Training throughput, step time, peak memory and utilisation are not measured yet for this method.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 4.12 T | 3.18 T | 1.30× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 2.07 G | 1.69 G | 1.22× |
| Cached keys and values read per decoded token at 2,048 tokens of context, MiB | 161 | 272 | 0.59× |
| Decode arithmetic added per token of context, FLOPs | 50 k | 143 k | 0.35× |
| Operator calls of a one-token forward | 5,332 | 3,694 | 1.4× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 36,892 | 0.63× | 0.056 | 2.7 |
| 8 | 42,608 | 0.61× | 0.385 | 3.4 |
| 64 | 44,300 | 0.61× | 2.959 | 9.1 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 42,283 tokens per second at 64 rows (0.63× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 2.38.

Decode is not measured: the method has no incremental decoder, so generation reruns the whole prefix for every new token (56 ms per token at 2,048 tokens of context on NVIDIA H20).

## Design patterns

- [Weight sharing and loops](../patterns/weight-sharing-loops.md)

## Sources

- Paper: [Scaling up Test-Time Compute with Latent Reasoning: A Recurrent Depth Approach](https://arxiv.org/abs/2502.05171)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/looped.py
- Records: `results/methods/huginn.json`, `results/runs/huginn.json`
