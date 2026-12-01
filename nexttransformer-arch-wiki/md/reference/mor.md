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

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

Training throughput, step time, peak memory and utilisation are not measured for this method: it has no admitted configuration in the repository.

## Inference cost

Not traced: the repository has no admitted configuration for this method.

## Sources

- Paper: [Mixture-of-Recursions: Learning Dynamic Recursive Depths for Adaptive Token-Level Computation](https://arxiv.org/abs/2507.10524)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/native/model.py
- Records: `results/methods/mor.json`, `results/runs/mor.json`
