# Multi-Query Attention · MQA

> All twelve query heads share one key head and one value head.

`mqa` · family **others** · 27 layers, FFN 6016 · 0.74 B parameters · training cost -0.185% from the anchor

## Mechanism

- 12 query heads, 1 key/value head, dimension 128
- RoPE and QK RMSNorm × 1.2 on the shared key, broadcast to every query head
- Full causal attention in all 27 layers; no value embeddings

Every layer keeps full causal attention with 12 query heads of dimension 128, but projects a single key/value head that every query reads. RoPE, the parameter-free QK RMSNorm and the ×1.2 scale act on the shared key once; the fused kernel broadcasts it, so the shared projections receive the sum of the query heads' gradients. Calibrated to 27 layers at FFN 6016 to fit the shared budget.

## Limits of this implementation

Trained from scratch, not uptrained from a multi-head checkpoint. Value embeddings are disabled in this family because their width follows the key/value heads; the matching multi-head control without them has not been trained, so a gap to Dense cannot be attributed to key/value sharing alone. Attention arithmetic is charged per query head, and no KV-cache or decoding saving is measured. Single seed 42; trained from the frozen Others branch, not yet ported to the current code.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6743 | 35 of 45 |
| CORE at update 46,875 | 31.96 | 25 of 45 |
| BPB against Dense Baseline | +0.0099 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9174 | 0.8549 | 0.8212 | 0.8023 | 0.7898 | 0.7760 | 0.6743 |
| Gap to Dense | +0.0165 | +0.0100 | +0.0087 | +0.0075 | +0.0073 | +0.0063 | +0.0099 |

Rank 25 at update 2,000, rank 35 at the end: **fast starter**. The learning-rate decay lowered BPB by 0.1017 (mean of all runs 0.1055).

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

- Paper: [Fast Transformer Decoding: One Write-Head is All You Need](https://arxiv.org/abs/1911.02150)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/others.py
- Records: `results/methods/mqa.json`, `results/runs/mqa.json`
