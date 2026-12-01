# SSSL

> Short, short, short, long. The historical reference.

`sssl` · family **others** · 24 layers, FFN 6144 · 1.38 B parameters · training cost +0.000% from the anchor

## Mechanism

- 24 independent blocks, each with its own parameters
- Native SSSL window schedule, ending with a long-window layer
- A common data budget and evaluation protocol

The existing nanochat d24 model uses an SSSL schedule: three local-attention layers followed by one full causal layer, with a final long-window layer. Its historical runs, checkpoints and cost definitions are preserved. It is distinct from the planned all-layer full-attention Dense Baseline.

## Limits of this implementation

Historical SSSL measurements are not results for the new full-attention Dense Baseline. The reference ledger and historical matrix estimate also use different accounting rules.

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

- Paper: [nanochat · GPT d24 implementation](https://github.com/karpathy/nanochat/tree/92d63d4e8bb4df75c3b71618f31ddde2378b2bcd)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/native/model.py
- Records: `results/methods/sssl.json`, `results/runs/sssl.json`
