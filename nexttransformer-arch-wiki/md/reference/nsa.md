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

- [Sparse attention](../patterns/sparse-attention.md)

## Sources

- Paper: [Native Sparse Attention: Hardware-Aligned and Natively Trainable Sparse Attention](https://arxiv.org/abs/2502.11089)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/sparse.py
- Records: `results/methods/nsa.json`, `results/runs/nsa.json`
