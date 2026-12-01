# MLA-NoPE + QK-norm

> Latent attention without rotary positions; order comes only from the causal mask.

`mla_nope_qknorm` · family **others** · 26 layers, FFN 6144 · 0.74 B parameters · training cost +0.282% from the anchor

## Mechanism

- Query latent rank 768; key/value latent rank 256; no RoPE key
- 12 heads: QK content 128, value 128, scale 128^-1/2
- Per-head QK RMSNorm × 1.2; full causal attention in 26 layers

The same latent ranks, heads and value width as MLA, but the 128-dimensional query and key content carries no rotary part and there is no shared RoPE key, so positions enter only through causal masking. The per-head QK RMSNorm with gain 1.2 acts on the content queries and keys.

## Limits of this implementation

A control for MLA's decoupled RoPE, not a published model. The QK normalization departs from DeepSeek-V2. Latent-cache decoding is not implemented, so no KV-cache saving is claimed. Value embeddings are disabled, and the matching multi-head control without them has not been trained. Single seed 42.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6830 | 40 of 45 |
| CORE at update 46,875 | 27.65 | 42 of 45 |
| BPB against Dense Baseline | +0.0185 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9604 | 0.8878 | 0.8497 | 0.8264 | 0.8115 | 0.7943 | 0.6830 |
| Gap to Dense | +0.0595 | +0.0429 | +0.0372 | +0.0316 | +0.0290 | +0.0246 | +0.0185 |

Rank 41 at update 2,000, rank 40 at the end: **steady**. The learning-rate decay lowered BPB by 0.1113 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,586 | 4,157 | 1.1× |
| of which in the forward pass | 1,251 | 1,239 | 1.0× |
| Distinct operators | 32 | 32 |  |
| Plugin source, code lines | 77 | built in |  |
| Settings changed from Dense Baseline | 1: layers |  |  |
| Declared plugin options | 5 |  |  |
| Parameters | 0.74 B | 1.36 B | 0.5× |
| Lookup parameters (read by index, not by a matrix product) | 0.05 B, 6.8% | 0.65 B, 48.3% | −604 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/mla-qknorm-20261130/mla_nope_qknorm.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- Paper: [DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model](https://arxiv.org/abs/2405.04434)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/mla_nope_qknorm/__init__.py
- Records: `results/methods/mla_nope_qknorm.json`, `results/runs/mla_nope_qknorm.json`
