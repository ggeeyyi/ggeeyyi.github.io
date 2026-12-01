# Dynamic-KV ShortConv · MLP output

> Head-shared, input-conditioned K/V taps with static attention and MLP output convolutions.

`sconv_dynamic_out` · family **others** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.601% from the anchor

## Mechanism

- K/V: z[t] + sum_lag (static[channel,lag] + P(x[t])[head,lag]) * z[t-lag]
- K before RoPE/QK norm; V before value embeddings; static convolutions after attention output and MLP down projections
- Kernel four; zero initialization without extra RNG draws; static taps use AdamW, generator matrices use shared Muon

Full-attention Dense with independent bias-free K/V generators from the normalized attention input. Dynamic taps share within each head; static taps remain per channel. Attention and MLP output convolutions retain Static ShortConv placement and arithmetic. All taps and generators start at zero.

## Limits of this implementation

Adaptation of the cached Inkling 2 dynamic mechanism to the Static ShortConv comparison, not a complete released-model reproduction. No reference convolution scaling or BOS masking. Packed rows reset state. Separate FP32 dynamic accumulation retains the static arithmetic path. Full-sequence training/evaluation only; no incremental KV-cache. Single formal run at seed 42.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6649 | 19 of 45 |
| CORE at update 46,875 | 33.39 | 15 of 45 |
| BPB against Dense Baseline | +0.0004 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.8990 | 0.8431 | 0.8081 | 0.8765 | 0.7856 | 0.7684 | 0.6649 |
| Gap to Dense | −0.0019 | −0.0018 | −0.0044 | +0.0817 | +0.0031 | −0.0013 | +0.0004 |

Rank 5 at update 2,000, rank 19 at the end: **fast starter**. The learning-rate decay lowered BPB by 0.1035 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 7,782 | 4,157 | 1.9× |
| of which in the forward pass | 1,837 | 1,239 | 1.5× |
| Distinct operators | 34 | 32 |  |
| Plugin source, code lines | 107 | built in |  |
| Settings changed from Dense Baseline | 0 |  |  |
| Declared plugin options | 1 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.1% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/sconv-dynamic-out-20261119/sconv_dynamic_out.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- Paper: [Inkling 2 Small](https://thinkingmachines.ai/news/inkling-2-small/)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/sconv_dynamic_out/__init__.py
- Records: `results/methods/sconv_dynamic_out.json`, `results/runs/sconv_dynamic_out.json`
