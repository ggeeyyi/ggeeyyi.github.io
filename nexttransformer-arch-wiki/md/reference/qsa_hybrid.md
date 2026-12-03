# Hybrid GDN + QSA

> Three gated delta blocks, then one sparse-attention block.

`qsa_hybrid` · family **hybrid** · 24 layers, FFN 5760 · 1.41 B parameters · training cost +0.412% from the anchor

## Mechanism

- (GDN, GDN, GDN, QSA) × 6
- QSA: 256-token budget, compression 4, indexer with auxiliary loss on QSA layers only
- 512 dense burn-in updates, then joint sparse training; FFN 5760

Repeats GDN, GDN, GDN, QSA across 24 layers. GDN layers reuse the linear family's gated delta rule; QSA layers reuse the sparse family's selection with a 256-token budget, compression 4 and its indexer. The QSA positions train densely for the first 512 updates, then switch to sparse attention within the same budget.

## Limits of this implementation

Single-seed result under the fixed 2K-context protocol. Gated attention, n-grams, MoE, multi-token prediction and long-context continued pretraining of the source model are not reproduced. CORE used an original-shape CUDA-graph wrapper with native forward equality checks; its sources and bounded validation evidence are archived with the run. Timings include site pacing. Long-context quality and deployment speed require separate measurements.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6638 | 13 of 45 |
| CORE at update 46,875 | 33.00 | 20 of 45 |
| BPB against Dense Baseline | −0.0007 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 1.0228 | 0.8580 | 0.8218 | 0.7979 | 0.7803 | 0.7636 | 0.6638 |
| Gap to Dense | +0.1219 | +0.0131 | +0.0093 | +0.0030 | −0.0022 | −0.0061 | −0.0007 |

Rank 27 at update 2,000, rank 13 at the end: **slow starter**. The learning-rate decay lowered BPB by 0.0998 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 38,677 | 4,157 | 9.3× |
| of which in the forward pass | 16,355 | 1,239 | 13.2× |
| Distinct operators | 47 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 3: backend, layers, mlp_width |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.41 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 46.6% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/qsa_hybrid.json`), with the `fla_chunk64` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 19,372 | 20,897 |
| Training throughput relative to Dense Baseline, same job | 0.89 | 0.82 |
| Median time per update, seconds | 6.77 | 6.27 |
| Peak memory per GPU, GiB | 105.4 | 94.5 |
| Model FLOPs utilisation | 62.5% | 67.5% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128. Sparse attention ran on the kernel backend, as in the formal run.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.17 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.55 G | 1.70 G | 0.91× |
| KV/index cache stored at 2,048 tokens of context, MiB | 73 | 276 | 0.26× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 9.8 | 276 | 0.04× |
| Growth of KV/index cache read per token of context | 0.4 KiB | 138.0 KiB | 0.003× |
| Fixed recurrent / conv state per row, MiB | 14.0 | 0.0 | – |
| Decode arithmetic added per token of context, FLOPs | 3 k | 143 k | 0.02× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 8,826 | 3,710 | 2.4× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 34,828 | 0.59× | 0.059 | 4.2 |
| 8 | 64,110 | 0.92× | 0.256 | 5.2 |
| 64 | 67,551 | 0.93× | 1.940 | 13.1 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 62,978 tokens per second at 64 rows (0.93× the Dense Baseline). The faster of the two sparse execution paths is shown where both ran. Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.50.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 46.2 | 4.51× | 3,761 |
| 8 | 46.6 | 4.54× | 3,767 |
| 64 | 47.1 | 4.47× | 3,767 |

The table runs this method's chunk kernel on one token. On the reference backend a one-token forward is one step of the recurrence, which is what a decoder would run: 38.4 ms per token (3.82× the Dense Baseline). With a cache to read, 64 rows are estimated at 39 ms per token at 2,048 tokens of context and 39 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 59 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `_gdn_chunks` | 23% | shared model code |
| `LinearMixer.forward` | 17% | shared model code |
| `partial_rope` | 8% | shared model code |
| `SparseMixer._projections` | 7% | shared model code |
| `SparseMixer.forward` | 6% | shared model code |

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [Qwen3.8-Next technical report · §2.1.2 QSA](https://arxiv.org/html/2608.30320v1#S2.SS1.SSS2)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/4926c5de832968957cd84411b1fa24ca0ada81c4/nexttransformer/models/lm.py
- Records: `results/methods/qsa_hybrid.json`, `results/runs/qsa_hybrid.json`
