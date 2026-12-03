# Gated Linear Attention · GLA

> Use input-dependent forgetting to control matrix memory.

`gla` · family **linear** · 23 layers, FFN 6144 · 1.41 B parameters · training cost -0.650% from the anchor

## Mechanism

- S ← diag(g)S + kvᵀ, followed by a query readout
- A rank-16 gate projection and a SiLU output gate
- FP32 state, without importing softmax attention’s RoPE or Q/K normalization

A feature-wise gate decays the previous state before the current KV update is added. A low-rank gate projection provides input-dependent forgetting, while a SiLU output gate controls the readout.

## Limits of this implementation

The reference is a readable recurrent scan, not the paper’s hardware-efficient chunked kernel. The completed run uses a separately frozen FLA fused-recurrent backend and an operator-level cost ledger with backward replay; see its evidence and source patch. It does not establish a fused backend in the current code.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6663 | 24 of 45 |
| CORE at update 46,875 | 31.11 | 30 of 45 |
| BPB against Dense Baseline | +0.0019 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9252 | 0.8611 | 0.8225 | 0.7998 | 0.7834 | 0.7680 | 0.6663 |
| Gap to Dense | +0.0243 | +0.0162 | +0.0100 | +0.0050 | +0.0009 | −0.0018 | +0.0019 |

Rank 30 at update 2,000, rank 24 at the end: **slow starter**. The learning-rate decay lowered BPB by 0.1016 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 759,040 | 4,157 | 182.6× |
| of which in the forward pass | 236,506 | 1,239 | 190.9× |
| Distinct operators | 36 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 1: window_pattern |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 1.41 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 46.4% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/gla.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 454 | – |
| Training throughput relative to Dense Baseline, same job | 0.021 | – |
| Median time per update, seconds | 289 | – |
| Peak memory per GPU, GiB | 96.1 | – |
| Model FLOPs utilisation | 1.4% | – |
| GPU utilisation during the measured updates | 43% | – |

1 × NVIDIA H20-3e (140 GiB), 8 micro-batches of 2 rows per GPU and update, 16 rows per optimizer step vs the 64-row formal per-GPU cadence (step time linearly scaled to 64 rows; optimizer runs 4× per 64 rows), bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128. It ran out of memory at 16 and 8 rows per micro-batch. Not completed: the exact path did not complete at 16 or 8 rows per micro-batch.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.15 T | 3.18 T | 0.99× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.54 G | 1.70 G | 0.91× |
| KV/index cache stored at 2,048 tokens of context, MiB | 0 | 276 | 0.00× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 0 | 276 | 0.00× |
| Growth of KV/index cache read per token of context | 0.0 KiB | 138.0 KiB | 0.000× |
| Fixed recurrent / conv state per row, MiB | 17.2 | 0.0 | – |
| Decode arithmetic added per token of context, FLOPs | 0 k | 143 k | 0.00× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 4,009 | 3,710 | 1.1× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 1,128 | 0.02× | 1.815 | 4.2 |
| 8 | 7,797 | 0.11× | 2.101 | 5.2 |
| 64 | 9,783 | 0.13× | 13.399 | 12.7 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 9,666 tokens per second at 64 rows (0.14× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.70.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 13.8 | 1.34× | 2,358 |
| 8 | 13.9 | 1.36× | 2,358 |
| 64 | 14.1 | 1.34× | 2,358 |

The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 1,815 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `LinearMixer.forward` | 50% | shared model code |
| `recurrent_attention` | 17% | shared model code |
| `ReferenceLM._block` | 11% | shared model code |
| `Block.forward` | 10% | shared model code |
| `MLP.forward` | 9% | shared model code |

## Design patterns

- [Linear state mixers](../patterns/linear-state-mixers.md)

## Sources

- Paper: [Gated Linear Attention Transformers with Hardware-Efficient Training](https://arxiv.org/abs/2312.06635)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/linear.py
- Records: `results/methods/gla.json`, `results/runs/gla.json`
