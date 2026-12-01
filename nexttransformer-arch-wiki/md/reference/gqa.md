# Grouped-Query Attention · GQA

> Four query heads share each of three key/value heads.

`gqa` · family **others** · 26 layers, FFN 6144 · 0.74 B parameters · training cost +0.311% from the anchor

## Mechanism

- 12 query heads in 3 groups of 4; 3 key/value heads, dimension 128
- RoPE and QK RMSNorm × 1.2 on each key head, broadcast within its group
- Full causal attention in all 26 layers; no value embeddings

Full causal attention with 12 query heads grouped four to a key/value head: three key/value heads of dimension 128. It is the native attention with three key/value heads and the same shared-key normalization as MQA, trained from scratch at 26 layers and FFN 6144.

## Limits of this implementation

Three key/value heads is this project's registered choice. Trained from scratch, without uptraining from a multi-head checkpoint. Value embeddings are disabled in this family because their width follows the key/value heads; the matching multi-head control without them has not been trained. No KV-cache or decoding saving is measured. Single seed 42; trained from the frozen Others branch, not yet ported to the current code.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6714 | 33 of 45 |
| CORE at update 46,875 | 32.62 | 22 of 45 |
| BPB against Dense Baseline | +0.0070 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9129 | 0.8522 | 0.8189 | 0.8003 | 0.7876 | 0.7736 | 0.6714 |
| Gap to Dense | +0.0120 | +0.0073 | +0.0064 | +0.0055 | +0.0051 | +0.0038 | +0.0070 |

Rank 24 at update 2,000, rank 33 at the end: **fast starter**. The learning-rate decay lowered BPB by 0.1021 (mean of all runs 0.1055).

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

- [Key and value compression (GQA, MQA, MLA)](../patterns/kv-compression.md)

## Sources

- Paper: [GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints](https://arxiv.org/abs/2305.13245)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/others.py
- Records: `results/methods/gqa.json`, `results/runs/gqa.json`
