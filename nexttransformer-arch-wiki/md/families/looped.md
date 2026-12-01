# Family: looped

8 methods, 5 with an audited final result. Best: [Fixed Recursive](../reference/fixed_recursive.md) at 0.6757 BPB (rank 36) and CORE 32.45.

- **Start:** on average 6.0 ranks worse at the end than at update 2,000.
- **Decay gain:** 0.0907 to 0.1687 BPB (all runs: mean 0.1055).

## Members

| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Fixed Recursive](../reference/fixed_recursive.md) | 0.6757 | +0.0112 | 32.45 | −0.65 | 0.8173 | 22 → 36 | 0.93 B |
| [Universal Transformer · ACT](../reference/ut_act.md) | 0.6866 | +0.0222 | 30.07 | −3.03 | 0.8257 | 33 → 41 | 0.74 B |
| [Huginn · Recurrent-depth](../reference/huginn.md) | 0.7009 | +0.0364 | 27.26 | −5.84 | 0.8722 | 43 → 43 | 0.87 B |
| [Ouro · LoopLM](../reference/ouro.md) | 0.7047 | +0.0403 | 27.70 | −5.40 | 0.8356 | 37 → 44 | 0.61 B |
| [DeepLoop](../reference/deeploop.md) | 0.7145 | +0.0500 | 25.45 | −7.64 | 0.9250 | 44 → 45 | 0.74 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

Without an audited final: [Circle Loop](../reference/circle.md), [LoopFormer-Fixed2](../reference/loopformer.md), [Mixture-of-Recursions · MoR](../reference/mor.md).

## Design patterns that draw on this family

- [Weight sharing and loops](../patterns/weight-sharing-loops.md)
