# RetNet · Retention

> Retain memory across several decay timescales.

`retnet` · family **linear** · 23 layers, FFN 6144 · 1.41 B parameters · training cost -0.906% from the anchor

## Mechanism

- Head-specific fixed decay rates for the retention state
- Rotary positional structure and an output gate
- Per-head RMSNorm; trained with FLA chunk kernels with FP32 state

Different attention heads use different fixed decay rates. Retention state and positional structure preserve historical information. Per-head RMSNorm replaces the paper’s GroupNorm to fit the common backbone.

## Limits of this implementation

Normalization differs from the original paper, so this is a native adaptation. An efficient generation cache is not provided.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6797 | 38 of 45 |
| CORE at update 46,875 | 29.36 | 38 of 45 |
| BPB against Dense Baseline | +0.0152 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9387 | 0.8768 | 0.8381 | 0.8148 | 0.7989 | 0.7835 | 0.6797 |
| Gap to Dense | +0.0378 | +0.0319 | +0.0256 | +0.0200 | +0.0164 | +0.0138 | +0.0152 |

Rank 38 at update 2,000, rank 38 at the end: **steady**. The learning-rate decay lowered BPB by 0.1038 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 12,828 | 4,157 | 3.1× |
| of which in the forward pass | 4,620 | 1,239 | 3.7× |
| Distinct operators | 38 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 2: backend, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.41 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 46.4% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/retnet.json`), with the `fla_chunk64` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

Training throughput, step time, peak memory and utilisation are not measured yet for this method.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.14 T | 3.18 T | 0.99× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.54 G | 1.69 G | 0.91× |
| Cached keys and values read per decoded token at 2,048 tokens of context, MiB | 0 | 272 | 0.00× |
| Decode arithmetic added per token of context, FLOPs | 0 k | 143 k | 0.00× |
| Operator calls of a one-token forward | 7,880 | 3,694 | 2.1× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 60,904 | 1.04× | 0.034 | 4.2 |
| 8 | 73,111 | 1.05× | 0.224 | 5.0 |
| 64 | 76,659 | 1.05× | 1.710 | 11.2 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 70,742 tokens per second at 64 rows (1.05× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.75.

Decode is not measured: the method has no incremental decoder, so generation reruns the whole prefix for every new token (34 ms per token at 2,048 tokens of context on NVIDIA H20).

## Design patterns

- [Linear state mixers](../patterns/linear-state-mixers.md)

## Sources

- Paper: [Retentive Network: A Successor to Transformer for Large Language Models](https://arxiv.org/abs/2307.08621)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/linear.py
- Records: `results/methods/retnet.json`, `results/runs/retnet.json`
