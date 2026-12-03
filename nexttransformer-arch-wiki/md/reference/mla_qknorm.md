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

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 21,777 | 23,868 |
| Training throughput relative to Dense Baseline, same job | 1.00 | 0.94 |
| Median time per update, seconds | 6.02 | 5.49 |
| Peak memory per GPU, GiB | 80.6 | 68.7 |
| Model FLOPs utilisation | 68.7% | 75.3% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.18 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.72 G | 1.70 G | 1.01× |
| KV/index cache stored at 2,048 tokens of context, MiB | 32 | 276 | 0.12× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 32 | 276 | 0.12× |
| Growth of KV/index cache read per token of context | 16.2 KiB | 138.0 KiB | 0.118× |
| Decode arithmetic added per token of context, FLOPs | 162 k | 143 k | 1.13× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 5,098 | 3,710 | 1.4× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 57,217 | 0.98× | 0.036 | 2.8 |
| 8 | 68,958 | 0.99× | 0.238 | 3.6 |
| 64 | 72,262 | 0.99× | 1.814 | 9.5 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 66,955 tokens per second at 64 rows (0.99× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 8.22.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 12.8 | 1.25× | 2,394 |
| 8 | 13.0 | 1.26× | 2,394 |
| 64 | 13.1 | 1.24× | 2,394 |

With a cache to read, 64 rows are estimated at 13 ms per token at 2,048 tokens of context and 19 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 36 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `QKNormMLA.forward` | 72% | the method's plugin |
| `LatentAttentionLM._block` | 10% | shared model code |
| `Block.forward` | 9% | shared model code |
| `MLP.forward` | 8% | shared model code |

## Design patterns

- [Key and value compression (GQA, MQA, MLA)](../patterns/kv-compression.md)

## Sources

- Paper: [DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model](https://arxiv.org/abs/2405.04434)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/mla_qknorm/__init__.py
- Records: `results/methods/mla_qknorm.json`, `results/runs/mla_qknorm.json`
