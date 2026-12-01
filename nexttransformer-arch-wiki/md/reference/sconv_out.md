# Static ShortConv · MLP output

> Static local mixing on K/V and attention/MLP branch outputs, without AttnRes.

`sconv_out` · family **others** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.127% from the anchor

## Mechanism

- Kernel-four static per-channel filters: S(x) = x + DWConv(x), with zero-initialized taps
- K before RoPE/QK norm; V before value embeddings; branch convolutions after output projections
- No AttnRes, dynamic filters, extra activation or added attention gate

Full-attention Dense with four identity-initialized causal depthwise convolutions per layer. K/V convolutions follow their projections; output convolutions follow the attention and MLP down projections. Retains ordinary residuals, RoPE, QK normalization, value embeddings, squared ReLU and the shared optimizer.

## Limits of this implementation

Fixed-budget placement adaptation, not a reproduction of the complete Inkling or Marin recipe. Packed rows reset convolution state; BOS within a row does not. Full-sequence training/evaluation only; incremental KV-cache decoding is unsupported. Single formal run at seed 42.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6623 | 11 of 45 |
| CORE at update 46,875 | 34.53 | 9 of 45 |
| BPB against Dense Baseline | −0.0022 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.8977 | 0.8412 | 0.8097 | 0.7902 | 0.7774 | 0.7643 | 0.6623 |
| Gap to Dense | −0.0032 | −0.0036 | −0.0028 | −0.0047 | −0.0051 | −0.0054 | −0.0022 |

Rank 7 at update 2,000, rank 11 at the end: **steady**. The learning-rate decay lowered BPB by 0.1020 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 6,273 | 4,157 | 1.5× |
| of which in the forward pass | 1,423 | 1,239 | 1.1× |
| Distinct operators | 34 | 32 |  |
| Plugin source, code lines | 77 | built in |  |
| Settings changed from Dense Baseline | 0 |  |  |
| Declared plugin options | 1 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.2% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/sconv-out-20261119/sconv_out.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- [Local convolution mixing (Canon layers, ShortConv)](../patterns/local-convolution-mixing.md)

## Sources

- Paper: [Introducing Inkling](https://thinkingmachines.ai/news/introducing-inkling/)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/sconv_out/__init__.py
- Records: `results/methods/sconv_out.json`, `results/runs/sconv_out.json`
