# Qwen Sparse Attention · QSA

> Compress micro-blocks before selecting historical context.

`qsa` · family **sparse** · 23 layers, FFN 6144 · 1.38 B parameters · training cost +0.020% from the anchor

## Mechanism

- Four-token key pooling, followed by RMSNorm and partial RoPE
- Up to 64 complete blocks within a 256-token selection budget
- Cross-head normalized, max-pooled teacher targets with KL supervision on selected blocks

Four-token key blocks are pooled for indexer scoring. Attention selects fully visible historical blocks and retains the unfinished tail. Only the QSA mixer is transferred, without the original system’s hybrid layers or additional training recipe.

## Limits of this implementation

Excludes the GDN/QSA hybrid, MoE, gated residuals, MTP and 256K continued pretraining. The tail can add up to 3 tokens.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6681 | 28 of 45 |
| CORE at update 46,875 | 29.82 | 37 of 45 |
| BPB against Dense Baseline | +0.0036 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 1.8247 | 0.9902 | 0.9393 | 0.9123 | 0.8108 | 0.7824 | 0.6681 |
| Gap to Dense | +0.9237 | +0.1453 | +0.1268 | +0.1174 | +0.0283 | +0.0126 | +0.0036 |

Rank 45 at update 2,000, rank 28 at the end: **slow starter**. The learning-rate decay lowered BPB by 0.1143 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 68,603 | 4,157 | 16.5× |
| of which in the forward pass | 40,431 | 1,239 | 32.6× |
| Distinct operators | 38 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 1: window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.38 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 47.5% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/qsa.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 17,712 | 20,063 |
| Training throughput relative to Dense Baseline, same job | 0.81 | 0.79 |
| Median time per update, seconds | 7.40 | 6.53 |
| Peak memory per GPU, GiB | 89.6 | 78.8 |
| Model FLOPs utilisation | 59.3% | 67.2% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128. Sparse attention ran on the kernel backend, as in the formal run.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.06 T | 3.18 T | 0.96× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.50 G | 1.70 G | 0.88× |
| KV/index cache stored at 2,048 tokens of context, MiB | 279 | 276 | 1.01× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 38 | 276 | 0.14× |
| Growth of KV/index cache read per token of context | 1.4 KiB | 138.0 KiB | 0.010× |
| Decode arithmetic added per token of context, FLOPs | 6 k | 143 k | 0.04× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 10,817 | 3,710 | 2.9× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 28,622 | 0.49× | 0.072 | 4.1 |
| 8 | 49,884 | 0.72× | 0.328 | 4.9 |
| 64 | 53,176 | 0.73× | 2.465 | 11.5 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 50,311 tokens per second at 64 rows (0.75× the Dense Baseline). The faster of the two sparse execution paths is shown where both ran. Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 8.05.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 39.2 | 3.82× | 6,130 |
| 8 | 39.6 | 3.86× | 6,153 |
| 64 | 40.3 | 3.82× | 6,153 |

With a cache to read, 64 rows are estimated at 40 ms per token at 2,048 tokens of context and 40 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 72 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `partial_rope` | 24% | shared model code |
| `SparseMixer._projections` | 20% | shared model code |
| `SparseMixer.forward` | 18% | shared model code |
| `qsa_indices` | 14% | shared model code |
| `SparseMixer._index` | 10% | shared model code |

## Design patterns

- [Sparse attention](../patterns/sparse-attention.md)

## Sources

- Paper: [Qwen3.8-Next technical report · §2.1.2 QSA](https://arxiv.org/html/2608.30320v1#S2.SS1.SSS2)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/sparse.py
- Records: `results/methods/qsa.json`, `results/runs/qsa.json`
