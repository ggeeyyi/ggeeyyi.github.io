# Manifold-Constrained Hyper-Connections · mHC

> Hyper-connections whose stream mixing is kept close to doubly stochastic.

`mhc` · family **residual** · 23 layers, FFN 6016 · 1.35 B parameters · training cost +0.042% from the anchor

## Mechanism

- Flattened 4×1536 stream with parameter-free RMSNorm and one 6144×24 projection for read, write and mixing logits
- Read = σ, write = 2σ; residual mixing = 20 log-space Sinkhorn-Knopp normalizations (rows sum to one, columns approximately)
- 23 full-attention layers, FFN 6016, value embeddings; coefficients in at least FP32

mHC with four streams on the full-attention shell: a single projection of the flattened 4×1536 stream produces the read, write and residual-mixing logits; the read and write gates are sigmoids, and the residual mixing matrix is projected toward the doubly stochastic manifold with 20 Sinkhorn-Knopp iterations computed in log space. Calibration narrowed the FFN to 6016 to stay within the shared budget.

## Limits of this implementation

Single seed 42. Compare with Standard Residual, accounting for the narrower FFN (6016 vs 6144). The run switched to log-space Sinkhorn at update 31,500 after a non-finite gradient. Twenty Sinkhorn iterations approximate doubly stochastic mixing.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6589 | 6 of 45 |
| CORE at update 46,875 | 35.33 | 6 of 45 |
| BPB against Dense Baseline | −0.0056 | |
| BPB against Standard Residual | −0.0123 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9096 | 0.8462 | 0.8103 | 0.7887 | 0.7744 | 0.7604 | 0.6589 |
| Gap to Dense | +0.0087 | +0.0013 | −0.0022 | −0.0062 | −0.0081 | −0.0093 | −0.0056 |

Rank 10 at update 2,000, rank 6 at the end: **steady**. The learning-rate decay lowered BPB by 0.1015 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 29,397 | 4,157 | 7.1× |
| of which in the forward pass | 13,083 | 1,239 | 10.6× |
| Distinct operators | 35 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 4: mlp_width, residual_gate_init, residual_streams, sinkhorn_iterations |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.35 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.3% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/mhc.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 13,413 | 14,504 |
| Training throughput relative to Dense Baseline, same job | 0.61 | 0.57 |
| Median time per update, seconds | 9.77 | 9.04 |
| Peak memory per GPU, GiB | 116.3 | 104.3 |
| Model FLOPs utilisation | 42.4% | 45.8% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.18 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.70 G | 1.70 G | 1.00× |
| KV/index cache stored at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 276 | 276 | 1.00× |
| Growth of KV/index cache read per token of context | 138.0 KiB | 138.0 KiB | 1.000× |
| Decode arithmetic added per token of context, FLOPs | 143 k | 143 k | 1.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 24,857 | 3,710 | 6.7× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 22,460 | 0.38× | 0.091 | 4.0 |
| 8 | 39,428 | 0.57× | 0.416 | 4.8 |
| 64 | 43,069 | 0.59× | 3.043 | 11.3 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 41,157 tokens per second at 64 rows (0.61× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 2.92.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 79.0 | 7.70× | 18,965 |
| 8 | 79.9 | 7.78× | 18,965 |
| 64 | 80.9 | 7.67× | 18,965 |

With a cache to read, 64 rows are estimated at 81 ms per token at 2,048 tokens of context and 97 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 91 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `normalize` | 67% | shared model code |
| `CausalSelfAttention.forward` | 10% | shared model code |
| `ManifoldHyperConnection.maps` | 9% | shared model code |
| `ManifoldHyperConnection.read` | 9% | shared model code |

## Design patterns

- [Multi-stream residual (hyper-connections)](../patterns/multi-stream-residual.md)

## Sources

- Paper: [mHC: Manifold-Constrained Hyper-Connections](https://arxiv.org/abs/2512.24880)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/residual.py
- Records: `results/methods/mhc.json`, `results/runs/mhc.json`
