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

## Design patterns

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)

## Sources

- Paper: [Kimi Linear: An Expressive, Efficient Attention Architecture](https://arxiv.org/abs/2510.26692)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/models/lm.py
- Records: `results/methods/kda_hybrid.json`, `results/runs/kda_hybrid.json`
