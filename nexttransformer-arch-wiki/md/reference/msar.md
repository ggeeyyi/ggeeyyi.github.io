# MSAR

> Multi-stream depth attention with temporal context and adaptive stream mixing.

`msar` · family **residual** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.939% from the anchor

## Mechanism

- Four streams from a raw block sum and independent, zero-initialized causal temporal convolutions of widths 4, 8 and 12
- Per-stream softmax depth attention over the embedding, completed blocks and current partial; two-phase read with log-partition merging
- Scalar-per-stream HPre, native sublayer pre-normalization, direct first attention read and terminal MLP input-plus-output readout

Multi-Stream Attention Residuals (MSAR) is the residual architecture introduced by Qin et al. (arXiv:2610.13630). It retrieves historical representations through multiple temporal views, using learned depth attention and adaptive stream mixing to construct each sublayer input. This benchmark evaluates MSAR with four streams, causal convolution widths 4, 8 and 12, and three-layer depth blocks. Within each block, sublayer output deltas accumulate into a single state before temporal expansion. Two-phase reads combine completed sources with the evolving partial; HPre produces a single-stream input. The first attention reads the embedding directly, and the terminal MLP returns its input plus its output delta.

## Limits of this implementation

Single seed 42. Compare with Standard Residual, HC and Block AttnRes at the same 23-layer depth and FFN width 6144; mHC uses FFN width 6016.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6583 | 5 of 45 |
| CORE at update 46,875 | 36.75 | 2 of 45 |
| BPB against Dense Baseline | −0.0062 | |
| BPB against Standard Residual | −0.0129 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9064 | 0.8452 | 0.8101 | 0.7892 | 0.7749 | 0.7606 | 0.6583 |
| Gap to Dense | +0.0054 | +0.0003 | −0.0024 | −0.0057 | −0.0076 | −0.0091 | −0.0062 |

Rank 8 at update 2,000, rank 5 at the end: **steady**. The learning-rate decay lowered BPB by 0.1023 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 13,539 | 4,157 | 3.3× |
| of which in the forward pass | 2,294 | 1,239 | 1.9× |
| Distinct operators | 39 | 32 |  |
| Plugin source, code lines | 600 | built in |  |
| Settings changed from Dense Baseline | 0 |  |  |
| Declared plugin options | 1 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.2% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/msar/msar.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 10,916 | 11,659 |
| Training throughput relative to Dense Baseline, same job | 0.50 | 0.46 |
| Median time per update, seconds | 12.01 | 11.24 |
| Peak memory per GPU, GiB | 116.2 | 111.2 |
| Model FLOPs utilisation | 34.8% | 37.2% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 8 micro-batches of 8 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128. It ran out of memory at 16 rows per micro-batch.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.20 T | 3.18 T | 1.01× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.71 G | 1.70 G | 1.01× |
| KV/index cache stored at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| Growth of KV/index cache read per token of context | 138.0 KiB | 138.0 KiB | 1.000× |
| Decode arithmetic added per token of context, FLOPs | 143 k | 143 k | 1.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 8,040 | 3,710 | 2.2× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 31,659 | 0.54× | 0.065 | 5.1 |
| 8 | 35,606 | 0.51× | 0.460 | 14.0 |
| 64 | not measured | | | |

Logits are computed for the last position only, as a prompt needs. Not measured at 64 rows: at 64 rows the process died with a CUDA illegal memory access. Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 5.43.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 37.3 | 3.63× | 4,469 |
| 8 | 38.2 | 3.72× | 4,469 |
| 64 | 38.7 | 3.67× | 4,469 |

With a cache to read, 64 rows are estimated at 39 ms per token at 2,048 tokens of context and 97 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 65 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `CausalSelfAttention.forward` | 30% | shared model code |
| `merge_partial` | 20% | the method's plugin |
| `DepthRead.forward` | 13% | the method's plugin |
| `TemporalAugmentation.forward` | 10% | the method's plugin |
| `completed_read` | 8% | the method's plugin |

## Design patterns

- [Depth attention residual](../patterns/depth-attention-residual.md)

## Sources

- Paper: [Multi-Stream Attention Residuals](https://arxiv.org/abs/2610.13630)
- Code: https://github.com/jianke0604/NextTransformer/blob/feat/msar-release/nexttransformer/methods/msar/__init__.py
- Records: `results/methods/msar.json`, `results/runs/msar.json`
