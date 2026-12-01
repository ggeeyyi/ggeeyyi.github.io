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
| Training throughput, tokens per second per GPU | 10,846 | 11,543 |
| Training throughput relative to Dense Baseline, same job | 0.51 | 0.47 |
| Median time per update, seconds | 12.08 | 11.36 |
| Peak memory per GPU, GiB | 114.0 | 109.1 |
| Model FLOPs utilisation | 34.6% | 36.8% |
| GPU utilisation during the measured updates | 100% | 100% |
| Decode throughput and prefill latency | not measured | not measured |

1 × NVIDIA H20-3e (140 GiB), 8 micro-batches of 8 rows per GPU and update, one GPU's share of the formal update, bfloat16, the formal data stream, 12 updates after 5 warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128. It ran out of memory at 16 rows per micro-batch.

## Design patterns

- [Depth attention residual](../patterns/depth-attention-residual.md)

## Sources

- Paper: [Multi-Stream Attention Residuals](https://arxiv.org/abs/2610.13630)
- Code: https://github.com/jianke0604/NextTransformer/blob/feat/msar-release/nexttransformer/methods/msar/__init__.py
- Records: `results/methods/msar.json`, `results/runs/msar.json`
