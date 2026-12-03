# Hybrid MoBA + MHA

> Block-sparse attention, with full attention in the last three layers.

`moba_hybrid` · family **hybrid** · 25 layers, FFN 6016 · 1.45 B parameters · training cost -0.266% from the anchor

## Mechanism

- 22 MoBA layers, then 3 full-attention layers (25 layers)
- MoBA: block 128, budget 256 including the current block
- FFN 6016; native value embeddings; no burn-in or auxiliary loss

Mixture of Block Attention in the first 22 layers and full causal multi-head attention in the last three. MoBA uses 128-token blocks and a 256-token budget including the current block. Calibration kept exactly three final full-attention layers at 25 layers.

## Limits of this implementation

Single seed 42. Uses the repository's local block-attention kernels, not the upstream fused implementation; no optimized generation cache is claimed. Trained with the local MoBA kernel backend and deterministic SDPA without FlashAttention for MHA; CORE evaluation uses the reference path. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6676 | 27 of 45 |
| CORE at update 46,875 | 32.74 | 21 of 45 |
| BPB against Dense Baseline | +0.0032 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9070 | 0.8519 | 0.8179 | 0.7991 | 0.7871 | 0.7745 | 0.6676 |
| Gap to Dense | +0.0061 | +0.0070 | +0.0054 | +0.0043 | +0.0046 | +0.0047 | +0.0032 |

Rank 23 at update 2,000, rank 27 at the end: **steady**. The learning-rate decay lowered BPB by 0.1068 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 12,874 | 4,157 | 3.1× |
| of which in the forward pass | 4,204 | 1,239 | 3.4× |
| Distinct operators | 33 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 2: layers, mlp_width |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.45 B | 1.36 B | 1.1× |
| Lookup parameters (read by index, not by a matrix product) | 0.70 B, 48.5% | 0.65 B, 48.3% | +50 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/moba_hybrid.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 19,398 | 22,525 |
| Training throughput relative to Dense Baseline, same job | 0.89 | 0.89 |
| Median time per update, seconds | 6.76 | 5.82 |
| Peak memory per GPU, GiB | 82.2 | 70.3 |
| Model FLOPs utilisation | 61.1% | 70.9% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128. Sparse attention ran on the kernel backend, as in the formal run.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.16 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.57 G | 1.70 G | 0.93× |
| KV/index cache stored at 2,048 tokens of context, MiB | 301 | 276 | 1.09× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 62 | 276 | 0.22× |
| Growth of KV/index cache read per token of context | 18.5 KiB | 138.0 KiB | 0.134× |
| Decode arithmetic added per token of context, FLOPs | 19 k | 143 k | 0.13× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 6,689 | 3,710 | 1.8× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 35,995 | 0.61× | 0.057 | 4.3 |
| 8 | 59,115 | 0.85× | 0.277 | 4.9 |
| 64 | 62,441 | 0.86× | 2.099 | 9.7 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 58,473 tokens per second at 64 rows (0.87× the Dense Baseline). The faster of the two sparse execution paths is shown where both ran. Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 8.60.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 30.2 | 2.95× | 4,154 |
| 8 | 30.4 | 2.96× | 4,154 |
| 64 | 45.4 | 4.30× | 4,154 |

With a cache to read, 64 rows are estimated at 45 ms per token at 2,048 tokens of context and 45 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 57 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `SparseMixer._projections` | 30% | shared model code |
| `block_indices` | 22% | shared model code |
| `SparseMixer.forward` | 17% | shared model code |
| `ReferenceLM._block` | 7% | shared model code |
| `Block.forward` | 7% | shared model code |

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [MoBA: Mixture of Block Attention for Long-Context LLMs](https://arxiv.org/abs/2502.13189)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/lm.py
- Records: `results/methods/moba_hybrid.json`, `results/runs/moba_hybrid.json`
