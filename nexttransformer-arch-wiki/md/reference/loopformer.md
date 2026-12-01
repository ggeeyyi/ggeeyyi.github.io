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

- Paper: [LoopFormer: Elastic-Depth Looped Transformers for Latent Reasoning via Shortcut Modulation](https://arxiv.org/abs/2602.11451)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/native/model.py
- Records: `results/methods/loopformer.json`, `results/runs/loopformer.json`
