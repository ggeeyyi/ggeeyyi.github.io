# Native Sparse Attention · NSA

> Combine compressed, selected and local attention.

`nsa` · family **sparse** · 23 layers, FFN 6144 · 1.38 B parameters · training cost -0.872% from the anchor

## Mechanism

- Three attention branches: compression, selection and local context, each with a sigmoid gate
- Non-overlapping compression and selection blocks of 32 tokens
- A 256-token historical selection budget, plus the current tail and a local window of 512

Learned compression, selected attention and sliding-window attention run in parallel and merge through gates. Compression and selection both use 32-token blocks in this explicitly defined native adaptation.

## Limits of this implementation

This configuration does not cover arbitrary overlapping compression or unequal block sizes. All three branches must be included in the compute ledger.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6651 | 20 of 45 |
| CORE at update 46,875 | 33.78 | 12 of 45 |
| BPB against Dense Baseline | +0.0006 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.8994 | 0.8438 | 0.8117 | 0.7952 | 0.7825 | 0.7700 | 0.6651 |
| Gap to Dense | −0.0016 | −0.0011 | −0.0008 | +0.0003 | +0.0000 | +0.0003 | +0.0006 |

Rank 15 at update 2,000, rank 20 at the end: **steady**. The learning-rate decay lowered BPB by 0.1049 (mean of all runs 0.1055).

The run record is not marked complete; treat its numbers as provisional.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 67,168 | 4,157 | 16.2× |
| of which in the forward pass | 19,041 | 1,239 | 15.4× |
| Distinct operators | 34 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 3: block_size, compression_size, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.38 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 47.4% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/nsa.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded. The admitted configuration builds 1,381,293,832 parameters; the method card states 1,380,128,008.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 14,472 | 15,960 |
| Training throughput relative to Dense Baseline, same job | 0.66 | 0.63 |
| Median time per update, seconds | 9.06 | 8.21 |
| Peak memory per GPU, GiB | 97.3 | 85.4 |
| Model FLOPs utilisation | 45.4% | 50.0% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128. Sparse attention ran on the kernel backend, as in the formal run.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.14 T | 3.18 T | 0.99× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.53 G | 1.70 G | 0.90× |
| KV/index cache stored at 2,048 tokens of context, MiB | 285 | 276 | 1.03× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 112 | 276 | 0.41× |
| Growth of KV/index cache read per token of context | 4.3 KiB | 138.0 KiB | 0.031× |
| Decode arithmetic added per token of context, FLOPs | 4 k | 143 k | 0.03× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 9,138 | 3,710 | 2.5× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 20,771 | 0.35× | 0.099 | 4.4 |
| 8 | 31,926 | 0.46× | 0.513 | 6.9 |
| 64 | 33,817 | 0.47× | 3.876 | 27.7 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 32,610 tokens per second at 64 rows (0.48× the Dense Baseline). The faster of the two sparse execution paths is shown where both ran. Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 8.26.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 40.0 | 3.90× | 6,222 |
| 8 | 41.8 | 4.07× | 6,222 |
| 64 | 76.3 | 7.23× | 6,222 |

With a cache to read, 64 rows are estimated at 76 ms per token at 2,048 tokens of context and 76 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 99 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `SparseMixer.forward` | 43% | shared model code |
| `SparseMixer._projections` | 23% | shared model code |
| `block_indices` | 17% | shared model code |
| `ReferenceLM._block` | 5% | shared model code |
| `Block.forward` | 5% | shared model code |

## Design patterns

- [Sparse attention](../patterns/sparse-attention.md)

## Sources

- Paper: [Native Sparse Attention: Hardware-Aligned and Natively Trainable Sparse Attention](https://arxiv.org/abs/2502.11089)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/sparse.py
- Records: `results/methods/nsa.json`, `results/runs/nsa.json`
