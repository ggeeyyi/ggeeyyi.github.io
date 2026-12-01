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

Reference hardware: **NVIDIA H200**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Value |
|---|---:|
| Training throughput, tokens per second per GPU | not measured |
| Training throughput relative to Dense Baseline, same machine | not measured |
| Median step time at the formal batch, seconds | not measured |
| Peak memory per GPU, GiB | not measured |
| Model FLOPs utilisation | not measured |
| Decode throughput, tokens per second (batch 1 and 64) | not measured |
| Prefill latency at 2,048 tokens, seconds | not measured |

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [Qwen3.8-Next technical report · §2.1.2 QSA](https://arxiv.org/html/2608.30320v1#S2.SS1.SSS2)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/4926c5de832968957cd84411b1fa24ca0ada81c4/nexttransformer/models/lm.py
- Records: `results/methods/qsa_hybrid.json`, `results/runs/qsa_hybrid.json`
