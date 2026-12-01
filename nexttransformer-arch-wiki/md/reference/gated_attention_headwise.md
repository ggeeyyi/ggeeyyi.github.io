# Gated Attention · headwise

> One sigmoid gate per head, computed from the block input, scales each head's SDPA output before the output projection.

`gated_attention_headwise` · family **others** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.107% from the anchor

## Mechanism

- Y'_h = Y_h · σ(X w_h) for each of the 12 heads, before c_proj; X is the block's pre-normalized input
- w: bias-free 1536 × 12 output_gate, c_q's uniform initialization, AdamW (auxiliary group)
- Dense's shell otherwise: 23 full-attention layers, FFN 6144, value embeddings, RoPE and QK norm

The Dense Baseline's full causal attention with the paper's headwise gate: each head's SDPA output Y_h is multiplied by one score σ(X w_h), where X is the block's pre-normalized input. The scores come from a bias-free 1536 × 12 layer, output_gate, initialized with c_q's uniform rule and trained by AdamW in the auxiliary group; c_q, c_k, c_v and c_proj stay with Muon. The gate adds 0.42M parameters and 0.06% compute, so the calibrated shell is Dense's own: 23 layers, FFN 6144, 12 value-embedding tables.

## Limits of this implementation

Single seed 42. It differs from the Dense Baseline only by the gate, so the pair isolates the headwise gate at matched compute. The official code appends the gate scores to q_proj and trains every weight with AdamW; here they come from a separate layer so that they can stay with AdamW while c_q uses Muon. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6647 | 18 of 45 |
| CORE at update 46,875 | 34.27 | 10 of 45 |
| BPB against Dense Baseline | +0.0002 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.8993 | 0.8437 | 0.8113 | 0.7930 | 0.7822 | 0.7696 | 0.6647 |
| Gap to Dense | −0.0016 | −0.0012 | −0.0012 | −0.0019 | −0.0003 | −0.0001 | +0.0002 |

Rank 13 at update 2,000, rank 18 at the end: **steady**. The learning-rate decay lowered BPB by 0.1049 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 4,824 | 4,157 | 1.2× |
| of which in the forward pass | 1,308 | 1,239 | 1.1× |
| Distinct operators | 32 | 32 |  |
| Plugin source, code lines | 63 | built in |  |
| Settings changed from Dense Baseline | 0 |  |  |
| Declared plugin options | 1 |  |  |
| Parameters | 1.36 B | 1.36 B | 1.0× |
| Lookup parameters (read by index, not by a matrix product) | 0.65 B, 48.2% | 0.65 B, 48.3% | +0 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/gated-attention-20261105/gated_attention_headwise.json`), with the `reference` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/gated_attention_headwise/__init__.py
- Records: `results/methods/gated_attention_headwise.json`, `results/runs/gated_attention_headwise.json`
