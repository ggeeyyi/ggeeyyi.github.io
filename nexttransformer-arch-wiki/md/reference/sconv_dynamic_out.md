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

## Design patterns

- [Local convolution mixing (Canon layers, ShortConv)](../patterns/local-convolution-mixing.md)

## Sources

- Paper: [Inkling 2 Small](https://thinkingmachines.ai/news/inkling-2-small/)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/sconv_dynamic_out/__init__.py
- Records: `results/methods/sconv_dynamic_out.json`, `results/runs/sconv_dynamic_out.json`
