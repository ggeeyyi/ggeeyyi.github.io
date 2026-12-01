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

- [Attention output gates](../patterns/attention-output-gates.md)

## Sources

- Paper: [Gated Attention for Large Language Models: Non-linearity, Sparsity, and Attention-Sink-Free](https://arxiv.org/abs/2505.06708)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/gated_attention/__init__.py
- Records: `results/methods/gated_attention.json`, `results/runs/gated_attention.json`
