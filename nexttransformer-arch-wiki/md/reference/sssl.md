# SSSL

> Short, short, short, long. The historical reference.

`sssl` · family **others** · 24 layers, FFN 6144 · 1.38 B parameters · training cost +0.000% from the anchor

## Mechanism

- 24 independent blocks, each with its own parameters
- Native SSSL window schedule, ending with a long-window layer
- A common data budget and evaluation protocol

The existing nanochat d24 model uses an SSSL schedule: three local-attention layers followed by one full causal layer, with a final long-window layer. Its historical runs, checkpoints and cost definitions are preserved. It is distinct from the planned all-layer full-attention Dense Baseline.

## Limits of this implementation

Historical SSSL measurements are not results for the new full-attention Dense Baseline. The reference ledger and historical matrix estimate also use different accounting rules.

## Result

No audited final result under the reference protocol.

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,289 | 4,157 | 1.0× |
| of which in the forward pass | 1,283 | 1,239 | 1.0× |
| Distinct operators | 32 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 2: layers, window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.38 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 47.3% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/xsa-20261114/dense.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

Training throughput, step time, peak memory and utilisation are not measured for this method: it has no admitted configuration in the repository.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.17 T | 3.18 T | 1.00× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.59 G | 1.70 G | 0.94× |
| KV/index cache stored at 2,048 tokens of context, MiB | 126 | 276 | 0.46× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 126 | 276 | 0.46× |
| Growth of KV/index cache read per token of context | 36.0 KiB | 138.0 KiB | 0.261× |
| Decode arithmetic added per token of context, FLOPs | 37 k | 143 k | 0.26× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 3,769 | 3,710 | 1.0× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 † | 45,681 | 0.82× | 0.045 | 4.7 |
| 8 † | 52,204 | 0.81× | 0.314 | 10.2 |
| 64 † | 54,176 | 0.80× | 2.419 | 53.5 |

Logits are computed for the last position only, as a prompt needs. † With the logits of every position: this method's readout could not be reduced to the last position. Scoring every position, as evaluation does, runs at 54,176 tokens per second at 64 rows (0.80× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.74.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 10.6 | 1.03× | 1,969 |
| 8 | 10.6 | 1.03× | 1,969 |
| 64 | 10.8 | 1.02× | 1,969 |

With a cache to read, 64 rows are estimated at 19 ms per token at 2,048 tokens of context and 36 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `CausalSelfAttention.forward` | 69% | shared model code |
| `Block.forward` | 11% | shared model code |
| `MLP.forward` | 10% | shared model code |
| `ReferenceLM.forward` | 10% | shared model code |

## Sources

- Paper: [nanochat · GPT d24 implementation](https://github.com/karpathy/nanochat/tree/92d63d4e8bb4df75c3b71618f31ddde2378b2bcd)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/native/model.py
- Records: `results/methods/sssl.json`, `results/runs/sssl.json`
