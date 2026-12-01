# Gated AttnRes-Canon

> AttnRes-Canon with a headwise sigmoid gate on every attention output.

`canon_depth_lab` · family **others** · 23 layers, FFN 6144 · 1.36 B parameters · training cost +0.544% from the anchor

## Mechanism

- AttnRes-Canon trunk: 23 depth groups of one block, zero-initialized pseudo-queries over the embedding and every block output, 4-tap Canon-A/B/C/D
- Headwise output gate: one logit per head from a bias-free linear map of the layer input; each head's output × sigmoid before c_proj
- Unused options in the source (sublayer-level depth sources, grouped depth reads, other Canon kernels, SwiGLU) stay at the control's values

The AttnRes-Canon trunk (Full AttnRes, one group per block, with 4-tap Canon layers A–D) with a headwise output gate in every attention layer: a bias-free linear map from the layer input gives one logit per head, and each head's attention output is multiplied by the sigmoid of its logit before the output projection. The map is initialized uniformly in ±sqrt(3/width), so the gates start near one half, and trains in the auxiliary AdamW group. Without the gate the plugin computes exactly AttnRes-Canon. The 23 gates add 423,936 parameters; calibrated to +0.544% of the shared budget at 23 layers / FFN 6144.

## Limits of this implementation

Found by an LLM agent (gpt-6-astra) with NextT-Gym in Arena v2 (involvement L0) and selected on the dev split after 128-update screens with one seed: 1.08614 dev BPB against 1.11444 for its AttnRes-Canon control. At 46,875 updates the formal run measured +0.00020 periodic validation BPB and −0.07 CORE ×100 against AttnRes-Canon, no measurable difference at one seed. The gates start near one half, so the model does not start as AttnRes-Canon. The Canon layers are eager PyTorch depthwise convolutions without fused kernels. Parameters, memory and speed are outcomes, not controls.

## Result

| | Value | Rank |
|---|---:|---:|
| Final validation BPB | 0.6580 | 4 of 45 |
| CORE at update 46,875 | 35.92 | 4 of 45 |
| BPB against Dense Baseline | −0.0065 | |

## Curve

| Update | 500 | 1,000 | 2,000 | 4,000 | 8,000 | 16,000 | 46,875 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Validation BPB | 0.8962 | 0.8396 | 0.8068 | 0.7866 | 0.7731 | 0.7587 | 0.6580 |
| Gap to Dense | −0.0047 | −0.0053 | −0.0057 | −0.0082 | −0.0094 | −0.0111 | −0.0065 |

Rank 3 at update 2,000, rank 4 at the end: **steady**. The learning-rate decay lowered BPB by 0.1007 (mean of all runs 0.1055).

## Design patterns

- [Attention output gates](../patterns/attention-output-gates.md)

## Sources

- Paper: [Gated Attention for Large Language Models: Non-linearity, Sparsity, and Attention-Sink-Free](https://arxiv.org/abs/2505.06708)
- Code: https://github.com/Interactive-Active-AI/NextTransformer/blob/main/nexttransformer/methods/canon_depth_lab/__init__.py
- Records: `results/methods/canon_depth_lab.json`, `results/runs/canon_depth_lab.json`
