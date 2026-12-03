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

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 22,448 | 24,461 |
| Training throughput relative to Dense Baseline, same job | 1.03 | 0.96 |
| Median time per update, seconds | 5.84 | 5.36 |
| Peak memory per GPU, GiB | 79.3 | 67.4 |
| Model FLOPs utilisation | 71.1% | 77.4% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.19 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.72 G | 1.70 G | 1.01× |
| KV/index cache stored at 2,048 tokens of context, MiB | 26 | 276 | 0.09× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 26 | 276 | 0.09× |
| Growth of KV/index cache read per token of context | 13.0 KiB | 138.0 KiB | 0.094× |
| Decode arithmetic added per token of context, FLOPs | 162 k | 143 k | 1.13× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 3,798 | 3,710 | 1.0× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 61,479 | 1.05× | 0.033 | 2.8 |
| 8 | 72,792 | 1.05× | 0.225 | 3.6 |
| 64 | 76,093 | 1.05× | 1.723 | 9.5 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 70,360 tokens per second at 64 rows (1.04× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.79.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 10.6 | 1.03× | 1,681 |
| 8 | 10.6 | 1.03× | 1,681 |
| 64 | 10.7 | 1.01× | 1,681 |

With a cache to read, 64 rows are estimated at 11 ms per token at 2,048 tokens of context and 17 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 33 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `QKNormMLA.forward` | 62% | the method's plugin |
| `LatentAttentionLM._block` | 13% | shared model code |
| `Block.forward` | 12% | shared model code |
| `MLP.forward` | 11% | shared model code |

## Design patterns

- [Key and value compression (GQA, MQA, MLA)](../patterns/kv-compression.md)

## Sources

- Paper: [DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model](https://arxiv.org/abs/2405.04434)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/mla_nope_qknorm/__init__.py
- Records: `results/methods/mla_nope_qknorm.json`, `results/runs/mla_nope_qknorm.json`
