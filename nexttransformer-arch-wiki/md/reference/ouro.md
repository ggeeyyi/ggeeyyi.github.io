# Ouro · LoopLM

> Train across depths, then refine the exit gate.

`ouro` · family **looped** · 9 layers, FFN 6144 · 0.61 B parameters · training cost -0.304% from the anchor

## Mechanism

- 3 prelude + 3 core blocks × up to 3 recursions; each recursion also executes 3 coda blocks and the head
- Joint objective: exit-weighted cross entropy minus 0.1 × exit entropy
- The final 1,024 updates train only the gate, continuing the same data stream and schedule

Every recursion passes through the coda and language-model head. An exit distribution weights the depth-specific losses. A final stage freezes the backbone and trains only the gate; inference exits according to cumulative halting probability.

## Limits of this implementation

The reference path evaluates all recursions. The temporal definition of adjacent-depth gate supervision must be recorded with each implementation version.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.7047 | 44 of 45 |
| CORE at update 46,875 | 27.70 | 41 of 45 |
| BPB against Dense Baseline | +0.0403 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9249 | 0.8674 | 0.8356 | 0.8197 | 0.8111 | 0.7954 | 0.7047 |
| Gap to Dense | +0.0240 | +0.0225 | +0.0231 | +0.0248 | +0.0286 | +0.0257 | +0.0403 |

Rank 37 at update 2,000, rank 44 at the end: **fast starter**. The learning-rate decay lowered BPB by 0.0907 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,024 | 4,157 | 1.0× |
| of which in the forward pass | 1,198 | 1,239 | 1.0× |
| Distinct operators | 34 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 3: core_layers, layers, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 0.61 B | 1.36 B | 0.4× |
| Lookup parameters (read by index, not by a matrix product) | 0.30 B, 49.7% | 0.65 B, 48.3% | −352 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/ouro.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- Paper: [Scaling Latent Reasoning via Looped Language Models](https://arxiv.org/abs/2510.25741)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/looped.py
- Records: `results/methods/ouro.json`, `results/runs/ouro.json`
