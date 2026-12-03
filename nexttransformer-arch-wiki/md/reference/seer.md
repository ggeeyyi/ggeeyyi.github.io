# SeerAttention-style

> Learn which historical blocks deserve attention.

`seer` · family **sparse** · 23 layers, FFN 6144 · 1.38 B parameters · training cost -0.473% from the anchor

## Mechanism

- 64-token historical blocks and a 256-token selection budget
- An internal teacher trains the block gate with a KL objective
- Dense burn-in precedes sparse language modeling; the current tail remains visible

Token queries score pooled keys from 64-token blocks. An internal attention teacher supervises the learned block gate. This is a from-scratch SeerAttention-style adaptation.

## Limits of this implementation

Does not reproduce the original pooled-query AttnGate network or its complete training recipe.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6659 | 23 of 45 |
| CORE at update 46,875 | 30.81 | 33 of 45 |
| BPB against Dense Baseline | +0.0015 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 1.0008 | 0.8560 | 0.8220 | 0.8024 | 0.7882 | 0.7740 | 0.6659 |
| Gap to Dense | +0.0999 | +0.0111 | +0.0095 | +0.0076 | +0.0057 | +0.0043 | +0.0015 |

Rank 28 at update 2,000, rank 23 at the end: **steady**. The learning-rate decay lowered BPB by 0.1081 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 71,547 | 4,157 | 17.2× |
| of which in the forward pass | 41,903 | 1,239 | 33.8× |
| Distinct operators | 37 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 3: block_size, mlp_width, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.38 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 47.2% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/seer.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded. The admitted configuration builds 1,387,464,456 parameters; the method card states 1,378,420,488.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 18,183 | 20,614 |
| Training throughput relative to Dense Baseline, same job | 0.83 | 0.81 |
| Median time per update, seconds | 7.21 | 6.36 |
| Peak memory per GPU, GiB | 80.2 | 69.3 |
| Model FLOPs utilisation | 61.2% | 69.3% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128. Sparse attention ran on the kernel backend, as in the formal run.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.09 T | 3.18 T | 0.97× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.51 G | 1.70 G | 0.89× |
| KV/index cache stored at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 39 | 276 | 0.14× |
| Growth of KV/index cache read per token of context | 0.1 KiB | 138.0 KiB | 0.001× |
| Decode arithmetic added per token of context, FLOPs | 0 k | 143 k | 0.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 10,932 | 3,710 | 2.9× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 26,908 | 0.46× | 0.076 | 4.1 |
| 8 | 50,825 | 0.73× | 0.322 | 5.0 |
| 64 | 54,389 | 0.75× | 2.410 | 12.2 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 51,346 tokens per second at 64 rows (0.76× the Dense Baseline). The faster of the two sparse execution paths is shown where both ran. Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.55.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 41.0 | 3.99× | 6,245 |
| 8 | 41.5 | 4.04× | 6,268 |
| 64 | 48.7 | 4.61× | 6,268 |

With a cache to read, 64 rows are estimated at 49 ms per token at 2,048 tokens of context and 49 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 76 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `partial_rope` | 24% | shared model code |
| `SparseMixer._projections` | 20% | shared model code |
| `SparseMixer.forward` | 18% | shared model code |
| `block_indices` | 14% | shared model code |
| `SparseMixer._index` | 10% | shared model code |

## Design patterns

- [Sparse attention](../patterns/sparse-attention.md)

## Sources

- Paper: [SeerAttention: Learning Intrinsic Sparse Attention in Your LLMs](https://arxiv.org/abs/2410.13276)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/sparse.py
- Records: `results/methods/seer.json`, `results/runs/seer.json`
