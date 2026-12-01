# SimpleHC

> Four residual streams with identity transitions, full-state read/write gates, and gate inputs shared over four sublayers.

`simplehc` · family **residual** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.441% from the anchor

## Mechanism

- Four 1536-wide streams with identity residual transitions: no learned stream-mixing matrix or Sinkhorn projection
- Groups of 4 sublayers (11×4 + 2 over 46 sublayers) share one normalized 6144-wide gate input; read = σ, write = 2σ
- Intra-group scalar corrections d_{j,k} = h_pre_j · h_post_k propagate outputs without materializing intermediate 4×1536 states

SimpleHC on the full-attention shell: the embedding is replicated into four 1536-wide streams, each sublayer reads a weighted sum of the streams and adds its weighted output back without stream-to-stream mixing (identity transitions), and consecutive groups of four sublayers generate their sigmoid read and 2·sigmoid write gates from one normalized group-entry state. Within each group, earlier sublayer outputs reach later sublayer inputs through exact scalar dot-product corrections d_{j,k} = h_pre_j · h_post_k, writing back to the four streams once at the group boundary. Keeps Dense's 23 layers and FFN 6144 at +0.441% of the shared budget.

## Limits of this implementation

Single seed 42. Read results as paired differences from Standard Residual (both use 23 full-attention layers and FFN 6144; mHC narrows FFN to 6016). Expresses the paper's shared-memory-access algebra in PyTorch without its fused DeepGEMM/Triton kernels; gate parameters train in the shared auxiliary AdamW group without weight decay. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6601 | 7 of 45 |
| CORE at update 46,875 | 35.11 | 7 of 45 |
| BPB against Dense Baseline | −0.0044 | |
| BPB against Standard Residual | −0.0111 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9046 | 0.8436 | 0.8086 | 0.7887 | 0.7756 | 0.7617 | 0.6601 |
| Gap to Dense | +0.0037 | −0.0013 | −0.0039 | −0.0062 | −0.0068 | −0.0080 | −0.0044 |

Rank 6 at update 2,000, rank 7 at the end: **steady**. The learning-rate decay lowered BPB by 0.1016 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 5,600 | 4,157 | 1.3× |
| of which in the forward pass | 1,493 | 1,239 | 1.2× |
| Distinct operators | 31 | 32 |  |
| Plugin source, code lines | 82 | built in |  |
| Settings changed from Dense Baseline | 0 |  |  |
| Declared plugin options | 4 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.2% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/simplehc-20261113/simplehc.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

Training throughput, step time, peak memory and utilisation are not measured yet for this method.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.19 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.70 G | 1.69 G | 1.00× |
| Cached keys and values read per decoded token at 2,048 tokens of context, MiB | 272 | 272 | 1.00× |
| Decode arithmetic added per token of context, FLOPs | 143 k | 143 k | 1.00× |
| Operator calls of a one-token forward | 5,584 | 3,694 | 1.5× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 46,805 | 0.80× | 0.044 | 4.0 |
| 8 | 54,854 | 0.79× | 0.299 | 5.1 |
| 64 | 57,030 | 0.78× | 2.298 | 13.6 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 53,756 tokens per second at 64 rows (0.80× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 4.51.

Decode is not measured: the method has no incremental decoder, so generation reruns the whole prefix for every new token (44 ms per token at 2,048 tokens of context on NVIDIA H20).

## Design patterns

- [Multi-stream residual (hyper-connections)](../patterns/multi-stream-residual.md)

## Sources

- Paper: [On the Design of Hyper-Connections: Simplification, Stability, and Scalability](https://arxiv.org/abs/2611.05984)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/simplehc/__init__.py
- Records: `results/methods/simplehc.json`, `results/runs/simplehc.json`
