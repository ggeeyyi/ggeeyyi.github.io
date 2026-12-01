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

## Design patterns

- [Weight sharing and loops](../patterns/weight-sharing-loops.md)

## Sources

- Paper: [Scaling up Test-Time Compute with Latent Reasoning: A Recurrent Depth Approach](https://arxiv.org/abs/2502.05171)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/looped.py
- Records: `results/methods/huginn.json`, `results/runs/huginn.json`
