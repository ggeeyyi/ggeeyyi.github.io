# Gated Slot Attention · GSA + QK-norm

> Bound q/k features before gated slot-memory addressing.

`gsa_qknorm` · family **linear** · 24 layers, FFN 6144 · 1.41 B parameters · training cost +0.365% from the anchor

## Mechanism

- 64 slots with a shared per-slot decay/write gate in both memory stages
- Per-head QK RMSNorm × 1.2, SiLU features and softmax slot addressing
- 24 layers; chunk128 FP64 recurrence with the native output normalization and shell

Two gated states map keys to 64 slots and slots to values, with per-head QK normalization before SiLU features and softmax addressing.

## Limits of this implementation

Single seed 42 with the QK-normalized common-shell adaptation. The contribution includes the result and frozen-source fingerprints. A trainable implementation for this run is not included.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6826 | 39 of 45 |
| CORE at update 46,875 | 28.17 | 40 of 45 |
| BPB against Dense Baseline | +0.0182 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9490 | 0.8848 | 0.8445 | 0.8198 | 0.8038 | 0.7890 | 0.6826 |
| Gap to Dense | +0.0481 | +0.0399 | +0.0320 | +0.0249 | +0.0213 | +0.0193 | +0.0182 |

Rank 40 at update 2,000, rank 39 at the end: **steady**. The learning-rate decay lowered BPB by 0.1064 (mean of all runs 0.1055).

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

## Design patterns

- [Linear state mixers](../patterns/linear-state-mixers.md)

## Sources

- Paper: [Gated Slot Attention for Efficient Linear-Time Sequence Modeling](https://arxiv.org/abs/2409.07146)
- Code: 
- Records: `results/methods/gsa_qknorm.json`, `results/runs/gsa_qknorm.json`
