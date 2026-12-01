# Universal Transformer · ACT

> Let each token accumulate enough computation to halt.

`ut_act` · family **looped** · 12 layers, FFN 6144 · 0.74 B parameters · training cost -0.264% from the anchor

## Mechanism

- 3 prelude + 6 core blocks × up to 3 recursions + 3 coda
- Coordinate signals, accumulated halting mass and a final remainder
- Language-model loss plus ACT ponder cost

A causal nanochat adaptation of Universal Transformer with Adaptive Computation Time. Halting mass accumulates across recursions, intermediate states are combined, and a ponder cost regularizes computation depth.

## Limits of this implementation

The reference path computes every candidate recursion. Average exit depth does not imply lower training compute.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6866 | 41 of 45 |
| CORE at update 46,875 | 30.07 | 35 of 45 |
| BPB against Dense Baseline | +0.0222 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9167 | 0.8589 | 0.8257 | 0.8079 | 0.8010 | 0.7847 | 0.6866 |
| Gap to Dense | +0.0158 | +0.0140 | +0.0132 | +0.0130 | +0.0185 | +0.0150 | +0.0222 |

Rank 33 at update 2,000, rank 41 at the end: **fast starter**. The learning-rate decay lowered BPB by 0.0980 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,488 | 4,157 | 1.1× |
| of which in the forward pass | 1,374 | 1,239 | 1.1× |
| Distinct operators | 35 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 3: core_layers, layers, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 0.74 B | 1.36 B | 0.5× |
| Lookup parameters (read by index, not by a matrix product) | 0.35 B, 47.5% | 0.65 B, 48.3% | −302 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/ut_act.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- Paper: [Universal Transformers](https://arxiv.org/abs/1807.03819)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/looped.py
- Records: `results/methods/ut_act.json`, `results/runs/ut_act.json`
