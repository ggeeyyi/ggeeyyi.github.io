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

## Design patterns

- [Weight sharing and loops](../patterns/weight-sharing-loops.md)

## Sources

- Paper: [Scaling Latent Reasoning via Looped Language Models](https://arxiv.org/abs/2510.25741)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/looped.py
- Records: `results/methods/ouro.json`, `results/runs/ouro.json`
