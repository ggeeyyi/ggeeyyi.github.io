# LoopFormer-Fixed2

> Condition shared computation on time and step size.

`loopformer` · family **looped** · 15 layers · 1.02 B parameters · training cost +0.011% from the anchor

## Mechanism

- 3 prelude + 9 core blocks × 2 recursions + 3 coda, for 24 block executions
- Time t = 0 or 1/2, with step size dt = 1/2
- FP32 conditional RMSNorm, 0.5 × tanh offsets and a separate low-learning-rate AdamW group

A fixed-two-recursion adaptation from the historical native experiment. Time and step-size conditioning modulate the shared core’s input and residual update. FP32 normalization and bounded modulation limit amplification.

## Limits of this implementation

No short paths, teacher or consistency objective. This Fixed2 adaptation is not the paper’s complete elastic-depth recipe.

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

- Paper: [LoopFormer: Elastic-Depth Looped Transformers for Latent Reasoning via Shortcut Modulation](https://arxiv.org/abs/2602.11451)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/native/model.py
- Records: `results/methods/loopformer.json`, `results/runs/loopformer.json`
