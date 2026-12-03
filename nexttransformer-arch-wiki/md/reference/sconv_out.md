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

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 17,654 | 18,912 |
| Training throughput relative to Dense Baseline, same job | 0.81 | 0.75 |
| Median time per update, seconds | 7.42 | 6.93 |
| Peak memory per GPU, GiB | 83.7 | 71.8 |
| Model FLOPs utilisation | 55.8% | 59.8% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.18 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.70 G | 1.70 G | 1.00× |
| KV/index cache stored at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| Growth of KV/index cache read per token of context | 138.0 KiB | 138.0 KiB | 1.000× |
| Decode arithmetic added per token of context, FLOPs | 143 k | 143 k | 1.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 4,446 | 3,710 | 1.2× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 44,620 | 0.76× | 0.046 | 4.0 |
| 8 | 52,270 | 0.75× | 0.313 | 4.6 |
| 64 | 54,257 | 0.75× | 2.416 | 9.5 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 51,209 tokens per second at 64 rows (0.76× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 8.20.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 15.9 | 1.55× | 2,473 |
| 8 | 15.9 | 1.55× | 2,473 |
| 64 | 16.1 | 1.53× | 2,473 |

With a cache to read, 64 rows are estimated at 31 ms per token at 2,048 tokens of context and 97 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 46 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `SConvAttention.forward` | 54% | the method's plugin |
| `ShortConvolution.forward` | 17% | the method's plugin |
| `SConvLM._block` | 10% | shared model code |
| `Block.forward` | 9% | shared model code |
| `SConvMLP.forward` | 8% | shared model code |

## Design patterns

- [Local convolution mixing (Canon layers, ShortConv)](../patterns/local-convolution-mixing.md)

## Sources

- Paper: [Introducing Inkling](https://thinkingmachines.ai/news/introducing-inkling/)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/sconv_out/__init__.py
- Records: `results/methods/sconv_out.json`, `results/runs/sconv_out.json`
