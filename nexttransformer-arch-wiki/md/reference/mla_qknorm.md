# Multi-head Latent Attention · MLA + QK-norm

> Compress keys and values into a 256-dimensional latent, then normalize q and k.

`mla_qknorm` · family **others** · 26 layers, FFN 6144 · 0.74 B parameters · training cost -0.042% from the anchor

## Mechanism

- Query latent rank 768; joint key/value latent rank 256 plus one shared RoPE key
- 12 heads: QK content 64 + RoPE 64, value 128, reconstructed explicitly
- Per-head QK RMSNorm × 1.2 after RoPE; full causal attention in 26 layers

Queries pass through a rank-768 latent. One joint down-projection gives a rank-256 key/value latent and a single RoPE key shared by all heads; per-head content keys and values are reconstructed from the latent, as in DeepSeek-V2. The native shell's per-head QK RMSNorm with gain 1.2 then acts on every reconstructed query and key after RoPE, bounding each logit by 1.44·√128 ≈ 16.3, the same bound as in MHA, MQA and GQA.

## Limits of this implementation

The QK normalization departs from DeepSeek-V2, which has none, and stops the key up-projection from being absorbed into the query; value absorption and the latent are unchanged. Latent-cache decoding is not implemented, so no KV-cache saving is claimed. Value embeddings are disabled, and the matching multi-head control without them has not been trained. Single seed 42.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6732 | 34 of 45 |
| CORE at update 46,875 | 32.53 | 23 of 45 |
| BPB against Dense Baseline | +0.0088 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9236 | 0.8624 | 0.8285 | 0.8103 | 0.7961 | 0.7808 | 0.6732 |
| Gap to Dense | +0.0227 | +0.0175 | +0.0160 | +0.0154 | +0.0136 | +0.0111 | +0.0088 |

Rank 35 at update 2,000, rank 34 at the end: **steady**. The learning-rate decay lowered BPB by 0.1075 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 5,392 | 4,157 | 1.3× |
| of which in the forward pass | 1,615 | 1,239 | 1.3× |
| Distinct operators | 32 | 32 |  |
| Plugin source, code lines | 77 | built in |  |
| Settings changed from Dense Baseline | 1: layers |  |  |
| Declared plugin options | 5 |  |  |
| Parameters | 0.74 B | 1.36 B | 0.5× |
| Lookup parameters (read by index, not by a matrix product) | 0.05 B, 6.8% | 0.65 B, 48.3% | −604 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/mla-qknorm-20261130/mla_qknorm.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/mla_qknorm/__init__.py
- Records: `results/methods/mla_qknorm.json`, `results/runs/mla_qknorm.json`
