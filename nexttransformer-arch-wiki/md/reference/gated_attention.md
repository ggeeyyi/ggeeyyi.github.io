# Gated Attention · elementwise

> A sigmoid gate computed from the block input scales every channel of every head's SDPA output before the output projection.

`gated_attention` · family **others** · 21 layers, FFN 6272 · 1.31 B parameters · training cost -0.652% from the anchor

## Mechanism

- Y' = Y ⊙ σ(X W_θ) on each head's SDPA output, before c_proj; X is the block's pre-normalized input
- W_θ: bias-free 1536 × 1536 output_gate, c_q's uniform initialization, AdamW (auxiliary group)
- 21 full-attention layers, FFN 6272, 11 value-embedding tables; RoPE, QK norm and the zero-initialized c_proj unchanged

The Dense Baseline's full causal attention with the paper's best gate (elementwise, head-specific, multiplicative, sigmoid): Y' = Y ⊙ σ(X W_θ), where Y is each head's SDPA output and X the block's pre-normalized input. W_θ is a bias-free 1536 × 1536 layer, output_gate, initialized with c_q's uniform rule and trained by AdamW in the auxiliary group, as the paper trained it; c_q, c_k, c_v and c_proj stay with Muon. The gate costs about 7% of the shared budget at 23 layers, so calibration reduced the depth to 21 layers and widened the FFN to 6272; the model has one value-embedding table fewer than Dense.

## Limits of this implementation

Single seed 42. Under the shared compute budget the gate is paid for with two of Dense's 23 layers and one value-embedding table, so the comparison with Dense mixes the gate with that depth and capacity change; Gated Attention · headwise keeps Dense's shell exactly. The official code fuses W_θ into q_proj and trains every weight with AdamW; here W_θ is a separate layer so that it can stay with AdamW while c_q uses Muon. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6667 | 25 of 45 |
| CORE at update 46,875 | 33.58 | 14 of 45 |
| BPB against Dense Baseline | +0.0023 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.8994 | 0.8460 | 0.8123 | 0.7939 | 0.7803 | 0.7675 | 0.6667 |
| Gap to Dense | −0.0015 | +0.0011 | −0.0002 | −0.0009 | −0.0022 | −0.0022 | +0.0023 |

Rank 16 at update 2,000, rank 25 at the end: **fast starter**. The learning-rate decay lowered BPB by 0.1008 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,432 | 4,157 | 1.1× |
| of which in the forward pass | 1,197 | 1,239 | 1.0× |
| Distinct operators | 32 | 32 |  |
| Plugin source, code lines | 63 | built in |  |
| Settings changed from Dense Baseline | 2: layers, mlp_width |  |  |
| Declared plugin options | 1 |  |  |
| Parameters | 1.31 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.60 B, 46.2% | 0.65 B, 48.3% | −50 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/gated-attention-20261105/gated_attention.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

## Measured on the reference hardware

Reference hardware: **NVIDIA H20**. Settings are on the [reference hardware](../tables/reference-hardware.md) page.

| Metric | Default path | Exact speedups |
|---|---:|---:|
| Training throughput, tokens per second per GPU | 22,120 | 24,013 |
| Training throughput relative to Dense Baseline, same job | 1.01 | 0.94 |
| Median time per update, seconds | 5.93 | 5.46 |
| Peak memory per GPU, GiB | 75.4 | 63.5 |
| Model FLOPs utilisation | 69.4% | 75.3% |
| GPU utilisation during the measured updates | 100% | 100% |

8 × NVIDIA H20-3e (140 GiB), 4 micro-batches of 16 rows per GPU and update, the formal 512-row update, bfloat16, the formal data stream, medians over the updates after the warm-up, the environment of the formal runs; PyTorch 2.9.1+cu128.

## Inference cost

Static figures come from a shape-only trace of the forward pass in evaluation mode; they are explained on the [inference cost](../tables/inference.md) page.

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Prefill arithmetic for one 2,048-token row, FLOPs | 3.15 T | 3.18 T | 0.99× |
| Decode arithmetic per token at 2,048 tokens of context, FLOPs | 1.67 G | 1.70 G | 0.99× |
| KV/index cache stored at 2,048 tokens of context, MiB | 252 | 276 | 0.91× |
| KV/index cache read per decoded token at 2,048 tokens of context, MiB | 252 | 276 | 0.91× |
| Growth of KV/index cache read per token of context | 126.0 KiB | 138.0 KiB | 0.913× |
| Decode arithmetic added per token of context, FLOPs | 131 k | 143 k | 0.91× |
| Operator calls of a one-token forward (eager B=1 op-launch proxy) | 3,624 | 3,710 | 1.0× |

Prefill measured on one NVIDIA H20: one forward of 2,048-token rows without gradient.

| Rows | Tokens per second | Against Dense | Seconds per forward | Peak memory, GiB |
|---:|---:|---:|---:|---:|
| 1 | 59,913 | 1.02× | 0.034 | 3.9 |
| 8 | 70,822 | 1.02× | 0.231 | 4.5 |
| 64 | 73,938 | 1.02× | 1.773 | 9.5 |

Logits are computed for the last position only, as a prompt needs. Scoring every position, as evaluation does, runs at 68,430 tokens per second at 64 rows (1.01× the Dense Baseline). Causality check passed: replacing the tokens from position 611 on moved the logits before it by 0.0e+00 of the logit spread, and those after it by 7.80.

Decode latency, measured as an eager `B=1` single-token forward proxy (operator launch overhead without KV-cache bandwidth or `torch.compile`/CUDA-graph fusion).

| Rows | Milliseconds per token | Against Dense | Operator calls |
|---:|---:|---:|---:|
| 1 | 10.9 | 1.06× | 1,924 |
| 8 | 11.0 | 1.07× | 1,924 |
| 64 | 11.2 | 1.06× | 1,924 |

With a cache to read, 64 rows are estimated at 29 ms per token at 2,048 tokens of context and 90 ms at 8,192 (the model on the [measured decode cost](../tables/decode.md) page). The repository has no incremental decoder for this method, so generation reruns the whole prefix for every new token: 34 ms per token at 2,048 tokens of context.

Where the operator calls of a one-token forward come from:

| Component | Share of the calls | Defined in |
|---|---:|---|
| `GatedAttention.forward` | 67% | the method's plugin |
| `ReferenceLM._block` | 12% | shared model code |
| `Block.forward` | 10% | shared model code |
| `FlexibleMLP.forward` | 9% | shared model code |

## Design patterns

- [Attention output gates](../patterns/attention-output-gates.md)

## Sources

- Paper: [Gated Attention for Large Language Models: Non-linearity, Sparsity, and Attention-Sink-Free](https://arxiv.org/abs/2505.06708)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/gated_attention/__init__.py
- Records: `results/methods/gated_attention.json`, `results/runs/gated_attention.json`
