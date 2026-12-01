# Fixed Recursive

> Isolate weight sharing, without routing or conditioning.

`fixed_recursive` · family **looped** · 15 layers, FFN 6144 · 0.93 B parameters · training cost -0.200% from the anchor

## Mechanism

- 3 prelude + 9 core blocks × 2 recursions + 3 coda
- The shared core and its Value Embeddings are reused together
- Full backpropagation through time with language-model loss only

A shared-core control baseline. Every token traverses the same core twice, isolating the effect of parameter sharing and providing a control for the additional mechanisms used by adaptive looped models.

## Limits of this implementation

A project control baseline, rather than a full reproduction of an individual Recursive Transformers paper.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6757 | 36 of 45 |
| CORE at update 46,875 | 32.45 | 24 of 45 |
| BPB against Dense Baseline | +0.0112 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9042 | 0.8477 | 0.8173 | 0.8005 | 0.7900 | 0.7765 | 0.6757 |
| Gap to Dense | +0.0033 | +0.0028 | +0.0048 | +0.0056 | +0.0075 | +0.0068 | +0.0112 |

Rank 22 at update 2,000, rank 36 at the end: **fast starter**. The learning-rate decay lowered BPB by 0.1008 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,283 | 4,157 | 1.0× |
| of which in the forward pass | 1,289 | 1,239 | 1.0× |
| Distinct operators | 32 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 2: layers, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 0.93 B | 1.36 B | 0.7× |
| Lookup parameters (read by index, not by a matrix product) | 0.45 B, 48.8% | 0.65 B, 48.3% | −201 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/fixed_recursive.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- Fixed Recursive · shared-core control baseline
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/looped.py
- Records: `results/methods/fixed_recursive.json`, `results/runs/fixed_recursive.json`
