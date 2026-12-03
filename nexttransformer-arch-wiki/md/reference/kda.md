# Kimi Delta Attention · KDA

> Apply fine-grained forgetting before delta correction.

`kda` · family **linear** · 23 layers, FFN 6144 · 1.41 B parameters · training cost +0.429% from the anchor

## Mechanism

- Feature-wise state decay followed by a delta update
- Causal convolution of width 4, Q/K L2 normalization, β and a learned decay bias
- Trained with FLA chunk kernels (chunk 64) and a fused causal convolution; FP64 recurrent oracle checks

Feature-wise decay first updates the memory, then a delta rule corrects the decayed state. The adaptation transfers only the KDA mixer, without the complete Kimi Linear hybrid architecture or MoE.

## Limits of this implementation

The KDA mixer only, without Kimi Linear's MLA layers or MoE. The repository keeps constant 0/−3 gate initialization rather than Kimi's. The published formal run is the restarted KDA v2; a generation state cache is not implemented.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6644 | 16 of 45 |
| CORE at update 46,875 | 31.06 | 31 of 45 |
| BPB against Dense Baseline | −0.0001 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9270 | 0.8608 | 0.8214 | 0.7968 | 0.7797 | 0.7639 | 0.6644 |
| Gap to Dense | +0.0261 | +0.0159 | +0.0089 | +0.0020 | −0.0027 | −0.0059 | −0.0001 |

Rank 26 at update 2,000, rank 16 at the end: **slow starter**. The learning-rate decay lowered BPB by 0.0995 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 26,881 | 4,157 | 6.5× |
| of which in the forward pass | 7,426 | 1,239 | 6.0× |
| Distinct operators | 40 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 2: backend, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.41 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 46.3% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/kda.json`), with the `fla_chunk64` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 18,968 | 20,298 |
| Training throughput relative to Dense Baseline, same job | 0.87 | 0.80 |
| Median time per update, seconds | 6.91 | 6.46 |
| Peak memory per GPU, GiB | 123.3 | 111.4 |
| Model FLOPs utilisation | 60.1% | 64.4% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.19 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.56 G | 1.70 G | 0.92× |
| KV/index cache stored at 2,048 tokens of context, MiB | 0 | 276 | 0.00× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 0 | 276 | 0.00× |
| Growth of KV/index cache read per token of context | 0.0 KiB | 138.0 KiB | 0.000× |
| Fixed recurrent / conv state per row, MiB | 17.9 | 0.0 | – |
| Decode arithmetic added per token of context, FLOPs | 0 k | 143 k | 0.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 7,505 | 3,710 | 2.0× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 41,666 | 0.71× | 0.049 | 4.2 |
| 8 | 66,418 | 0.96× | 0.247 | 5.2 |
| 64 | 69,432 | 0.96× | 1.888 | 12.7 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 64,446 tokens per second at 64 rows (0.95× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 8.20.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 46.4 | 4.52× | 2,818 |
| 8 | 42.9 | 4.18× | 2,818 |
| 64 | 43.5 | 4.12× | 2,818 |

The table runs this method's chunk kernel on one token. On the reference backend a one-token forward is one step of the recurrence, which is what a decoder would run: 37.7 ms per token (3.74× the Dense Baseline).

Decode measured token by token with a step decoder written for the measurement; see [measured decode cost](../tables/decode.md).

| Context, tokens | 1 row, ms per token | 8 rows | 64 rows | State per row, MiB |
|---:|---:|---:|---:|---:|
| 512 | 22.4 | 22.3 | 22.9 | 18 |
| 2,048 | 21.7 | 22.3 | 22.9 | 18 |
| 8,192 | 21.7 | 22.2 | 23.0 | 18 |
| 16,384 | 21.8 | 22.3 | 22.9 | 18 |

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `LinearMixer.forward` | 33% | shared model code |
| `_kda_chunks` | 29% | shared model code |
| `CausalDepthwise.forward` | 8% | shared model code |
| `_to_chunks` | 8% | shared model code |
| `ReferenceLM._block` | 6% | shared model code |

## Design patterns

- [Linear state mixers](../patterns/linear-state-mixers.md)

## Sources

- Paper: [Kimi Linear: An Expressive, Efficient Attention Architecture](https://arxiv.org/abs/2510.26692)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/linear.py
- Records: `results/methods/kda.json`, `results/runs/kda.json`
