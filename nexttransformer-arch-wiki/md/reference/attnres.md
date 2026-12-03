# Block Attention Residuals · AttnRes

> Each sublayer reads a learned softmax mixture over depth instead of one running sum.

`attnres` · family **residual** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.160% from the anchor

## Mechanism

- 8 depth groups of 3,3,3,3,3,3,3,2 blocks; sources are the embedding, completed group sums and the current partial sum
- One zero-initialized pseudo-query per attention and FFN sublayer and one for the readout; parameter-free RMSNorm keys, softmax over depth
- Native residual/x0 scalars and backout frozen and unused; 23 full-attention layers, FFN 6144, value embeddings

Block AttnRes on the full-attention shell: the 23 transformer blocks form 8 groups of 3,3,3,3,3,3,3,2. Before every attention and FFN sublayer, a zero-initialized pseudo-query attends over depth, across the token embedding, the sums of completed groups and the current group's partial sum, with RMSNorm keys; the softmax-weighted mixture is the sublayer input, and the sublayer output joins the partial sum. A final pseudo-query reads the embedding and all eight group sums. The 47 pseudo-queries add 72,192 parameters; calibrated to +0.160% of the shared budget at 23 layers / FFN 6144.

## Limits of this implementation

Single seed 42; the preregistered pilot was skipped by the maintainers' decision. Read it as a paired difference from Standard Residual. Published gains come from other scales and MoE backbones. The reference implementation is eager PyTorch without fused kernels, so its step time, about 1.35 times Standard Residual's, reflects this implementation rather than the method. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6602 | 8 of 45 |
| CORE at update 46,875 | 34.00 | 11 of 45 |
| BPB against Dense Baseline | −0.0042 | |
| BPB against Standard Residual | −0.0110 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9016 | 0.8438 | 0.8107 | 0.7910 | 0.7780 | 0.7648 | 0.6602 |
| Gap to Dense | +0.0007 | −0.0011 | −0.0018 | −0.0038 | −0.0045 | −0.0050 | −0.0042 |

Rank 11 at update 2,000, rank 8 at the end: **steady**. The learning-rate decay lowered BPB by 0.1045 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 7,336 | 4,157 | 1.8× |
| of which in the forward pass | 2,136 | 1,239 | 1.7× |
| Distinct operators | 33 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 1: attnres_groups |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.3% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/attnres.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 19,408 | 21,646 |
| Training throughput relative to Dense Baseline, same job | 0.89 | 0.85 |
| Median time per update, seconds | 6.75 | 6.06 |
| Peak memory per GPU, GiB | 81.7 | 69.7 |
| Model FLOPs utilisation | 61.4% | 68.4% |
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
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 7,973 | 3,710 | 2.1× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 49,560 | 0.85× | 0.041 | 4.1 |
| 8 | 61,263 | 0.88× | 0.267 | 5.4 |
| 64 | 64,553 | 0.89× | 2.030 | 16.2 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 60,380 tokens per second at 64 rows (0.89× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 5.90.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 20.1 | 1.95× | 4,041 |
| 8 | 20.2 | 1.97× | 4,041 |
| 64 | 20.5 | 1.94× | 4,041 |

With a cache to read, 64 rows are estimated at 31 ms per token at 2,048 tokens of context and 97 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 41 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `depth_attention` | 50% | shared model code |
| `CausalSelfAttention.forward` | 30% | shared model code |
| `ReferenceLM._residual_hidden` | 10% | shared model code |
| `ReferenceLM._attention_branch` | 5% | shared model code |
| `MLP.forward` | 5% | shared model code |

## Design patterns

- [Depth attention residual](../patterns/depth-attention-residual.md)
- [Local convolution mixing (Canon layers, ShortConv)](../patterns/local-convolution-mixing.md)

## Sources

- Paper: [Attention Residuals](https://arxiv.org/abs/2603.15031)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/residual.py
- Records: `results/methods/attnres.json`, `results/runs/attnres.json`
