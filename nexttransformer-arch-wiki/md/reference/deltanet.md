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

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

Training throughput, step time, peak memory and utilisation are not measured yet for this method.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.17 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.55 G | 1.69 G | 0.92× |
| Cached keys and values read per decoded token at 2,048 tokens of context, MiB | 0 | 272 | 0.00× |
| Decode arithmetic added per token of context, FLOPs | 0 k | 143 k | 0.00× |
| Operator calls of a one-token forward | 4,786 | 3,694 | 1.3× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 647 | 0.01× | 3.167 | 4.3 |
| 8 | 5,206 | 0.07× | 3.147 | 5.1 |
| 64 | 8,108 | 0.11× | 16.165 | 11.7 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 8,061 tokens per second at 64 rows (0.12× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.67.

Decode is not measured: the method has no incremental decoder, so generation reruns the whole prefix for every new token (3,167 ms per token at 2,048 tokens of context on NVIDIA H20).

## Design patterns

- [Linear state mixers](../patterns/linear-state-mixers.md)

## Sources

- Paper: [Parallelizing Linear Transformers with the Delta Rule over Sequence Length](https://arxiv.org/abs/2406.06484)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/linear.py
- Records: `results/methods/deltanet.json`, `results/runs/deltanet.json`
