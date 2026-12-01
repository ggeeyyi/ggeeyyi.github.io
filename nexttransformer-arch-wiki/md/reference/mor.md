# Mixture-of-Recursions · MoR

> Decide which tokens continue at each recursion boundary.

`mor` · family **looped** · 15 layers · 0.93 B parameters · training cost -0.009% from the anchor

## Mechanism

- 3 prelude + 9 core blocks × up to 3 recursions + 3 coda
- Target survival rates of 1 / 0.64 / 0.32, averaging 17.64 core-block executions
- The same threshold routing is used for training and evaluation; exited tokens stop supplying in-loop KV

The MoR adaptation in the historical native four-model experiment. All tokens enter the first recursion; two token routers determine whether each token continues into the second and third recursions.

## Limits of this implementation

Trained under the original native protocol with the historical matrix-cost estimate, rather than the operator-level cost ledger.

## Result

No audited final result under the reference protocol.

## Complexity and static cost

No per-operator cost record or admitted configuration for this method in the repository.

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

## Sources

- Paper: [Mixture-of-Recursions: Learning Dynamic Recursive Depths for Adaptive Token-Level Computation](https://arxiv.org/abs/2507.10524)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/native/model.py
- Records: `results/methods/mor.json`, `results/runs/mor.json`
