# AttnRes-Canon

> Every block its own depth source, and short causal convolutions on every sublayer input, on q, k, v and in the MLP.

`attnres_full_canon_abcd` · family **residual** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.486% from the anchor

## Mechanism

- Full AttnRes: 23 depth groups of one block; zero-initialized pseudo-queries over the embedding and every block output
- Canon-A/C: a 4-tap causal depthwise convolution with a residual on every attention and FFN input
- Canon-B on q, k, v and Canon-D on the 6144-wide MLP hidden; all Canon weights start at zero

Full AttnRes, one group per block, so each sublayer reads the embedding and every earlier block's output separately, with Canon layers at all four positions: on every sublayer input, on q, k and v, and in the MLP. Canon weights start at zero. The 138 Canon layers (six per block) add 1,271,808 parameters; calibrated to +0.486% of the shared budget at 23 layers / FFN 6144.

## Limits of this implementation

Found by an LLM agent with NextT-Gym in arena v1 (involvement L1) and selected on the dev split at a 2,000-update prefix with one seed. The gym's selection measured −0.00380 BPB against attnres at that prefix; the formal run measured −0.00244 periodic validation BPB against attnres at 46,875 updates. Both are single-seed observations. The Canon layers are eager PyTorch depthwise convolutions without fused kernels: in the gym trainer one update took 1.66 times attnres's time, a property of this implementation rather than of the method. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6578 | 3 of 45 |
| CORE at update 46,875 | 35.99 | 3 of 45 |
| BPB against Dense Baseline | −0.0067 | |
| BPB against Standard Residual | −0.0135 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.8994 | 0.8413 | 0.8069 | 0.7875 | 0.7726 | 0.7589 | 0.6578 |
| Gap to Dense | −0.0015 | −0.0036 | −0.0056 | −0.0073 | −0.0099 | −0.0108 | −0.0067 |

Rank 4 at update 2,000, rank 3 at the end: **steady**. The learning-rate decay lowered BPB by 0.1011 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 14,352 | 4,157 | 3.5× |
| of which in the forward pass | 3,453 | 1,239 | 2.8× |
| Distinct operators | 35 | 32 |  |
| Plugin source, code lines | 123 (with attnres_canon_abcd) | built in |  |
| Settings changed from Dense Baseline | 0 |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.2% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/audit-42818390581/attnres_full_canon_abcd.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 11,644 | 11,977 |
| Training throughput relative to Dense Baseline, same job | 0.53 | 0.47 |
| Median time per update, seconds | 11.26 | 10.94 |
| Peak memory per GPU, GiB | 101.3 | 90.4 |
| Model FLOPs utilisation | 36.9% | 38.0% |
| GPU utilisation during the measured updates | 100% | 100% |
| Decode throughput and prefill latency | not measured | not measured |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, 12 updates after 5 warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Design patterns

- [Attention output gates](../patterns/attention-output-gates.md)
- [Depth attention residual](../patterns/depth-attention-residual.md)
- [Depth and width reallocation](../patterns/depth-width-reallocation.md)
- [Hashed n-gram memory](../patterns/hashed-ngram-memory.md)
- [Local convolution mixing (Canon layers, ShortConv)](../patterns/local-convolution-mixing.md)

## Sources

- Paper: [Physics of Language Models: Part 4.1, Architecture Design and the Magic of Canon Layers](https://arxiv.org/abs/2512.17351)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/attnres_full_canon_abcd/__init__.py
- Records: `results/methods/attnres_full_canon_abcd.json`, `results/runs/attnres_full_canon_abcd.json`
