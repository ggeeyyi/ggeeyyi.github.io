# Hybrid DeltaNet + MHA

> DeltaNet everywhere except two full-attention layers.

`deltanet_hybrid` · family **hybrid** · 24 layers, FFN 6400 · 1.40 B parameters · training cost +0.063% from the anchor

## Mechanism

- 24 layers: full causal MHA at layers 2 and 13, DeltaNet elsewhere
- DeltaNet with chunked delta-rule training; linear state resets at packed rows
- FFN 6400; one joint next-token stage, no auxiliary loss

The DeltaNet global-hybrid layout: full causal multi-head attention at layers 2 and 13 of 24, DeltaNet in the other 22 layers. DeltaNet reuses the linear family's projections, causal convolution, beta, q/k normalization and output normalization, trained with FLA's chunked delta rule. Native MHA, ReLU² FFN, smear, backout and residual/x0 coefficients are retained.

## Limits of this implementation

Single seed 42. The native-MHA adaptation of the paper's global hybrid, not its separate local-MQA variant. Trained with FLA chunked DeltaNet and deterministic SDPA without FlashAttention for MHA. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6703 | 29 of 45 |
| CORE at update 46,875 | 29.90 | 36 of 45 |
| BPB against Dense Baseline | +0.0059 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9309 | 0.8675 | 0.8302 | 0.8062 | 0.7908 | 0.7765 | 0.6703 |
| Gap to Dense | +0.0300 | +0.0227 | +0.0177 | +0.0113 | +0.0083 | +0.0067 | +0.0059 |

Rank 36 at update 2,000, rank 29 at the end: **slow starter**. The learning-rate decay lowered BPB by 0.1061 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 19,983 | 4,157 | 4.8× |
| of which in the forward pass | 6,085 | 1,239 | 4.9× |
| Distinct operators | 37 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 3: backend, layers, mlp_width |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.40 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 46.6% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/deltanet_hybrid.json`), with the `fla_chunk64` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 21,327 | 23,049 |
| Training throughput relative to Dense Baseline, same job | 0.97 | 0.91 |
| Median time per update, seconds | 6.15 | 5.69 |
| Peak memory per GPU, GiB | 89.6 | 77.7 |
| Model FLOPs utilisation | 67.4% | 72.8% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.17 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.56 G | 1.70 G | 0.92× |
| KV/index cache stored at 2,048 tokens of context, MiB | 24 | 276 | 0.09× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 24 | 276 | 0.09× |
| Growth of KV/index cache read per token of context | 12.0 KiB | 138.0 KiB | 0.087× |
| Fixed recurrent / conv state per row, MiB | 17.1 | 0.0 | – |
| Decode arithmetic added per token of context, FLOPs | 12 k | 143 k | 0.09× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 6,256 | 3,710 | 1.7× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 57,616 | 0.98× | 0.036 | 4.2 |
| 8 | 71,953 | 1.04× | 0.228 | 4.8 |
| 64 | 74,893 | 1.03× | 1.750 | 9.9 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 69,348 tokens per second at 64 rows (1.03× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.80.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 33.9 | 3.30× | 2,217 |
| 8 | 34.2 | 3.33× | 2,217 |
| 64 | 34.7 | 3.29× | 2,217 |

The table runs this method's chunk kernel on one token. On the reference backend a one-token forward is one step of the recurrence, which is what a decoder would run: 28.0 ms per token (2.79× the Dense Baseline). With a cache to read, 64 rows are estimated at 29 ms per token at 2,048 tokens of context and 29 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 36 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `_gdn_chunks` | 27% | shared model code |
| `LinearMixer.forward` | 27% | shared model code |
| `CausalDepthwise.forward` | 9% | shared model code |
| `ReferenceLM._block` | 8% | shared model code |
| `_to_chunks` | 7% | shared model code |

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [Parallelizing Linear Transformers with the Delta Rule over Sequence Length](https://arxiv.org/abs/2406.06484)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/lm.py
- Records: `results/methods/deltanet_hybrid.json`, `results/runs/deltanet_hybrid.json`
