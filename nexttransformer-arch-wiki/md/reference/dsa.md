# DeepSeek Sparse Attention · DSA

> Score historical tokens, then attend to the selected keys.

`dsa` · family **sparse** · 22 layers, FFN 6400 · 1.32 B parameters · training cost +0.474% from the anchor

## Mechanism

- A 4 × 128 indexer, 64-dimensional partial RoPE and signed head weights
- Gather attention over a causal top-256 token selection
- The first 512 updates use dense burn-in and an internal attention teacher

A multi-head ReLU indexer scores historical tokens and selects a causal top-256 set for attention. The adaptation transfers the selection mechanism without importing the complete DeepSeek MLA, MoE or FP8 system.

## Limits of this implementation

A from-scratch native-MHA adaptation. Indexer, teacher and auxiliary backward paths all contribute to training cost.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6652 | 21 of 45 |
| CORE at update 46,875 | 31.77 | 27 of 45 |
| BPB against Dense Baseline | +0.0007 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9024 | 0.8444 | 0.8130 | 0.7957 | 0.7845 | 0.7706 | 0.6652 |
| Gap to Dense | +0.0015 | −0.0005 | +0.0005 | +0.0009 | +0.0020 | +0.0009 | +0.0007 |

Rank 19 at update 2,000, rank 21 at the end: **steady**. The learning-rate decay lowered BPB by 0.1054 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 77,464 | 4,157 | 18.6× |
| of which in the forward pass | 41,290 | 1,239 | 33.3× |
| Distinct operators | 39 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 3: layers, mlp_width, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.32 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.60 B, 45.9% | 0.65 B, 48.3% | −50 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/dsa.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 15,901 | 17,635 |
| Training throughput relative to Dense Baseline, same job | 0.73 | 0.69 |
| Median time per update, seconds | 8.24 | 7.43 |
| Peak memory per GPU, GiB | 117.4 | 106.6 |
| Model FLOPs utilisation | 53.4% | 59.2% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128. Sparse attention ran on the kernel backend, as in the formal run.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.08 T | 3.18 T | 0.97× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.55 G | 1.70 G | 0.92× |
| KV/index cache stored at 2,048 tokens of context, MiB | 275 | 276 | 1.00× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 44 | 276 | 0.16× |
| Growth of KV/index cache read per token of context | 5.5 KiB | 138.0 KiB | 0.040× |
| Decode arithmetic added per token of context, FLOPs | 46 k | 143 k | 0.32× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 8,953 | 3,710 | 2.4× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 29,833 | 0.51× | 0.069 | 4.0 |
| 8 | 45,179 | 0.65× | 0.363 | 5.0 |
| 64 | 47,888 | 0.66× | 2.737 | 13.4 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 45,536 tokens per second at 64 rows (0.67× the Dense Baseline). The faster of the two sparse execution paths is shown where both ran. Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.60.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 36.3 | 3.53× | 5,396 |
| 8 | 36.3 | 3.54× | 5,418 |
| 64 | 36.9 | 3.50× | 5,418 |

With a cache to read, 64 rows are estimated at 37 ms per token at 2,048 tokens of context and 37 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page).

Decode measured token by token with a step decoder written for the measurement; see [measured decode cost](../tables/decode.md).

| Context, tokens | 1 row, ms per token | 8 rows | 64 rows | State per row, MiB |
|---:|---:|---:|---:|---:|
| 512 | 29.7 | 29.6 | 30.6 | 75 |
| 2,048 | 29.4 | 30.0 | 31.3 | 282 |
| 8,192 | 29.3 | 29.9 | 35.6 | 1,107 |
| 16,384 | 29.9 | 29.7 | out of memory | 2,207 |

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `partial_rope` | 28% | shared model code |
| `SparseMixer.forward` | 24% | shared model code |
| `SparseMixer._projections` | 23% | shared model code |
| `SparseMixer._index` | 10% | shared model code |
| `ReferenceLM._block` | 5% | shared model code |

## Design patterns

- [Sparse attention](../patterns/sparse-attention.md)

## Sources

- Paper: [DeepSeek-V3.2-Exp · DeepSeek Sparse Attention](https://github.com/deepseek-ai/DeepSeek-V3.2-Exp/blob/87e509a2e5a100d221c97df52c6e8be7835f0057/DeepSeek_V3_2.pdf)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/sparse.py
- Records: `results/methods/dsa.json`, `results/runs/dsa.json`
