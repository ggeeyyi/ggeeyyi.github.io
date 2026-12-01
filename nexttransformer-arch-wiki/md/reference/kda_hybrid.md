# Hybrid KDA + MLA-NoPE

> Three Kimi Delta Attention blocks, then one latent-attention block.

`kda_hybrid` · family **hybrid** · 24 layers, FFN 6016 · 0.79 B parameters · training cost +0.426% from the anchor

## Mechanism

- (KDA, KDA, KDA, MLA-NoPE) × 6
- MLA-NoPE: query latent 768, joint KV latent 256, 12 heads, QK/V dimensions 128, no RoPE
- FFN 6016; value embeddings and their gates removed; one joint stage

Repeats KDA, KDA, KDA, full causal MLA-NoPE across 24 layers. KDA keeps the linear family's decay gate, output gate, causal convolution and chunked backend; MLA-NoPE uses a 768-rank query latent, a 256-rank joint key/value latent, 12 heads of 128 and no rotary dimensions. The hybrid omits value embeddings throughout.

## Limits of this implementation

Single seed 42. A registered adaptation, not the released Kimi model: Kimi uses no query compression, a 512-rank KV latent, 32 heads, an extra shared key component and different KDA gating. Trained with FLA KDA and deterministic SDPA without FlashAttention for MLA-NoPE; all value embeddings are disabled. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6712 | 30 of 45 |
| CORE at update 46,875 | 31.54 | 29 of 45 |
| BPB against Dense Baseline | +0.0067 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.9224 | 0.8627 | 0.8257 | 0.8022 | 0.7850 | 0.7684 | 0.6712 |
| Gap to Dense | +0.0215 | +0.0179 | +0.0132 | +0.0074 | +0.0025 | −0.0013 | +0.0067 |

Rank 34 at update 2,000, rank 30 at the end: **steady**. The learning-rate decay lowered BPB by 0.0972 (mean of all runs 0.1055).

## Complexity and static cost

| | This method | Dense Baseline | Against Dense |
|---|---:|---:|---:|
| Operator calls in one training update | 21,754 | 4,157 | 5.2× |
| of which in the forward pass | 5,981 | 1,239 | 4.8× |
| Distinct operators | 41 | 32 |  |
| Plugin source, code lines | built into the shared model code | built in |  |
| Settings changed from Dense Baseline | 8: backend, kv_rank, layers, mlp_width, q_rank, qk_nope_dim, qk_rope_dim, v_head_dim |  |  |
| Declared plugin options | 0 |  |  |
| Parameters | 0.79 B | 1.36 B | 0.6× |
| Lookup parameters (read by index, not by a matrix product) | 0.05 B, 6.3% | 0.65 B, 48.3% | −604 M |

Operator calls are those the cost proof charged in one traced update (`evidence/costs/plugin-interface-20261031/kda_hybrid.json`), with the `fla_chunk64` backend. A fused kernel lowers the count, and indexing operators, which cost no FLOPs, are not recorded.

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

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [Kimi Linear: An Expressive, Efficient Attention Architecture](https://arxiv.org/abs/2510.26692)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/lm.py
- Records: `results/methods/kda_hybrid.json`, `results/runs/kda_hybrid.json`
