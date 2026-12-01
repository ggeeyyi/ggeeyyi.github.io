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
| Training throughput, tokens per second per GPU | 21,825 | 25,508 |
| Training throughput relative to Dense Baseline, same job | 1.00 | 1.00 |
| Median time per update, seconds | 6.01 | 5.14 |
| Peak memory per GPU, GiB | 75.0 | 63.1 |
| Model FLOPs utilisation | 68.9% | 80.6% |
| GPU utilisation during the measured updates | 100% | 100% |
| Decode throughput and prefill latency | not measured | not measured |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, 12 updates after 5 warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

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
