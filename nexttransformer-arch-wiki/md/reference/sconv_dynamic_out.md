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

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 15,078 | 15,967 |
| Training throughput relative to Dense Baseline, same job | 0.69 | 0.63 |
| Median time per update, seconds | 8.69 | 8.21 |
| Peak memory per GPU, GiB | 92.6 | 80.7 |
| Model FLOPs utilisation | 47.9% | 50.7% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.19 T | 3.18 T | 1.01× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.71 G | 1.70 G | 1.01× |
| KV/index cache stored at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| Growth of KV/index cache read per token of context | 138.0 KiB | 138.0 KiB | 1.000× |
| Decode arithmetic added per token of context, FLOPs | 143 k | 143 k | 1.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 7,712 | 3,710 | 2.1× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 39,446 | 0.67× | 0.052 | 4.0 |
| 8 | 45,166 | 0.65× | 0.363 | 4.7 |
| 64 | 46,929 | 0.65× | 2.793 | 10.7 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 44,695 tokens per second at 64 rows (0.66× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 8.25.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 24.5 | 2.39× | 4,083 |
| 8 | 24.2 | 2.35× | 4,083 |
| 64 | 24.6 | 2.33× | 4,083 |

With a cache to read, 64 rows are estimated at 31 ms per token at 2,048 tokens of context and 97 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 52 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `DynamicShortConvolution.forward` | 43% | the method's plugin |
| `SConvAttention.forward` | 31% | the method's plugin |
| `SConvLM._block` | 6% | shared model code |
| `Block.forward` | 5% | shared model code |
| `ShortConvolution.forward` | 5% | the method's plugin |

## Design patterns

- [Local convolution mixing (Canon layers, ShortConv)](../patterns/local-convolution-mixing.md)

## Sources

- Paper: [Inkling 2 Small](https://thinkingmachines.ai/news/inkling-2-small/)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/sconv_dynamic_out/__init__.py
- Records: `results/methods/sconv_dynamic_out.json`, `results/runs/sconv_dynamic_out.json`
