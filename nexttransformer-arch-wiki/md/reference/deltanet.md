# DeltaNet

> Correct matrix memory using the current prediction error.

`deltanet` · family **linear** · 25 layers, FFN 6144 · 1.46 B parameters · training cost +0.055% from the anchor

## Mechanism

- S ← S + k[β(v − kᵀS)]ᵀ, followed by output qᵀS
- Causal convolution of width 4, SiLU, Q/K L2 normalization and sigmoid β
- FP32 state, reset at packed-row boundaries

The previous state predicts the current value, then the key and write strength β update the memory. Unlike simple KV accumulation, the delta rule can correct information already stored in the state.

## Limits of this implementation

A token-by-token mathematical scan is not an efficient chunked training kernel. A generation cache is not provided. The completed run uses a separately frozen FLA fused-recurrent backend and an operator-level cost ledger with backward replay; see its evidence and source patch. It does not establish a fused backend in the current code.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6760 | 37 of 45 |
| CORE at update 46,875 | 28.34 | 39 of 45 |
| BPB against Dense Baseline | +0.0115 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9471 | 0.8780 | 0.8390 | 0.8152 | 0.7991 | 0.7833 | 0.6760 |
| Gap to Dense | +0.0462 | +0.0331 | +0.0265 | +0.0203 | +0.0166 | +0.0136 | +0.0115 |

Rank 39 at update 2,000, rank 37 at the end: **steady**. The learning-rate decay lowered BPB by 0.1073 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 1,286,745 | 4,157 | 309.5× |
| of which in the forward pass | 410,819 | 1,239 | 331.6× |
| Distinct operators | 35 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 2: layers, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.46 B | 1.36 B | 1.1× |
| Lookup parameters (read by index, not by a matrix product) | 0.70 B, 48.1% | 0.65 B, 48.3% | +50 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/deltanet.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- [Linear state mixers](../patterns/linear-state-mixers.md)

## Sources

- Paper: [Parallelizing Linear Transformers with the Delta Rule over Sequence Length](https://arxiv.org/abs/2406.06484)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/linear.py
- Records: `results/methods/deltanet.json`, `results/runs/deltanet.json`
