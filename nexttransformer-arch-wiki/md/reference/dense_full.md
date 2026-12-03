# Dense Baseline

> Full causal attention in every layer. The reference for every comparison.

`dense_full` · family **baseline** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.048% from the anchor

## Mechanism

- Full causal multi-head attention in all 23 layers: 12 Q / 12 KV heads of dimension 128
- Native nanochat shell: value embeddings, learned residual and x0 scalars, backout
- Depth calibrated to 23 layers within 1% of the SSSL compute anchor

All 23 layers attend to their complete causal prefix, with 12 query and 12 key/value heads of dimension 128, in the native nanochat shell with value embeddings. Its depth was calibrated independently, from 24 to 23 layers at FFN 6144, to fit the frozen SSSL training budget (+0.048%). It was trained from scratch on the full 49.152B tokens and accepted as the Dense Baseline; it reuses no SSSL checkpoint, score or cost.

## Limits of this implementation

Single seed 42. The preregistered pilot was skipped by the maintainers' decision; the formal run started from random initialization. It has one layer fewer than SSSL. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6645 | 17 of 45 |
| CORE at update 46,875 | 33.10 | 18 of 45 |
| BPB against Dense Baseline | +0.0000 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9009 | 0.8449 | 0.8125 | 0.7949 | 0.7825 | 0.7697 | 0.6645 |
| Gap to Dense | +0.0000 | +0.0000 | +0.0000 | +0.0000 | +0.0000 | +0.0000 | +0.0000 |

Rank 17 at update 2,000, rank 17 at the end: **steady**. The learning-rate decay lowered BPB by 0.1053 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,157 | 4,157 | 1.0× |
| of which in the forward pass | 1,239 | 1,239 | 1.0× |
| Distinct operators | 32 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 0 |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.3% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/dense_full.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 21,822 | 25,405 |
| Training throughput relative to Dense Baseline, same job | 1.00 | 1.00 |
| Median time per update, seconds | 6.01 | 5.16 |
| Peak memory per GPU, GiB | 75.0 | 63.1 |
| Model FLOPs utilisation | 68.9% | 80.2% |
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
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 3,710 | 3,710 | 1.0× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 58,552 | 1.00× | 0.035 | 4.0 |
| 8 | 69,465 | 1.00× | 0.236 | 4.8 |
| 64 | 72,671 | 1.00× | 1.804 | 11.0 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 67,483 tokens per second at 64 rows (1.00× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 8.30.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 10.3 | 1.00× | 1,921 |
| 8 | 10.3 | 1.00× | 1,921 |
| 64 | 10.6 | 1.00× | 1,921 |

With a cache to read, 64 rows are estimated at 31 ms per token at 2,048 tokens of context and 97 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page).

Decode measured token by token with a step decoder written for the measurement; see [measured decode cost](../tables/decode.md).

| Context, tokens | 1 row, ms per token | 8 rows | 64 rows | State per row, MiB |
|---:|---:|---:|---:|---:|
| 512 | 10.8 | 10.8 | 13.2 | 76 |
| 2,048 | 10.8 | 10.8 | 33.6 | 283 |
| 8,192 | 10.7 | 12.6 | 115.0 | 1,111 |
| 16,384 | 10.7 | 19.9 | out of memory | 2,215 |

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `CausalSelfAttention.forward` | 65% | shared model code |
| `ReferenceLM._block` | 12% | shared model code |
| `Block.forward` | 11% | shared model code |
| `MLP.forward` | 10% | shared model code |

## Design patterns

- [Attention output gates](../patterns/attention-output-gates.md)
- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)
- [Key and value compression (GQA, MQA, MLA)](../patterns/kv-compression.md)
- [Linear state mixers](../patterns/linear-state-mixers.md)
- [Local convolution mixing (Canon layers, ShortConv)](../patterns/local-convolution-mixing.md)
- [Sparse attention](../patterns/sparse-attention.md)
- [Weight sharing and loops](../patterns/weight-sharing-loops.md)

## Sources

- Paper: [Attention Is All You Need](https://arxiv.org/abs/1706.03762)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/backbone.py
- Records: `results/methods/dense_full.json`, `results/runs/dense_full.json`
